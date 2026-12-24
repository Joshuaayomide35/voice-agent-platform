"use strict";
// Conductor: an AI assistant that works the platform for you, like Retell's Conductor.
// It reads the school's agents, guides, calls, numbers and campaigns, and it can build and
// change them. Every tool runs through the platform's own API as the signed-in user
// (in-process, with their session cookie), so permissions, feature switches, checks and the
// audit log all apply exactly as if they had clicked it in the app.
// Reading happens by itself. Changes wait for the user's Confirm in the chat.
// There are no delete tools on purpose.
const { PassThrough } = require("stream");
const log = require("../log");
const { GUIDE } = require("./setup-guide");

const bad = (status, message) => Object.assign(new Error(message), { status, problems: [message] });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ROUNDS = 8;
const MAX_MESSAGES = 80;
const RESULT_CHARS = 7000;
const TEXT_CHARS = 60000;    // results that hold a whole prompt or guide
const REWRITE_CHARS = 6000;  // longer texts are edited in place, never sent back whole (that could lose text)

// ---- tools ----
// write: needs the user's Confirm. label: what the chat shows. run(args, sid): the API call.
const S = (props, required = []) => ({ type: "object", properties: props, required, additionalProperties: false });
const id = (d) => ({ type: "string", description: d });
const AGENT_FIELDS = {
  name: { type: "string" },
  greeting: { type: "string", description: "The first thing the agent says. {{school_name}} becomes the school's name." },
  instructions: { type: "string", description: "The full prompt: who the agent is, what it does, rules, tone. Markdown headings are fine." },
  provider: { type: "string", enum: ["openai", "grok"] },
  openai_voice: { type: "string", description: "OpenAI voice, e.g. marin, cedar, alloy, coral, sage, verse" },
  voice: { type: "string", description: "Grok voice, e.g. eve, ara, rex, sal, leo" },
  language: { type: "string", description: "auto, or a code like en, es, en-US" },
  max_minutes: { type: "number" },
  after_hours_message: { type: "string" },
  transfer_number: { type: "string", description: "E.164, like +15551234567" },
  tools: { type: "object", description: "Tool permissions, true or false each: lookup, book, update, transfer, take_message. Ones you leave out stay as they are." },
};

const TOOLS = {
  list_schools: { super: true, label: "Looked at schools", desc: "Platform admins only. List schools (id, name, status). Optional search text.",
    params: S({ q: { type: "string" } }), run: (a) => ["GET", "/admin/schools" + (a.q ? "?q=" + encodeURIComponent(a.q) : ""), null, null] },
  get_setup_progress: { label: "Checked setup progress", desc: "The school's setup checklist and what's left.", params: S({}), run: (a, sid) => ["GET", `/schools/${sid}/setup-guide`] },
  list_agents: { label: "Looked at agents", desc: "List the school's agents with type, status, voice and phone numbers.", params: S({}),
    run: (a, sid) => ["GET", `/schools/${sid}/agents`], pick: (r) => ({ agents: (r.agents || []).map((x) => ({ id: x.id, name: x.name, type: x.type, mode: x.mode, status: x.status, provider: x.provider, voice: x.provider === "openai" ? x.openai_voice : x.voice, language: x.language, phone_numbers: (x.phone_numbers || []).map((n) => n.e164 || n) })) }) },
  get_agent: { label: "Read an agent", desc: "One agent's full settings: greeting, instructions, voice, tools, knowledge, call settings.", params: S({ agent_id: id("Agent id") }, ["agent_id"]),
    run: (a, sid) => ["GET", `/schools/${sid}/agents/${a.agent_id}`], pick: (r) => ({ agent: r.agent && { ...r.agent, flow: r.agent.flow ? `(conversational flow with ${(r.agent.flow.nodes || []).length} steps)` : undefined }, versions: (r.versions || []).slice(0, 5).map((v) => ({ version: v.version, note: v.note, at: v.created_at })) }) },
  list_templates: { label: "Looked at templates", desc: "Agent templates you can start from (key and name).", params: S({}), run: () => ["GET", "/agent-templates"] },
  list_knowledge: { label: "Looked at guides", desc: "The school's knowledge base guides (id, title, folder).", params: S({}),
    run: (a, sid) => ["GET", `/schools/${sid}/knowledge`], pick: (r) => ({ guides: (r.docs || []).map((d) => ({ id: d.id, title: d.title || d.name, folder: d.folder, chars: (d.content || "").length || d.size })), media: (r.media || []).length }) },
  get_guide: { label: "Read a guide", desc: "One guide's full text.", params: S({ guide_id: id("Guide id") }, ["guide_id"]), run: (a, sid) => ["GET", `/schools/${sid}/knowledge/docs/${a.guide_id}`] },
  list_calls: { label: "Looked at calls", desc: "Recent calls and chats, newest first. Filters are optional.",
    params: S({ q: { type: "string", description: "Search text" }, agent_id: { type: "string" }, attention: { type: "boolean", description: "Only calls needing a person" }, direction: { type: "string", enum: ["inbound", "outbound"] }, limit: { type: "number" } }),
    run: (a, sid) => { const q = new URLSearchParams(); if (a.q) q.set("q", a.q); if (a.agent_id) q.set("agent", a.agent_id); if (a.attention) q.set("attention", "1"); if (a.direction) q.set("direction", a.direction); q.set("limit", String(Math.min(50, Math.max(1, Number(a.limit) || 20)))); return ["GET", `/schools/${sid}/calls?` + q]; },
    pick: (r) => ({ total: r.total, calls: (r.calls || []).map((c) => ({ id: c.id, at: c.started_at || c.created_at, direction: c.direction, channel: c.channel, from: c.from_number, to: c.to_number, agent: c.agent_name || c.agent_id, status: c.status, seconds: c.duration_sec, end_reason: c.end_reason, summary: c.summary && String(c.summary).slice(0, 240), sentiment: c.sentiment, needs_attention: c.needs_attention, callback_requested: c.callback_requested, is_test: c.is_test })) }) },
  get_call: { label: "Read a call", desc: "One call's transcript, summary and the actions the agent took. Use it to debug what went wrong.", params: S({ call_id: id("Call id") }, ["call_id"]),
    run: (a, sid) => ["GET", `/schools/${sid}/calls/${a.call_id}`], pick: (r) => ({ call: r.call, transcript: (r.messages || []).map((m) => `${m.role}: ${String(m.content || m.text || "").slice(0, 600)}`), actions: r.actions }) },
  list_phone_numbers: { label: "Looked at phone numbers", desc: "The school's phone numbers and which agent answers each.", params: S({}),
    run: (a, sid) => ["GET", `/schools/${sid}/phone-numbers`], pick: (r) => ({ numbers: (r.numbers || []).map((n) => ({ id: n.id, e164: n.e164, label: n.label, agent_id: n.agent_id, status: n.status })), phone_calls_on: r.phoneCallsOn }) },
  list_campaigns: { label: "Looked at the dialer", desc: "Outbound campaigns in the Dialer: standard (from a list) and auto-enroll (from rules).", params: S({}), run: (a, sid) => ["GET", `/schools/${sid}/campaigns`] },
  get_campaign: { label: "Read a campaign", desc: "One campaign with its numbers so far.", params: S({ campaign_id: id("Campaign id") }, ["campaign_id"]), run: (a, sid) => ["GET", `/schools/${sid}/campaigns/${a.campaign_id}`] },

  create_agent: { write: true, label: "Create agent", desc: "Create a new single-prompt agent. Write a full, well-structured prompt in instructions.",
    params: S({ template: { type: "string", description: "Optional: a template key from list_templates; leave out to start blank" }, ...AGENT_FIELDS }, ["name"]),
    run: (a, sid) => ["POST", `/schools/${sid}/agents`, { ...a, template: a.template || "blank", mode: "single_prompt" }],
    say: (a) => `Create the agent "${a.name}"` + (a.template ? ` from the ${a.template} template` : ""), pick: (r) => ({ agent: r.agent && { id: r.agent.id, name: r.agent.name, version: r.agent.version } }) },
  update_agent: { write: true, label: "Change agent", desc: "Change an agent. Send only the fields to change. For instructions, send the whole new prompt (read it first with get_agent).",
    params: S({ agent_id: id("Agent id"), note: { type: "string", description: "Short note for the version history" }, ...AGENT_FIELDS }, ["agent_id"]),
    run: (a, sid) => { const { agent_id, ...b } = a; return ["PATCH", `/schools/${sid}/agents/${agent_id}`, { note: "Changed by Conductor", ...b }]; },
    say: (a) => `Change ${Object.keys(a).filter((k) => !["agent_id", "note"].includes(k)).join(", ") || "nothing"} on the agent`, pick: (r) => ({ agent: r.agent && { id: r.agent.id, name: r.agent.name, version: r.agent.version }, changed: r.changed }) },
  set_agent_status: { write: true, label: "Pause or turn on agent", desc: "Pause an agent or turn it back on.", params: S({ agent_id: id("Agent id"), status: { type: "string", enum: ["active", "paused"] } }, ["agent_id", "status"]),
    run: (a, sid) => ["POST", `/schools/${sid}/agents/${a.agent_id}/status`, { status: a.status }], say: (a) => (a.status === "paused" ? "Pause" : "Turn on") + " the agent" },
  create_guide: { write: true, label: "Add guide", desc: "Add a knowledge base guide. Use clear headings and short facts.",
    params: S({ title: { type: "string" }, content: { type: "string", description: "Markdown" }, folder: { type: "string" } }, ["title", "content"]),
    run: (a, sid) => ["POST", `/schools/${sid}/knowledge/docs`, a], say: (a) => `Add the guide "${a.title}"`, pick: (r) => ({ guide: r.doc && { id: r.doc.id, title: r.doc.title || r.doc.name } }) },
  update_guide: { write: true, label: "Change guide", desc: "Replace a guide's text (read it first with get_guide and send the whole new text).",
    params: S({ guide_id: id("Guide id"), content: { type: "string" } }, ["guide_id", "content"]),
    run: (a, sid) => ["PATCH", `/schools/${sid}/knowledge/docs/${a.guide_id}`, { content: a.content }], say: () => "Update a guide's text", pick: (r) => ({ guide: r.doc && { id: r.doc.id, title: r.doc.title || r.doc.name } }) },
  assign_number: { write: true, label: "Connect number to agent", desc: "Pick which agent answers a phone number (agent_id empty to unassign).",
    params: S({ number_id: id("Phone number id"), agent_id: { type: "string" } }, ["number_id"]),
    run: (a, sid) => ["PATCH", `/schools/${sid}/phone-numbers/${a.number_id}`, { agent_id: a.agent_id || null }], say: (a) => (a.agent_id ? "Connect a phone number to an agent" : "Take the agent off a phone number") },
  create_campaign: { write: true, label: "Create campaign", desc: "Create a Dialer campaign. kind 'auto' adds callers by rules; 'standard' calls an uploaded list (the user uploads the list in the app).",
    params: S({ name: { type: "string" }, kind: { type: "string", enum: ["standard", "auto"] }, agent_id: { type: "string" }, phone_number_id: { type: "string", description: "The number the calls come from" },
      rules: { type: "object", description: "auto only, true/false each: callback_requested, missed, after_hours, needs_attention, all_callers" }, delay_minutes: { type: "number", description: "auto only: wait before calling" },
      max_attempts: { type: "number" }, start: { type: "boolean", description: "Start it right away" } }, ["name", "kind"]),
    run: (a, sid) => ["POST", `/schools/${sid}/campaigns`, { name: a.name, kind: a.kind, agent_id: a.agent_id || null, phone_number_id: a.phone_number_id || null, ...(a.max_attempts ? { max_attempts: a.max_attempts } : {}),
      ...(a.kind === "auto" ? { enroll: { rules: a.rules || { callback_requested: true }, delay_minutes: a.delay_minutes == null ? 5 : a.delay_minutes } } : {}) }],
    after: async (a, r, sid, call) => (a.start && r.campaign ? (await call("PATCH", `/schools/${sid}/campaigns/${r.campaign.id}`, { status: "active" })) : r),
    say: (a) => `Create the ${a.kind === "auto" ? "auto-enroll" : "standard"} campaign "${a.name}"${a.start ? " and start it" : ""}` },
  add_campaign_contact: { write: true, label: "Add person to campaign", desc: "Add one person to a Dialer campaign so the agent calls them.",
    params: S({ campaign_id: id("Campaign id"), phone: { type: "string", description: "With country code" }, name: { type: "string" }, delay_minutes: { type: "number" }, note: { type: "string", description: "Why we're calling; the agent sees it as {{reason}}" } }, ["campaign_id", "phone"]),
    run: (a, sid) => ["POST", `/schools/${sid}/campaigns/${a.campaign_id}/enroll`, { phone: a.phone, name: a.name || "", delay_minutes: a.delay_minutes || 0, variables: a.note ? { reason: a.note } : {} }],
    say: (a) => `Add ${a.name || a.phone} to a campaign` },
  set_campaign_status: { write: true, label: "Start or pause campaign", desc: "Start (active) or pause a campaign.", params: S({ campaign_id: id("Campaign id"), status: { type: "string", enum: ["active", "paused"] } }, ["campaign_id", "status"]),
    run: (a, sid) => ["PATCH", `/schools/${sid}/campaigns/${a.campaign_id}`, { status: a.status }], say: (a) => (a.status === "active" ? "Start" : "Pause") + " the campaign" },
};

function toolDefs(isSuper) {
  return Object.entries(TOOLS).filter(([, t]) => isSuper || !t.super).map(([name, t]) => ({
    type: "function",
    function: { name, description: t.desc + (t.write ? " (The user confirms before it runs.)" : ""), parameters: isSuper && !t.super ? { ...t.params, properties: { ...t.params.properties, school_id: { type: "string", description: "Platform admins: which school (defaults to the chat's school)" } } } : t.params },
  }));
}

const NICE = { openai_voice: "Voice", voice: "Voice", provider: "Voice provider", max_minutes: "Max call minutes", after_hours_message: "After-hours message", transfer_number: "Transfer to", delay_minutes: "Wait (minutes)", rules: "Add people when", kind: "Type", start: "Start now", max_attempts: "Tries per person", content: "Text" };
const clip = (v, max = RESULT_CHARS) => { const s = JSON.stringify(v); return s.length > max ? s.slice(0, max) + "…(cut)" : s; };

// Find-and-replace edits on a prompt or guide. Each "find" must be there exactly once, so an
// edit can't land in the wrong place, and everything else in the text stays as it was.
const EDITS = { type: "array", minItems: 1, items: S({ find: { type: "string", description: "Exact text to change, copied from the current text, long enough to appear only once" }, replace: { type: "string", description: "The new text. To add something, repeat the found text and add to it" } }, ["find", "replace"]) };
function applyEdits(text, edits) {
  if (!Array.isArray(edits) || !edits.length) return { error: "Send at least one edit." };
  let out = String(text || "");
  for (const e of edits) {
    const find = String((e && e.find) || ""); const n = find ? out.split(find).length - 1 : 0;
    if (n !== 1) return { error: `The text "${find.slice(0, 80)}" is there ${n} times; it must match exactly once. Read the current text again and copy it exactly.` };
    out = out.split(find).join(String(e.replace == null ? "" : e.replace));
  }
  return { text: out };
}
const agentPath = (a, sid) => `/schools/${sid}/agents/${a.agent_id}`;
const guidePath = (a, sid) => `/schools/${sid}/knowledge/docs/${a.guide_id}`;
const problem = (r) => (r.data.problems || []).join(" ") || r.data.error || "It didn't work.";
// Each prepare() returns { error } or the body to save. It runs before the Confirm card is
// shown (so mistakes go back to the model) and again on Confirm (so it uses the latest text).
Object.assign(TOOLS, {
  edit_agent_prompt: { write: true, label: "Edit agent prompt", desc: "Change parts of an agent's instructions and keep the rest as it is. The best way to fix an existing prompt. Read it first with get_agent.",
    params: S({ agent_id: id("Agent id"), edits: EDITS, note: { type: "string", description: "Short note for the version history" } }, ["agent_id", "edits"]),
    prepare: async (a, sid, call) => { const r = await call("GET", agentPath(a, sid)); if (r.status >= 300) return { error: problem(r) }; const e = applyEdits(r.data.agent.instructions, a.edits); return e.error ? e : { body: { instructions: e.text, note: a.note || "Changed by Conductor" } }; },
    run: (a, sid, body) => ["PATCH", agentPath(a, sid), body], say: () => "Edit the agent's prompt", pick: TOOLS.update_agent.pick },
  edit_guide: { write: true, label: "Edit guide", desc: "Change parts of a guide and keep the rest as it is. Read it first with get_guide.",
    params: S({ guide_id: id("Guide id"), edits: EDITS }, ["guide_id", "edits"]),
    prepare: async (a, sid, call) => { const r = await call("GET", guidePath(a, sid)); if (r.status >= 300) return { error: problem(r) }; const e = applyEdits(r.data.doc.content, a.edits); return e.error ? e : { body: { content: e.text } }; },
    run: (a, sid, body) => ["PATCH", guidePath(a, sid), body], say: () => "Edit a guide", pick: TOOLS.update_guide.pick },
});
TOOLS.get_agent.max = TEXT_CHARS; TOOLS.get_guide.max = TEXT_CHARS;
TOOLS.update_agent.prepare = async (a, sid, call) => {
  const { agent_id, ...b } = a;
  if (!Object.keys(b).some((k) => k !== "note")) return { error: "Nothing to change was sent." };
  if (b.instructions === undefined && !b.tools) return { body: { note: "Changed by Conductor", ...b } };
  const r = await call("GET", agentPath(a, sid));
  if (r.status >= 300) return { error: problem(r) };
  if (b.instructions !== undefined && String(r.data.agent.instructions || "").length > REWRITE_CHARS) return { error: "This prompt is long. Use edit_agent_prompt so the rest of it stays as it is." };
  if (b.tools) b.tools = { ...(r.data.agent.tools || {}), ...b.tools };
  return { body: { note: "Changed by Conductor", ...b } };
};
TOOLS.update_agent.run = (a, sid, body) => ["PATCH", agentPath(a, sid), body];
TOOLS.update_guide.prepare = async (a, sid, call) => {
  const r = await call("GET", guidePath(a, sid));
  if (r.status >= 300) return { error: problem(r) };
  if (String(r.data.doc.content || "").length > REWRITE_CHARS) return { error: "This guide is long. Use edit_guide so the rest of it stays as it is." };
  return { body: { content: a.content } };
};

// The last n messages, never starting in the middle of a tool step (the model refuses that).
function recent(list, n) {
  const out = list.slice(-n);
  while (out.length && out[0].role === "tool") out.shift();
  return out;
}

function createConductor({ store, pool, env = {}, fetchImpl = globalThis.fetch, handler }) {
  const openaiKey = () => process.env.OPENAI_API_KEY || env.openaiKey || "";
  const xaiKey = () => process.env.XAI_API_KEY || env.xaiKey || "";

  // ---- storage ----
  const row = (r) => r && ({ ...r, messages: r.messages || [], pending: r.pending || null });
  const chats = {
    async list(userId) { const { rows } = await pool.query(`SELECT c.id, c.title, c.school_id, s.name AS school_name, c.updated_at FROM platform.conductor_chats c LEFT JOIN platform.schools s ON s.id = c.school_id WHERE c.user_id = $1 ORDER BY c.updated_at DESC LIMIT 50`, [userId]); return rows; },
    async get(userId, id) { if (!UUID.test(id)) return null; const { rows } = await pool.query(`SELECT * FROM platform.conductor_chats WHERE id = $1 AND user_id = $2`, [id, userId]); return row(rows[0]); },
    async create(userId, schoolId, agentId) { const { rows } = await pool.query(`INSERT INTO platform.conductor_chats (user_id, school_id, agent_id) VALUES ($1, $2, $3) RETURNING *`, [userId, schoolId || null, agentId || null]); return row(rows[0]); },
    async save(c) { await pool.query(`UPDATE platform.conductor_chats SET title = $2, messages = $3, pending = $4, school_id = $5, updated_at = now() WHERE id = $1`, [c.id, c.title, JSON.stringify(recent(c.messages, MAX_MESSAGES)), c.pending ? JSON.stringify(c.pending) : null, c.school_id || null]); },
    async remove(userId, id) { if (!UUID.test(id)) return 0; const r = await pool.query(`DELETE FROM platform.conductor_chats WHERE id = $1 AND user_id = $2`, [id, userId]); return r.rowCount; },
  };

  // ---- the platform's API, as the user ----
  function caller(req) {
    const headers = { host: req.headers.host || "localhost", cookie: req.headers.cookie || "", "x-platform": "1", "content-type": "application/json", "user-agent": "DSS Voice Conductor" };
    if (req.headers["x-forwarded-proto"]) headers["x-forwarded-proto"] = req.headers["x-forwarded-proto"];
    if (req.headers["x-forwarded-for"]) headers["x-forwarded-for"] = req.headers["x-forwarded-for"];
    return (method, path, body) => new Promise((resolve) => {
      const fake = new PassThrough();
      Object.assign(fake, { method, url: "/platform/api" + path, headers, socket: req.socket, connection: req.socket });
      const chunks = []; let status = 200;
      const res = {
        headersSent: false, statusCode: 200, setHeader() {}, getHeader() {}, removeHeader() {},
        writeHead(s) { status = s; this.statusCode = s; this.headersSent = true; return this; },
        write(c) { if (c) chunks.push(Buffer.from(c)); return true; },
        end(c) { if (c) chunks.push(Buffer.from(c)); let data = {}; try { data = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch (_) { data = {}; } resolve({ status, data }); },
        on() {}, once() {}, emit() {},
      };
      try { if (!handler(fake, res)) resolve({ status: 404, data: { error: "not_found" } }); } catch (e) { resolve({ status: 500, data: { error: "server_error" } }); }
      fake.end(body == null ? undefined : JSON.stringify(body));
    });
  }

  // checkOnly: look for mistakes in a change without making it.
  async function runTool(name, args, chat, ctx, call, checkOnly = false) {
    const t = TOOLS[name];
    if (!t || (t.super && !ctx.isSuper)) return { ok: false, error: "That tool isn't available." };
    const a = { ...(args || {}) };
    let sid = chat.school_id;
    if (ctx.isSuper && a.school_id) { sid = a.school_id; }
    delete a.school_id;
    if (!ctx.isSuper) sid = ctx.schoolId;
    if (!t.super && !sid) return { ok: false, error: "No school picked. Ask which school, or use list_schools to find it." };
    if (sid && !UUID.test(sid)) return { ok: false, error: "That school id isn't valid." };
    for (const k of ["agent_id", "guide_id", "call_id", "number_id", "campaign_id"]) if (a[k] && !UUID.test(a[k])) return { ok: false, error: `${k} must be an id from a list tool.` };
    let prepared;
    if (t.prepare) { const p = await t.prepare(a, sid, call); if (p.error) return { ok: false, error: p.error }; prepared = p.body; }
    if (checkOnly) return { ok: true };
    const [m, path, body] = t.run(a, sid, prepared);
    let r = await call(m, path, body);
    if (r.status < 300 && t.after) { const r2 = await t.after(a, r.data, sid, call); if (r2 && r2.status) r = r2.status < 300 ? { status: r.status, data: { ...r.data, ...r2.data } } : r2; }
    if (r.status >= 300) return { ok: false, status: r.status, error: (r.data.problems || []).join(" ") || r.data.error || "It didn't work." };
    return { ok: true, result: t.pick ? t.pick(r.data) : r.data };
  }

  // ---- the model ----
  function model() {
    if (openaiKey()) return { url: "https://api.openai.com/v1/chat/completions", key: openaiKey(), model: process.env.CONDUCTOR_MODEL || "gpt-4.1" };
    if (xaiKey()) return { url: (env.xaiApiBase || "https://api.x.ai") + "/v1/chat/completions", key: xaiKey(), model: process.env.CONDUCTOR_XAI_MODEL || "grok-3" };
    return null;
  }
  async function complete(messages, tools) {
    const m = model();
    if (!m) throw bad(503, "Conductor isn't available: no AI key is set on the server.");
    let data;
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 60000);
      const r = await fetchImpl(m.url, { method: "POST", signal: ctrl.signal, headers: { Authorization: "Bearer " + m.key, "Content-Type": "application/json" },
        body: JSON.stringify({ model: m.model, temperature: 0.2, max_tokens: 8000, messages, tools, tool_choice: "auto" }) });
      clearTimeout(t);
      data = await r.json().catch(() => ({}));
      if (!r.ok) { log.warn("conductor_model_error", { status: r.status }); throw new Error("model"); }
    } catch (_) { throw bad(502, "Conductor couldn't answer just now. Try again in a moment."); }
    return ((data.choices || [])[0] || {}).message || { role: "assistant", content: "" };
  }

  async function system(chat, ctx) {
    const school = chat.school_id ? await store.school.get(chat.school_id) : null;
    const open = chat.school_id && chat.agent_id ? await store.agents.get(chat.school_id, chat.agent_id) : null;
    const today = new Date().toISOString().slice(0, 10);
    return [
      `You are Conductor, the AI assistant inside DSS Voice (an AI phone and chat agent platform for driving schools). Today is ${today}.`,
      `You are working for ${ctx.user.name || ctx.user.email}, ${ctx.isSuper ? "a platform admin (DSS) who can work on any school" : "an admin of their driving school"}.`,
      school ? `The school for this chat: ${school.name} (id ${school.id}).` : ctx.isSuper ? "No school is picked for this chat yet. Use list_schools, and pass school_id to tools." : "",
      open ? `The user has this agent open in the editor: "${open.name}" (id ${open.id}, ${open.mode === "flow" ? "conversational flow" : "single prompt"}). "This agent", "it" or "the prompt" means this one. Read it with get_agent before changing it.` : null,
      "",
      "You do the work in the app for them with your tools: build agents and write their prompts, change agents, add and fix guides, look at calls and debug why an agent did something, connect numbers, and set up Dialer campaigns.",
      "How to work:",
      "- Look before you change: read the agent, guide or call first. Never invent ids; get them from list tools.",
      "- When building an agent, write a complete prompt in instructions with sections: Role, School facts (only what you know), What to do, Rules, Tone. Keep the greeting short. Ask one short question first only if you really can't guess (like the school's name or what the agent is for).",
      "- To change an existing prompt or guide, use edit_agent_prompt or edit_guide with small exact edits, so everything else stays as it is.",
      "- You can't change the steps of a conversational flow; you can change its global prompt and settings. Say so if they ask for a step.",
      "- To debug, read the call's transcript, say plainly what went wrong, then offer the exact fix (usually a prompt or guide change) and make it if they agree or asked you to fix it.",
      "- Tools that change things wait for the user to press Confirm. Just call them; don't ask 'shall I?' in text first. If they cancel, accept it and ask what to change.",
      "- After changes, say in one or two lines what changed and where to see it (menu > page). Suggest testing with Test agent.",
      "- You can't delete things, buy phone numbers, change billing or minutes, or upload contact lists; tell them where in the app to do that.",
      "- Reply in plain, short, friendly English. Use short lists only when it helps.",
      "",
      "The Dialer (menu: Dialer) makes outbound calls: a standard campaign calls everyone on an uploaded list; an auto-enroll campaign adds people by itself (callers who asked for a callback, missed calls, after-hours callers, calls needing attention, or anyone who called) or through the API/CRM, and calls them after a wait, inside calling hours.",
      "",
      GUIDE,
    ].filter((x) => x !== null).join("\n");
  }

  // Runs the model until it answers in text or wants a change confirmed.
  async function loop(chat, ctx, call) {
    const tools = toolDefs(ctx.isSuper);
    const sys = { role: "system", content: await system(chat, ctx) };
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const msg = await complete([sys, ...recent(chat.messages, 40)], tools);
      const calls = Array.isArray(msg.tool_calls) ? msg.tool_calls.filter((c) => c && c.function && TOOLS[c.function.name]) : [];
      const said = { role: "assistant", content: msg.content || "", ...(calls.length ? { tool_calls: calls.map((c) => ({ id: c.id, type: "function", function: { name: c.function.name, arguments: c.function.arguments || "{}" } })) } : {}) };
      chat.messages.push(said);
      if (!calls.length) return;
      const writes = [];
      for (const c of calls) {
        const t = TOOLS[c.function.name];
        const answer = (r) => chat.messages.push({ role: "tool", tool_call_id: c.id, content: clip(r, t.max) });
        let args;
        try { args = JSON.parse(c.function.arguments || "{}"); } catch (_) {
          said.tool_calls.find((x) => x.id === c.id).function.arguments = "{}";
          answer({ ok: false, retry: true, error: "That was cut off before it finished. Send a smaller change." }); continue;
        }
        if (t.write) {
          const chk = await runTool(c.function.name, args, chat, ctx, call, true);
          if (!chk.ok) { answer({ ...chk, retry: true }); continue; }   // the model fixes it; the user never sees a broken card
          writes.push({ id: c.id, tool: c.function.name, label: t.label, summary: t.say ? t.say(args) : t.label, args });
          continue;
        }
        const r = await runTool(c.function.name, args, chat, ctx, call);
        answer(r);
      }
      if (writes.length) { chat.pending = { actions: writes }; return; }
    }
    chat.messages.push({ role: "assistant", content: "I've looked at a lot for this one. Tell me what you'd like me to do next." });
  }

  // ---- what the app shows ----
  function view(chat) {
    const items = []; const labels = {};
    for (const m of chat.messages) {
      if (m.role === "user") items.push({ type: "user", text: m.content });
      else if (m.role === "assistant") {
        if (m.content && String(m.content).trim()) items.push({ type: "assistant", text: m.content });
        for (const c of m.tool_calls || []) { const t = TOOLS[c.function.name] || {}; let a = {}; try { a = JSON.parse(c.function.arguments || "{}"); } catch (_) {} labels[c.id] = { label: t.write && t.say ? t.say(a) : t.label || c.function.name, write: !!t.write, tool: c.function.name }; }
      } else if (m.role === "tool") {
        let r = {}; try { r = JSON.parse(m.content); } catch (_) { r = { ok: true }; }
        if (r.retry) continue;   // a mistake the model corrected by itself
        const l = labels[m.tool_call_id] || { label: "Step" };
        items.push({ type: "step", label: l.label, write: l.write, tool: l.tool, ok: r.ok !== false, cancelled: !!r.cancelled, error: r.ok === false && !r.cancelled ? r.error : undefined, link: l.write && r.ok ? linkFor(l.tool, r.result) : undefined });
      }
    }
    return { id: chat.id, title: chat.title, school_id: chat.school_id, items, pending: chat.pending ? chat.pending.actions.map(({ id, tool, label, summary, args }) => ({ id, tool, label, summary, details: details(tool, args) })) : null };
  }
  function linkFor(tool, result) {
    if (!result) return undefined;
    if (["create_agent", "update_agent", "edit_agent_prompt"].includes(tool) && result.agent) return `/agents/${result.agent.id}`;
    if (["create_guide", "update_guide", "edit_guide"].includes(tool) && result.guide) return "/knowledge";
    if (tool === "create_campaign" && result.campaign) return `/campaigns/${result.campaign.id}`;
    return undefined;
  }
  // What a confirm card lists, in plain words (long text cut).
  function details(tool, args) {
    const out = [];
    for (const [k, v] of Object.entries(args || {})) {
      if (/_id$/.test(k) || k === "note" || v === undefined || v === null || v === "") continue;
      const label = NICE[k] || k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
      if (k === "edits" && Array.isArray(v)) {
        v.forEach((e, i) => { const n = v.length > 1 ? ` ${i + 1}` : ""; const add = (l, x) => out.push({ label: l + n, value: String(x || "") || "(removed)", long: String(x || "").length > 160 }); add("Change", e && e.find); add("To", e && e.replace); });
        continue;
      }
      // Tool permissions only list what changes, on or off.
      const val = k === "tools" ? Object.entries(v).map(([x, on]) => `${x.replace(/_/g, " ")} ${on ? "on" : "off"}`).join(", ")
        : typeof v === "object" ? Object.entries(v).filter(([, x]) => x).map(([x]) => x.replace(/_/g, " ")).join(", ") || "none" : String(v);
      out.push({ label, value: val, long: val.length > 160 });
    }
    return out;
  }

  // ---- entry points (called from index.js) ----
  function scopeFor(ctx, schoolId) {
    if (!ctx.isSuper) return ctx.schoolId;
    return schoolId && UUID.test(schoolId) ? schoolId : ctx.actingSchoolId || null;
  }
  // agentId: the agent open in the editor, so "fix this" needs no explaining.
  async function start(ctx, schoolId, agentId) {
    const sid = scopeFor(ctx, schoolId);
    if (agentId && !(sid && UUID.test(agentId) && (await store.agents.get(sid, agentId)))) throw bad(404, "That agent isn't in this school.");
    return view(await chats.create(ctx.user.id, sid, agentId));
  }
  async function say(req, ctx, chatId, text) {
    const chat = await chats.get(ctx.user.id, chatId);
    if (!chat) throw bad(404, "That chat isn't there any more.");
    const t = String(text || "").trim().slice(0, 4000);
    if (!t) throw bad(400, "Type a message.");
    if (chat.pending) {   // a new message instead of Confirm: treat the waiting changes as cancelled
      for (const a of chat.pending.actions) chat.messages.push({ role: "tool", tool_call_id: a.id, content: JSON.stringify({ ok: false, cancelled: true, error: "The user didn't confirm this and sent a new message instead." }) });
      chat.pending = null;
    }
    if (!chat.title) chat.title = t.replace(/\s+/g, " ").slice(0, 60);
    const mine = { role: "user", content: t };
    chat.messages.push(mine);
    try { await loop(chat, ctx, caller(req)); } catch (e) {
      if (chat.messages[chat.messages.length - 1] === mine) chat.messages.pop();   // no answer came: the app keeps the text to send again
      throw e;
    } finally { await chats.save(chat); }
    return view(chat);
  }
  async function decide(req, ctx, chatId, approve) {
    const chat = await chats.get(ctx.user.id, chatId);
    if (!chat) throw bad(404, "That chat isn't there any more.");
    if (!chat.pending) return view(chat);
    const call = caller(req);
    const actions = chat.pending.actions; chat.pending = null;
    for (const a of actions) {
      const r = approve ? await runTool(a.tool, a.args, chat, ctx, call) : { ok: false, cancelled: true, error: "The user pressed Cancel." };
      chat.messages.push({ role: "tool", tool_call_id: a.id, content: clip(r) });
    }
    try { await loop(chat, ctx, call); } finally { await chats.save(chat); }
    return view(chat);
  }
  async function get(ctx, chatId) { const c = await chats.get(ctx.user.id, chatId); if (!c) throw bad(404, "That chat isn't there any more."); return view(c); }

  return { start, say, decide, get, list: (ctx) => chats.list(ctx.user.id), remove: (ctx, id) => chats.remove(ctx.user.id, id), TOOLS, toolDefs, _caller: caller };
}

module.exports = { createConductor, TOOLS };
