"use strict";
// Live OpenAI web calls for the Agent Editor's Test button.
//
// start(): the server builds the agent's session (prompt or compiled flow,
// voice, its scoped knowledge, tools) and asks OpenAI for a short-lived client
// secret (POST /v1/realtime/client_secrets). The browser uses that secret to
// open a WebRTC call straight to OpenAI. OPENAI_API_KEY never leaves the server.
//
// tool(): the browser forwards the model's tool calls here. search_agent_knowledge
// searches ONLY the guides this agent is allowed to read (captured at start), and
// every query is recorded so the panel can show which guides were used.
//
// end(): the test call is kept in Calls (channel "web", marked as a test).
const crypto = require("crypto");
const log = require("../log");
const { applyAgent } = require("./runtime");
const { fillSchool } = require("./telephony/routing");
const { vadFor, transcriptionFor, settingsOf, redact } = require("./agent-settings");

const TTL_MS = 10 * 60 * 1000;      // a test call can run 10 minutes
const MAX_CALLS = 200;
const bad = (status, msg, extra) => Object.assign(new Error("bad_request"), { status, problems: [msg], ...extra });

const TOOLS = [
  { type: "function", name: "search_agent_knowledge", description: "Search this agent's knowledge base (the guides attached to it). Use it before answering questions about the school: courses, prices, policies, locations, hours.",
    parameters: { type: "object", properties: { query: { type: "string", description: "What to look up, in a few words." } }, required: ["query"] } },
  { type: "function", name: "end_call", description: "End the call after you have said goodbye.", parameters: { type: "object", properties: { reason: { type: "string" } }, required: [] } },
];

function langName(code) {
  if (!code || code === "auto") return "";
  try { return new Intl.DisplayNames(["en"], { type: "language" }).of(code) || code; } catch (_) { return code; }
}

function createWebCalls({ store, runtime, env = {}, fetchImpl = globalThis.fetch, config, getTel = () => null, now = () => new Date() }) {
  const calls = new Map(); // id -> session record
  const key = () => process.env.OPENAI_API_KEY || env.openaiKey || "";
  const sweep = () => { const t = Date.now(); for (const [id, c] of calls) if (c.expires < t - TTL_MS) calls.delete(id); while (calls.size > MAX_CALLS) calls.delete(calls.keys().next().value); };

  // Everything the session needs; exported for tests through start().
  async function sessionFor(agent, school) {
    const p = await runtime.promptFor(agent, school);
    const base = config && config.globalSettings ? safe(() => config.globalSettings()) || {} : {};
    const s = applyAgent(base, agent, school);
    const when = now();
    const tz = (school && school.timezone) || "UTC";
    const vars = {
      school_name: school ? school.name : "", agent_name: agent.name,
      current_date: when.toLocaleDateString("en-US", { timeZone: tz, weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      current_time: when.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }),
    };
    const fill = (t) => fillSchool(String(t || ""), school).replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    const docs = p.rows.map((r) => ({ id: r.id, title: r.title || r.name, scope: r.scope }));
    const lang = langName(agent.language);
    const instructions = [
      fill(p.instructions),
      "",
      "## This call",
      "This is a live voice call in the web browser (a test call from the school's admin console). Keep replies short and natural for speech.",
      lang ? `Always speak ${lang}.` : "Answer in the language the caller speaks.",
      docs.length ? `Your knowledge base has ${docs.length} guide${docs.length === 1 ? "" : "s"}: ${docs.slice(0, 40).map((d) => `"${d.title}"`).join(", ")}. Look things up with search_agent_knowledge.` : "You have no knowledge base guides attached.",
    ].join("\n");
    return {
      model: (s && s.openaiModel) || base.openaiModel || "gpt-realtime-mini",
      voice: agent.openai_voice || "marin",
      speed: Number(agent.speed) || 1,
      instructions,
      greeting: agent.greeting ? fill(agent.greeting) : "",
      docs, scoped: p,
    };
  }
  function safe(f) { try { return f(); } catch (_) { return null; } }

  async function start(sid, agent, actor) {
    const k = key();
    if (!k) throw bad(503, "OpenAI isn't set up on the server yet. Add OPENAI_API_KEY (Render: Environment, Azure: Key Vault) and try again.", { error: "openai_not_configured" });
    const school = await store.school.get(sid);
    const sess = await sessionFor(agent, school);
    const body = {
      expires_after: { anchor: "created_at", seconds: 600 },
      session: {
        type: "realtime", model: sess.model, instructions: sess.instructions,
        output_modalities: ["audio"],
        audio: {
          input: { transcription: transcriptionFor(agent), turn_detection: vadFor(agent) },
          output: { voice: sess.voice, speed: Math.max(0.25, Math.min(1.5, sess.speed)) },
        },
        tools: TOOLS, tool_choice: "auto",
      },
    };
    let r, data;
    try {
      r = await fetchImpl("https://api.openai.com/v1/realtime/client_secrets", { method: "POST", headers: { Authorization: "Bearer " + k, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      data = await r.json().catch(() => ({}));
    } catch (e) {
      log.warn("web_call_openai_unreachable", { code: e.code || e.name });
      throw bad(502, "Couldn't reach OpenAI. Check the server's internet connection and try again.", { error: "openai_unreachable" });
    }
    if (!r.ok) throw openaiError(r.status, data);
    const id = crypto.randomUUID();
    sweep();
    calls.set(id, { id, schoolId: sid, agentId: agent.id, agentName: agent.name, pii: settingsOf(agent).security.pii_redaction, version: agent.version, by: actor ? actor.email : null, started: Date.now(), expires: Date.now() + TTL_MS,
      kb: sess.scoped.kb, rows: sess.scoped.rows, docs: sess.docs, queries: [], ended: false });
    log.info("web_call_started", { agentId: agent.id, guides: sess.docs.length });
    return {
      call_id: id,
      client_secret: data.value || (data.client_secret && data.client_secret.value),
      expires_at: data.expires_at || (data.client_secret && data.client_secret.expires_at) || null,
      model: sess.model, voice: sess.voice, greeting: sess.greeting,
      calls_url: "https://api.openai.com/v1/realtime/calls",
      knowledge: sess.docs, strict: !!(agent.knowledge && agent.knowledge.strict), mode: agent.mode || "single_prompt", version: agent.version,
      silence_timeout_sec: settingsOf(agent).call.silence_timeout_sec,
    };
  }

  function openaiError(status, data) {
    const e = (data && data.error) || {};
    const msg = String(e.message || "").slice(0, 200);
    if (status === 429 && (e.code === "insufficient_quota" || /quota|billing|credit/i.test(msg))) return bad(402, "The OpenAI account has no credit left (quota exceeded). Add billing or credit at platform.openai.com, then try again.", { error: "openai_quota" });
    if (status === 429) return bad(429, "OpenAI is busy right now (rate limit). Wait a moment and try again.", { error: "openai_rate_limited" });
    if (status === 401 || status === 403) return bad(502, "OpenAI refused the server's key" + (msg ? `: ${msg}` : ".") + " Put a working OPENAI_API_KEY on the server.", { error: "openai_key_refused" });
    return bad(502, "OpenAI couldn't start the call" + (msg ? `: ${msg}` : ` (HTTP ${status}).`), { error: "openai_error" });
  }

  // The call must belong to this school AND this agent (URL), or it doesn't exist.
  function mustCall(sid, agentId, callId) {
    const c = calls.get(String(callId));
    if (!c || c.schoolId !== sid || c.agentId !== agentId) throw bad(404, "This test call has ended. Start a new one.");
    if (Date.now() > c.expires) throw bad(410, "This test call has expired. Start a new one.");
    return c;
  }

  async function tool(sid, agentId, callId, b) {
    const c = mustCall(sid, agentId, callId);
    const name = String((b && b.name) || "");
    let args = {};
    try { args = typeof b.arguments === "string" ? JSON.parse(b.arguments || "{}") : (b.arguments || {}); } catch (_) { args = {}; }
    if (name === "search_agent_knowledge" || name === "search_site") {
      const query = String(args.query || "").slice(0, 300);
      const r = query ? c.kb.search(query, "") : { results: [] };
      const byTitle = new Map(c.docs.map((d) => [String(d.title).toLowerCase(), d]));
      const results = (r.results || []).slice(0, 4).map((x) => ({ guide: x.guide, text: x.text, ...(x.faq ? { faq: x.faq } : {}) }));
      const hits = results.map((x) => byTitle.get(String(x.guide).toLowerCase())).filter(Boolean).map((d) => ({ id: d.id, title: d.title }));
      c.queries.push({ query, at: now().toISOString(), hits });
      const output = results.length ? { found: true, results } : { found: false, note: "Nothing in this agent's knowledge base matches. Say you don't have that information and offer to take a message." };
      return { output, hits, query };
    }
    if (name === "end_call") return { output: { ok: true }, end: true };
    return { output: { error: `The tool ${name.slice(0, 40)} isn't available in browser test calls.` } };
  }

  async function end(sid, agentId, callId, b) {
    const c = mustCall(sid, agentId, callId);
    if (c.ended) return { ok: true, call_id: c.savedId || null, queries: c.queries };
    c.ended = true;
    const lines = (Array.isArray(b && b.transcript) ? b.transcript : []).slice(-300)
      .map((l) => ({ role: l && l.role === "user" ? "user" : "agent", content: (c.pii ? redact : String)(String((l && l.content) || "").slice(0, 2000)), at: l && l.at }))
      .filter((l) => l.content.trim());
    const tel = getTel();
    if (tel && lines.length) {
      try {
        const started = new Date(c.started);
        const row = await tel.calls.create(sid, { agent_id: agentId, agent_name: c.agentName, channel: "web", direction: "inbound", provider: "openai", status: "completed", is_test: true });
        await tel.calls.update(sid, row.id, { end_reason: String((b && b.reason) || "user_ended").slice(0, 40), answered_at: started, ended_at: now(), duration_sec: Math.round((Date.now() - c.started) / 1000), caller_name: c.by || null, outcome: "other" });
        for (const l of lines) await tel.calls.addMessage(sid, row.id, { role: l.role, content: l.content, agent_name: l.role === "user" ? null : c.agentName, at: l.at || undefined });
        for (const qy of c.queries) await tel.calls.addAction(sid, row.id, { kind: "tool", name: "search_agent_knowledge", input: { query: qy.query }, output: { guides: qy.hits.map((h) => h.title) } }).catch(() => {});
        c.savedId = row.id;
      } catch (e) { log.warn("web_call_save_failed", { code: e.code || e.name }); }
    }
    return { ok: true, call_id: c.savedId || null, queries: c.queries };
  }

  function info(sid, agentId, callId) {
    const c = mustCall(sid, agentId, callId);
    return { call_id: c.id, knowledge: c.docs, queries: c.queries };
  }

  return { start, tool, end, info, sessionFor, TOOLS, _calls: calls };
}

module.exports = { createWebCalls, TOOLS };
