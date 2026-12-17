"use strict";
// Import an agent from a JSON file exported by another platform (or by DSS Voice).
//
// importAgent(file) -> { source, name, input, brought, skipped }
//   source:  plain-language name of what the file is ("Retell, conversation flow")
//   input:   fields for agentInput() (name, greeting, instructions, mode, flow, settings, webhooks, ...)
//   brought: what was carried over, in plain words, for the preview
//   skipped: what could not be carried over and why (never dropped silently)
//
// Supported: Retell (single prompt, multi-state, conversation flow; agent export with the
// LLM or flow inside, or the LLM / flow object on its own), Vapi assistants, ElevenLabs
// agents and DSS Voice's own export. Anything else with a recognisable prompt is read as
// a generic agent. Pure: no database, no network.

const { OPENAI_VOICES } = require("../providers");

const MAX_NODES = 60, MAX_TRANSITIONS = 8, MAX_PROMPT = 8000, MAX_INSTRUCTIONS = 120000;
const E164 = /^\+[1-9]\d{6,14}$/;
const LANGS = /^(auto|[a-z]{2}(-[A-Z]{2})?)$/;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const text = (v) => (typeof v === "string" ? v : "");
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const fail = (msg) => Object.assign(new Error("bad_request"), { status: 400, problems: [msg] });

function report() {
  const brought = [], skipped = [];
  return { brought, skipped, ok: (s) => brought.push(s), skip: (what, why) => skipped.push({ what, why }) };
}

// ---------- shared mapping helpers ----------

function language(v, r) {
  const raw = Array.isArray(v) ? v[0] : v;
  if (!raw) return undefined;
  const s = String(raw).trim();
  if (/^multi/i.test(s)) { r.ok("Language: detect automatically"); return "auto"; }
  const m = s.match(/^([a-z]{2})(?:[-_]([a-z]{2}))?/i);
  if (!m) { r.skip(`Language "${s}"`, "Not a language this platform knows. It is set to detect automatically."); return "auto"; }
  const code = m[2] ? `${m[1].toLowerCase()}-${m[2].toUpperCase()}` : m[1].toLowerCase();
  if (!LANGS.test(code)) return "auto";
  r.ok(`Language: ${code}`);
  return code;
}

function voiceFrom(id, r) {
  if (!id) return undefined;
  const s = String(id).toLowerCase().replace(/^(openai|openai-|retell-openai-)/, "").replace(/^[-_]/, "");
  const hit = OPENAI_VOICES.find((v) => s === v || s.endsWith("-" + v) || s.endsWith("_" + v));
  if (hit) { r.ok(`Voice: ${hit}`); return hit; }
  r.skip(`Voice "${id}"`, "That voice isn't available here. The agent uses Marin; pick another voice in the editor.");
  return undefined;
}

function webhookName(s, i) {
  const n = String(s || "").toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").replace(/^(\d)/, "fn_$1").slice(0, 40);
  return /^[a-z][a-z0-9_]{1,39}$/.test(n) ? n : `function_${i + 1}`;
}

function publicHttps(url) {
  let u; try { u = new URL(String(url || "")); } catch (_) { return null; }
  if (u.protocol !== "https:") return null;
  if (/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[)/i.test(u.hostname) || /\.(local|internal)$/i.test(u.hostname)) return null;
  return u.toString();
}

// JSON-schema style { properties, required } -> [{ name, description, required }]
function paramsFrom(schema) {
  if (!isObj(schema)) return [];
  const req = new Set(Array.isArray(schema.required) ? schema.required : []);
  return Object.entries(isObj(schema.properties) ? schema.properties : {}).slice(0, 10).map(([name, p]) => ({
    name: String(name).replace(/[^A-Za-z0-9_]/g, "").slice(0, 40), description: text(isObj(p) && p.description).slice(0, 200), required: req.has(name),
  })).filter((p) => p.name);
}

function addWebhook(list, { name, description, url, method, params }, r, label) {
  const u = publicHttps(url);
  if (!u) { r.skip(`Function "${label || name}"`, "Its URL isn't a public https:// address, so the agent can't call it from here."); return null; }
  if (method && String(method).toUpperCase() !== "POST") { r.skip(`Function "${label || name}"`, `It uses ${String(method).toUpperCase()}. Agents here call functions with POST; add it again with a POST endpoint.`); return null; }
  if (list.length >= 10) { r.skip(`Function "${label || name}"`, "An agent can have at most 10 functions here."); return null; }
  const wname = webhookName(name, list.length);
  if (list.some((w) => w.name === wname)) { r.skip(`Function "${label || name}"`, "Another function already has that name."); return null; }
  list.push({ name: wname, description: text(description).slice(0, 400) || `Look something up with ${wname}.`, url: u, params: params || [] });
  r.ok(`Function "${wname}" (called as a webhook)`);
  return wname;
}

function setTransfer(input, number, r, label) {
  const n = String(number || "").replace(/[\s().-]/g, "");
  if (!E164.test(n)) { r.skip(label || "Call transfer", n ? `The number "${number}" isn't in international format like +15551234567.` : "It transfers to a variable or SIP address, which isn't supported here. Set a transfer number in the editor."); return; }
  if (input.transfer_number && input.transfer_number !== n) { r.skip(label || "Call transfer", `This platform keeps one transfer number per agent; kept ${input.transfer_number}.`); return; }
  input.transfer_number = n;
  input.tools = { ...(input.tools || {}), transfer: true };
  r.ok(`Call transfer to ${n}`);
}

function extractionFrom(list, r) {
  const out = [];
  for (const f of Array.isArray(list) ? list : []) {
    if (!isObj(f)) { if (typeof f === "string") r.skip(`Post-call "${f}"`, "Built-in analysis here already writes a summary, outcome and mood for every call."); continue; }
    const name = String(f.name || "").trim();
    if (!name) continue;
    const t = String(f.type || "string").toLowerCase();
    const type = t === "number" ? "number" : t === "boolean" ? "boolean" : t === "enum" ? "enum" : "text";
    const options = type === "enum" ? (Array.isArray(f.choices) ? f.choices : Array.isArray(f.enum) ? f.enum : []).map(String) : [];
    out.push({ name, type, description: text(f.description), options });
  }
  if (out.length) r.ok(`Post-call extraction: ${out.length} field${out.length === 1 ? "" : "s"}`);
  return out.slice(0, 25);
}

function cut(s, max, r, what) {
  const t = text(s);
  if (t.length <= max) return t;
  r.skip(what, `It was longer than ${max.toLocaleString("en-US")} characters, so the end was cut.`);
  return t.slice(0, max);
}

// The main things first (prompt, flow, welcome message), then the settings.
const FIRST = /^(Prompt|Conversational flow|Global prompt|Welcome message|Waits for the caller)/;
function finish({ source, name, input, r }) {
  input.name = String(name || "Imported agent").trim().slice(0, 80) || "Imported agent";
  const brought = [...r.brought.filter((b) => FIRST.test(b)), ...r.brought.filter((b) => !FIRST.test(b))];
  return { source, name: input.name, input, brought, skipped: r.skipped };
}

// ---------- Retell ----------

function retellLlmOf(f) {
  for (const k of ["retellLlmData", "retell_llm_data", "retellLlm", "retell_llm", "llm", "llmData", "llm_data", "response_engine_data"]) if (isObj(f[k]) && (f[k].general_prompt != null || f[k].states || f[k].general_tools || f[k].begin_message != null)) return f[k];
  if (f.general_prompt != null || f.llm_id || (Array.isArray(f.states) && f.general_tools !== undefined)) return f;
  return null;
}
function retellFlowOf(f) {
  for (const k of ["conversationFlow", "conversation_flow", "conversationFlowData", "conversation_flow_data", "flow"]) if (isObj(f[k]) && Array.isArray(f[k].nodes)) return f[k];
  if (Array.isArray(f.nodes) && (f.start_node_id || f.global_prompt != null || f.conversation_flow_id)) return f;
  return null;
}
const isRetell = (f) => !!(retellLlmOf(f) || retellFlowOf(f) || (isObj(f.response_engine) && /retell|conversation-flow|custom-llm/.test(String(f.response_engine.type))) || (f.agent_name !== undefined && f.voice_id !== undefined));

function retellAgentSettings(f, input, r) {
  const s = { speech: {}, call: {}, transcription: {}, webhook: {} };
  if (f.voice_speed != null && Number.isFinite(Number(f.voice_speed))) { input.speed = Math.round(clamp(Number(f.voice_speed), 0.75, 1.5) * 100) / 100; r.ok(`Speaking speed ${input.speed}`); }
  if (f.max_call_duration_ms) { input.max_minutes = Math.round(clamp(Number(f.max_call_duration_ms) / 60000, 1, 120)); r.ok(`Max call length ${input.max_minutes} min`); }
  if (f.end_call_after_silence_ms) { s.call.silence_timeout_sec = Math.round(clamp(Number(f.end_call_after_silence_ms) / 1000, 5, 300)); r.ok(`End the call after ${s.call.silence_timeout_sec}s of silence`); }
  if (f.responsiveness != null) { s.speech.responsiveness = clamp(Number(f.responsiveness) || 0, 0, 1); r.ok("Responsiveness"); }
  if (f.interruption_sensitivity != null) { s.speech.interruption = clamp(Number(f.interruption_sensitivity) || 0, 0, 1); r.ok("Interruption sensitivity"); }
  const amb = String(f.ambient_sound || "");
  if (amb) {
    const bg = /coffee|cafe/.test(amb) ? "cafe" : /call.?cent/.test(amb) ? "call_center" : /office/.test(amb) ? "office" : null;
    if (bg) { s.speech.background = bg; r.ok(`Background sound: ${bg.replace("_", " ")}`); } else r.skip(`Background sound "${amb}"`, "Not available here. Choose office, cafe or call center in the editor.");
  }
  if (Array.isArray(f.boosted_keywords) && f.boosted_keywords.length) { s.transcription.keywords = f.boosted_keywords.map(String); r.ok(`Boosted keywords (${f.boosted_keywords.length})`); }
  if (f.post_call_analysis_data) s.extraction = extractionFrom(f.post_call_analysis_data, r);
  if (f.webhook_url) {
    if (publicHttps(f.webhook_url)) { s.webhook = { url: String(f.webhook_url), events: ["call.ended"] }; r.ok("Call webhook (sent when a call ends)"); }
    else r.skip("Call webhook", "Its URL isn't a public https:// address.");
  }
  if (isObj(f.voicemail_option) && isObj(f.voicemail_option.action)) {
    const a = f.voicemail_option.action;
    if (a.type === "static_text" && a.text) { input.voicemail_message = String(a.text).slice(0, 400); r.ok("Voicemail message"); }
    else if (a.type === "prompt" && a.text) { input.voicemail_message = String(a.text).slice(0, 400); r.ok("Voicemail message (from the voicemail prompt)"); }
  }
  if (f.pronunciation_dictionary && f.pronunciation_dictionary.length) r.skip("Pronunciation dictionary", "Not available here. Spell tricky words out in the prompt instead.");
  if (f.enable_backchannel) r.skip("Backchannel (\"mm-hmm\")", "The voice models here handle this themselves.");
  if (f.pii_config) { s.security = { pii_redaction: true }; r.ok("Hide personal details in transcripts"); }
  input.settings = s;
}

// Retell tool list -> webhooks, transfer, notes. inFlow: SMS/press digit become steps, not lost.
function retellTools(tools, input, r) {
  const byId = new Map();
  for (const t of Array.isArray(tools) ? tools : []) {
    if (!isObj(t)) continue;
    const label = t.name || t.type;
    switch (t.type) {
      case "end_call": r.ok("End call (built in here)"); break;
      case "transfer_call": {
        const d = isObj(t.transfer_destination) ? t.transfer_destination : {};
        setTransfer(input, d.number || d.phone_number || t.number, r, `Transfer "${label}"`);
        break;
      }
      case "custom": case "function": {
        const n = addWebhook(input.webhooks, { name: t.name, description: t.description, url: t.url, method: t.method, params: paramsFrom(t.parameters) }, r, label);
        if (n && t.tool_id) byId.set(t.tool_id, n);
        break;
      }
      case "send_sms": r.skip(`SMS "${label}"`, "In a single prompt agent this isn't available. Use an In-call SMS step in a conversational flow."); break;
      case "press_digit": r.skip(`Press digit "${label}"`, "In a single prompt agent this isn't available. Use a Press digit step in a conversational flow."); break;
      case "check_availability_cal": case "book_appointment_cal":
        input.tools = { ...(input.tools || {}), lookup: true, book: true };
        r.skip(`Cal.com "${label}"`, "Cal.com isn't connected here. Booking uses the school's CRM instead (Look up and Book are switched on)."); break;
      case "agent_swap": r.skip(`Agent swap "${label}"`, "It points to a Retell agent. Use an Agent transfer step after importing that agent too."); break;
      default: r.skip(`${String(t.type || "Tool")} "${label}"`, "This kind of tool isn't available here.");
    }
    if (t.tool_id && !byId.has(t.tool_id) && t.name) byId.set(t.tool_id, webhookName(t.name, 0));
  }
  return byId;
}

// Retell multi-state LLM -> our flow (each state a conversation step, edges -> transitions).
function statesToFlow(llm, r) {
  const states = llm.states.slice(0, MAX_NODES);
  if (llm.states.length > MAX_NODES) r.skip("Extra states", `A flow here has at most ${MAX_NODES} steps; the rest were left out.`);
  const idOf = new Map(states.map((s, i) => [s.name, safeId(s.name, i)]));
  const nodes = states.map((s, i) => {
    const edges = (Array.isArray(s.edges) ? s.edges : []).filter((e) => idOf.has(e.destination_state_name));
    if (edges.length > MAX_TRANSITIONS) r.skip(`Transitions of "${s.name}"`, `A step here has at most ${MAX_TRANSITIONS} transitions; the rest were left out.`);
    return {
      id: idOf.get(s.name), type: "conversation", name: String(s.name).slice(0, 60), x: 80 + (i % 4) * 320, y: 80 + Math.floor(i / 4) * 220,
      prompt: cut(s.state_prompt, MAX_PROMPT, r, `Instructions of "${s.name}"`),
      transitions: edges.slice(0, MAX_TRANSITIONS).map((e, j) => ({ id: "t" + (j + 1), condition: (text(e.description) || "Continue").slice(0, 300), to: idOf.get(e.destination_state_name) })),
      kb_ids: [], data: {},
    };
  });
  r.ok(`Conversational flow: ${nodes.length} step${nodes.length === 1 ? "" : "s"} from the Retell states`);
  return { global_prompt: cut(llm.general_prompt, 20000, r, "General prompt"), start: idOf.get(llm.starting_state) || (nodes[0] && nodes[0].id), nodes };
}

function safeId(s, i) {
  const id = String(s || "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return id || "step-" + (i + 1);
}

// Retell conversation flow -> our flow.
function retellFlowToFlow(cf, input, r) {
  const toolNames = new Map();
  for (const t of Array.isArray(cf.tools) ? cf.tools : []) {
    if (!isObj(t)) continue;
    if (t.type === "custom" || t.url) {
      const n = addWebhook(input.webhooks, { name: t.name, description: t.description, url: t.url, method: t.method, params: paramsFrom(t.parameters) }, r, t.name);
      if (t.tool_id) toolNames.set(t.tool_id, n || webhookName(t.name, 0));
    } else if (t.tool_id) toolNames.set(t.tool_id, webhookName(t.name, 0));
  }
  const all = cf.nodes.filter(isObj);
  if (all.length > MAX_NODES) r.skip("Extra steps", `A flow here has at most ${MAX_NODES} steps; the rest were left out.`);
  const nodes = all.slice(0, MAX_NODES);
  const used = new Set(); const idOf = new Map();
  nodes.forEach((n, i) => { let id = safeId(n.id || n.name, i); while (used.has(id)) id = (id.slice(0, 36) + "-" + i); used.add(id); idOf.set(n.id, id); });
  const counts = {};
  const out = nodes.map((n, i) => {
    const pos = isObj(n.display_position) ? n.display_position : isObj(n.position) ? n.position : {};
    const ins = isObj(n.instruction) ? n.instruction : {};
    const prompt = cut(ins.text || n.prompt || n.instruction_text || "", MAX_PROMPT, r, `Instructions of "${n.name || n.id}"`);
    const edges = [...(Array.isArray(n.edges) ? n.edges : []), ...(isObj(n.else_edge) ? [{ ...n.else_edge, _else: true }] : []), ...(isObj(n.skip_response_edge) ? [n.skip_response_edge] : [])]
      .filter((e) => isObj(e) && idOf.has(e.destination_node_id));
    if (edges.length > MAX_TRANSITIONS) r.skip(`Transitions of "${n.name || n.id}"`, `A step here has at most ${MAX_TRANSITIONS} transitions; the rest were left out.`);
    const transitions = edges.slice(0, MAX_TRANSITIONS).map((e, j) => {
      const tc = isObj(e.transition_condition) ? e.transition_condition : {};
      const cond = e._else ? "None of the other conditions apply" : text(tc.prompt) || (Array.isArray(tc.equations) ? tc.equations.map((q) => `${q.left} ${q.operator} ${q.right}`).join(" and ") : "") || "Continue";
      return { id: "t" + (j + 1), condition: cond.slice(0, 300), to: idOf.get(e.destination_node_id) };
    });
    const base = { id: idOf.get(n.id), name: String(n.name || "").slice(0, 60), x: Math.round(Number(pos.x) || 80 + (i % 4) * 320), y: Math.round(Number(pos.y) || 80 + Math.floor(i / 4) * 220), prompt, transitions, kb_ids: [] };
    const t = String(n.type || "conversation");
    counts[t] = (counts[t] || 0) + 1;
    switch (t) {
      case "conversation": return { ...base, type: "conversation", data: {} };
      case "subagent": return { ...base, type: "subagent", data: {} };
      case "end": return { ...base, type: "ending", transitions: [], prompt: "", data: { message: prompt } };
      case "transfer_call": {
        const d = isObj(n.transfer_destination) ? n.transfer_destination : {};
        const num = String(d.number || "").replace(/[\s().-]/g, "");
        if (!E164.test(num)) r.skip(`Transfer step "${n.name || n.id}"`, "Its destination isn't a phone number in international format. Set it in the editor.");
        return { ...base, type: "call_transfer", data: { number: E164.test(num) ? num : "" } };
      }
      case "function": return { ...base, type: "function", data: { tool: toolNames.get(n.tool_id) || webhookName(n.tool_name || n.name, 0), description: "", speak_during: text(n.speak_during_execution_message || "") } };
      case "press_digit": return { ...base, type: "press_digit", data: { digits: "", when: prompt } };
      case "branch": case "logic_split": return { ...base, type: "logic_split", data: {} };
      case "sms": return { ...base, type: "sms", data: { message: text(n.sms_content || prompt) } };
      case "extract_dynamic_variables": case "extract_variable":
        return { ...base, type: "extract_variable", data: { variables: (Array.isArray(n.variables) ? n.variables : []).map((v) => ({ name: String(v.name || "").replace(/[^A-Za-z0-9_]/g, ""), description: text(v.description) })).filter((v) => v.name) } };
      case "code": return { ...base, type: "code", data: { code: text(n.code).slice(0, 4000) } };
      case "agent_swap": case "agent_transfer":
        r.skip(`Agent transfer step "${n.name || n.id}"`, "It points to a Retell agent. Pick the agent here in the editor after importing it.");
        return { ...base, type: "agent_transfer", data: { agent_id: "" } };
      default:
        r.skip(`"${t}" step "${n.name || n.id}"`, "This kind of step isn't available here, so it became a Conversation step with the same instructions.");
        return { ...base, type: "conversation", data: {} };
    }
  });
  r.ok(`Conversational flow: ${out.length} step${out.length === 1 ? "" : "s"}`);
  if (cf.global_prompt) r.ok("Global prompt");
  const start = idOf.get(cf.start_node_id) || (out.find((n) => n.type !== "note") || {}).id;
  return { global_prompt: cut(cf.global_prompt, 20000, r, "Global prompt"), start, nodes: out };
}

function fromRetell(f) {
  const r = report();
  const input = { provider: "openai", webhooks: [] };
  const engine = isObj(f.response_engine) ? f.response_engine : {};
  const llm = retellLlmOf(f), cf = retellFlowOf(f);
  let source = "Retell";
  if (f.agent_name || f.name) r.ok("Agent name");
  const lang = language(f.language, r); if (lang) input.language = lang;
  const v = voiceFrom(f.voice_id, r); if (v) input.openai_voice = v;
  retellAgentSettings(f, input, r);
  if (cf) {
    source = "Retell, conversation flow";
    input.mode = "flow";
    input.flow = retellFlowToFlow(cf, input, r);
    if (cf.begin_message != null || f.begin_message != null) { input.greeting = text(cf.begin_message != null ? cf.begin_message : f.begin_message).slice(0, 600); if (input.greeting) r.ok("Welcome message"); }
    if (cf.start_speaker === "user") r.ok("Waits for the caller to speak first (no welcome message)");
    retellTools(cf.general_tools || [], input, r);
    if (Array.isArray(cf.knowledge_base_ids) && cf.knowledge_base_ids.length) r.skip("Retell knowledge bases", "Their documents aren't in the file. Upload them in Knowledge Base, then attach them to the agent.");
    if (cf.model_choice || cf.model) r.skip(`Model "${(cf.model_choice && cf.model_choice.model) || cf.model}"`, "Agents here run on OpenAI Realtime (or Grok) voice.");
  } else if (llm) {
    if (Array.isArray(llm.states) && llm.states.length) {
      source = "Retell, multi-state";
      input.mode = "flow";
      input.flow = statesToFlow(llm, r);
      for (const s of llm.states) if (Array.isArray(s.tools) && s.tools.length) retellTools(s.tools, input, r);
    } else {
      source = "Retell, single prompt";
      input.mode = "single_prompt";
      input.instructions = cut(llm.general_prompt, MAX_INSTRUCTIONS, r, "Prompt");
      if (input.instructions) r.ok("Prompt");
    }
    if (llm.begin_message != null) { input.greeting = text(llm.begin_message).slice(0, 600); r.ok(input.greeting ? "Welcome message" : "Waits for the caller to speak first (no welcome message)"); }
    else if (llm.start_speaker === "user") { input.greeting = ""; r.ok("Waits for the caller to speak first (no welcome message)"); }
    retellTools(llm.general_tools, input, r);
    if (Array.isArray(llm.knowledge_base_ids) && llm.knowledge_base_ids.length) r.skip("Retell knowledge bases", "Their documents aren't in the file. Upload them in Knowledge Base, then attach them to the agent.");
    const model = (isObj(llm.model_config) && isObj(llm.model_config.primary) && llm.model_config.primary.model) || llm.model || llm.s2s_model;
    if (model) r.skip(`Model "${model}"`, "Agents here run on OpenAI Realtime (or Grok) voice.");
    if (Array.isArray(llm.mcps) && llm.mcps.length) r.skip("MCP servers", "Not available here. Use functions (webhooks) instead.");
  } else if (engine.type === "custom-llm") {
    throw fail("This Retell agent uses a custom LLM on your own server, so the file has no prompt to import. Export an agent that uses Retell LLM or a conversation flow.");
  } else {
    throw fail("This Retell file only has the agent settings, not its prompt. In Retell, open the agent and use Export so the prompt or flow is included.");
  }
  return finish({ source, name: f.agent_name || f.name || "Imported from Retell", input, r });
}

// ---------- Vapi ----------

const isVapi = (f) => (isObj(f.model) && (Array.isArray(f.model.messages) || f.model.provider)) || f.firstMessage !== undefined || (isObj(f.voice) && f.voice.provider !== undefined && f.transcriber !== undefined);

function fromVapi(f) {
  const r = report();
  const input = { provider: "openai", mode: "single_prompt", webhooks: [], settings: { speech: {}, call: {}, transcription: {}, webhook: {} } };
  const model = isObj(f.model) ? f.model : {};
  const sys = (Array.isArray(model.messages) ? model.messages : []).filter((m) => m && m.role === "system").map((m) => text(m.content)).join("\n\n");
  input.instructions = cut(sys || text(model.systemPrompt), MAX_INSTRUCTIONS, r, "Prompt");
  if (input.instructions) r.ok("Prompt");
  if (f.firstMessage != null) { input.greeting = text(f.firstMessage).slice(0, 600); r.ok(input.greeting ? "Welcome message" : "Waits for the caller to speak first"); }
  if (f.name) r.ok("Agent name");
  if (isObj(f.voice)) { if (/openai/i.test(f.voice.provider || "")) { const v = voiceFrom(f.voice.voiceId, r); if (v) input.openai_voice = v; } else if (f.voice.voiceId) r.skip(`Voice "${f.voice.voiceId}" (${f.voice.provider})`, "That voice isn't available here. The agent uses Marin; pick another voice in the editor."); }
  const lang = language(isObj(f.transcriber) ? f.transcriber.language : undefined, r); if (lang) input.language = lang;
  if (f.maxDurationSeconds) { input.max_minutes = Math.round(clamp(Number(f.maxDurationSeconds) / 60, 1, 120)); r.ok(`Max call length ${input.max_minutes} min`); }
  if (f.silenceTimeoutSeconds) { input.settings.call.silence_timeout_sec = Math.round(clamp(Number(f.silenceTimeoutSeconds), 5, 300)); r.ok(`End the call after ${input.settings.call.silence_timeout_sec}s of silence`); }
  if (f.voicemailMessage) { input.voicemail_message = text(f.voicemailMessage).slice(0, 400); r.ok("Voicemail message"); }
  if (f.endCallMessage) r.skip("End-call message", "Add it to the prompt (\"When you end the call, say …\").");
  const kw = isObj(f.transcriber) && Array.isArray(f.transcriber.keywords) ? f.transcriber.keywords.map((k) => String(k).split(":")[0]) : [];
  if (kw.length) { input.settings.transcription.keywords = kw; r.ok(`Boosted keywords (${kw.length})`); }
  const serverUrl = f.serverUrl || (isObj(f.server) && f.server.url);
  if (serverUrl) { if (publicHttps(serverUrl)) { input.settings.webhook = { url: String(serverUrl), events: ["call.ended"] }; r.ok("Call webhook (sent when a call ends)"); } else r.skip("Server URL", "It isn't a public https:// address."); }
  const schema = isObj(f.analysisPlan) && isObj(f.analysisPlan.structuredDataSchema) ? f.analysisPlan.structuredDataSchema : null;
  if (schema) input.settings.extraction = extractionFrom(Object.entries(isObj(schema.properties) ? schema.properties : {}).map(([name, p]) => ({ name, type: p && p.type, description: p && p.description, enum: p && p.enum })), r);
  for (const t of Array.isArray(model.tools) ? model.tools : []) {
    if (!isObj(t)) continue;
    if (t.type === "function") {
      const fn = isObj(t.function) ? t.function : {};
      const url = (isObj(t.server) && t.server.url) || serverUrl;
      addWebhook(input.webhooks, { name: fn.name, description: fn.description, url, params: paramsFrom(fn.parameters) }, r, fn.name);
    } else if (t.type === "transferCall") {
      const d = (Array.isArray(t.destinations) ? t.destinations : []).find((x) => x && x.number);
      setTransfer(input, d && d.number, r, "Transfer call");
    } else if (t.type === "endCall") r.ok("End call (built in here)");
    else r.skip(`Tool "${t.type}"`, "This kind of tool isn't available here.");
  }
  if (Array.isArray(model.toolIds) && model.toolIds.length) r.skip("Saved Vapi tools", "The file only has their ids. Add them as functions in the editor.");
  if (model.model) r.skip(`Model "${model.model}"`, "Agents here run on OpenAI Realtime (or Grok) voice.");
  if (isObj(model.knowledgeBase) || (Array.isArray(model.knowledgeBaseId) || model.knowledgeBaseId)) r.skip("Vapi knowledge base", "Its files aren't in the export. Upload them in Knowledge Base.");
  return finish({ source: "Vapi", name: f.name || "Imported from Vapi", input, r });
}

// ---------- ElevenLabs ----------

const elConfig = (f) => (isObj(f.conversation_config) ? f.conversation_config : isObj(f.agent) && isObj(f.agent.conversation_config) ? f.agent.conversation_config : null);
const isElevenLabs = (f) => !!(elConfig(f) && isObj(elConfig(f).agent));

function fromElevenLabs(f) {
  const r = report();
  const cc = elConfig(f);
  const ag = cc.agent || {}, pr = isObj(ag.prompt) ? ag.prompt : {};
  const input = { provider: "openai", mode: "single_prompt", webhooks: [], settings: { speech: {}, call: {}, transcription: {}, webhook: {} } };
  input.instructions = cut(pr.prompt, MAX_INSTRUCTIONS, r, "Prompt"); if (input.instructions) r.ok("Prompt");
  if (ag.first_message != null) { input.greeting = text(ag.first_message).slice(0, 600); r.ok(input.greeting ? "Welcome message" : "Waits for the caller to speak first"); }
  const lang = language(ag.language, r); if (lang) input.language = lang;
  const tts = isObj(cc.tts) ? cc.tts : {};
  if (tts.voice_id) r.skip(`Voice "${tts.voice_id}"`, "ElevenLabs voices aren't available here. The agent uses Marin; pick another voice in the editor.");
  if (tts.speed) { input.speed = Math.round(clamp(Number(tts.speed), 0.75, 1.5) * 100) / 100; r.ok(`Speaking speed ${input.speed}`); }
  const conv = isObj(cc.conversation) ? cc.conversation : {};
  if (conv.max_duration_seconds) { input.max_minutes = Math.round(clamp(Number(conv.max_duration_seconds) / 60, 1, 120)); r.ok(`Max call length ${input.max_minutes} min`); }
  const turn = isObj(cc.turn) ? cc.turn : {};
  if (turn.silence_end_call_timeout > 0) { input.settings.call.silence_timeout_sec = Math.round(clamp(Number(turn.silence_end_call_timeout), 5, 300)); r.ok(`End the call after ${input.settings.call.silence_timeout_sec}s of silence`); }
  const asr = isObj(cc.asr) ? cc.asr : {};
  if (Array.isArray(asr.keywords) && asr.keywords.length) { input.settings.transcription.keywords = asr.keywords.map(String); r.ok(`Boosted keywords (${asr.keywords.length})`); }
  for (const t of Array.isArray(pr.tools) ? pr.tools : []) {
    if (!isObj(t)) continue;
    if (t.type === "webhook") {
      const api = isObj(t.api_schema) ? t.api_schema : {};
      addWebhook(input.webhooks, { name: t.name, description: t.description, url: api.url, method: api.method, params: paramsFrom(api.request_body_schema) }, r, t.name);
    } else if (t.type === "system") {
      const p = isObj(t.params) ? t.params : {};
      if (t.name === "end_call" || p.system_tool_type === "end_call") r.ok("End call (built in here)");
      else if (/transfer_to_number/.test(t.name || p.system_tool_type || "")) { const d = (Array.isArray(p.transfers) ? p.transfers : [])[0] || {}; setTransfer(input, d.phone_number || (isObj(d.transfer_destination) && d.transfer_destination.phone_number), r, "Transfer to number"); }
      else r.skip(`System tool "${t.name}"`, "This kind of tool isn't available here.");
    } else r.skip(`Tool "${t.name || t.type}"`, "This kind of tool isn't available here.");
  }
  if (Array.isArray(pr.knowledge_base) && pr.knowledge_base.length) r.skip("ElevenLabs knowledge base", "Its documents aren't in the export. Upload them in Knowledge Base.");
  if (pr.llm) r.skip(`Model "${pr.llm}"`, "Agents here run on OpenAI Realtime (or Grok) voice.");
  const name = f.name || (isObj(f.agent) && f.agent.name) || "Imported from ElevenLabs";
  if (f.name) r.ok("Agent name");
  return finish({ source: "ElevenLabs", name, input, r });
}

// ---------- DSS Voice (own export) and generic ----------

const isOwn = (f) => f.format === "dss-voice-agent" || (isObj(f.agent) && f.agent.format === "dss-voice-agent");
const OWN_FIELDS = ["greeting", "instructions", "mode", "flow", "language", "speed", "max_minutes", "working_hours", "after_hours_message", "tools", "transfer_number", "webhooks", "voicemail_message", "settings", "provider", "fallback_provider", "voice", "openai_voice"];

function fromOwn(file) {
  const f = isObj(file.agent) ? file.agent : file;
  const r = report();
  const input = {};
  for (const k of OWN_FIELDS) if (f[k] !== undefined) input[k] = f[k];
  r.ok(input.mode === "flow" ? "Conversational flow, global prompt and every step" : "Prompt and welcome message");
  r.ok("Voice, language, speed and call settings");
  if (Array.isArray(f.webhooks) && f.webhooks.length) r.ok(`Functions (${f.webhooks.length})`);
  if (f.knowledge && f.knowledge.ids && f.knowledge.ids.length) r.skip("Attached guides", "Guides belong to the school they were made in. Attach this school's guides in the editor.");
  if (Array.isArray(f.transfer_agent_ids) && f.transfer_agent_ids.length) r.skip("Agents it can hand calls to", "Those agents belong to the original school. Pick this school's agents in the editor.");
  if (input.flow && Array.isArray(input.flow.nodes)) input.flow = { ...input.flow, nodes: input.flow.nodes.map((n) => ({ ...n, kb_ids: [], data: n.type === "agent_transfer" ? { agent_id: "" } : n.data })) };
  return finish({ source: "DSS Voice", name: f.name, input, r });
}

function fromGeneric(f) {
  const r = report();
  const pick = (...keys) => { for (const k of keys) if (typeof f[k] === "string" && f[k].trim()) return f[k]; return ""; };
  const prompt = pick("system_prompt", "systemPrompt", "prompt", "instructions", "general_prompt", "system", "system_message");
  if (!prompt) throw fail("We couldn't find an agent in this file. Export the agent from Retell, Vapi or ElevenLabs (or from DSS Voice) and choose that file.");
  const input = { provider: "openai", mode: "single_prompt" };
  input.instructions = cut(prompt, MAX_INSTRUCTIONS, r, "Prompt"); r.ok("Prompt");
  const g = pick("first_message", "firstMessage", "greeting", "welcome_message", "begin_message");
  if (g) { input.greeting = g.slice(0, 600); r.ok("Welcome message"); }
  const lang = language(f.language, r); if (lang) input.language = lang;
  r.skip("Other settings", "This file isn't from a platform we recognise, so only the prompt and welcome message were read. Check the rest in the editor.");
  return finish({ source: "Other platform", name: pick("name", "agent_name", "title") || "Imported agent", input, r });
}

function importAgent(file) {
  if (Array.isArray(file)) {
    if (file.length === 1 && isObj(file[0])) return importAgent(file[0]);
    throw fail("This file has several agents. Export one agent at a time and import it.");
  }
  if (!isObj(file)) throw fail("The file isn't an agent. Choose the .json file you exported.");
  if (isOwn(file)) return fromOwn(file);
  if (isRetell(file)) return fromRetell(file);
  if (isElevenLabs(file)) return fromElevenLabs(file);
  if (isVapi(file)) return fromVapi(file);
  return fromGeneric(file);
}

// The file we hand out from "Export JSON": everything that moves between schools.
function exportAgent(agent) {
  const out = { format: "dss-voice-agent", version: 1, exported_at: new Date().toISOString(), name: agent.name, type: agent.type };
  for (const k of OWN_FIELDS) if (agent[k] !== undefined && agent[k] !== null) out[k] = agent[k];
  if (agent.knowledge) out.knowledge = agent.knowledge;
  if (agent.transfer_agent_ids) out.transfer_agent_ids = agent.transfer_agent_ids;
  return out;
}

module.exports = { importAgent, exportAgent };
