"use strict";
// Website agent (Milestone 2): one chat and voice widget per school for its own website.
//
// The school pastes   <script src="https://<server>/w/widget.js" data-key="wk_..." async></script>
// The widget talks to the public routes below. They work only when the school's widget is on,
// its "Website agent" switch is on, and the page's origin is one of the school's allowed websites
// (or the admin app itself, for the preview).
//   GET  /w/widget.js                   the widget script
//   GET  /w/api/config?key=             title, colours, what's on
//   POST /w/api/chat                    { key, chat_id?, message } -> { chat_id, reply }
//   POST /w/api/chat/end                { key, chat_id }   saves the chat in Calls
//   POST /w/api/voice                   { key } -> OpenAI Realtime client secret (same as the editor's web call)
//   POST /w/api/voice/:id/tool          knowledge search during the call
//   POST /w/api/voice/:id/end           saves the call (minutes, CRM call log, summary)
// Text chats don't use prepaid minutes; voice calls do.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const log = require("../log");
const { fillSchool } = require("./telephony/routing");

const bad = (status, message, extra = {}) => Object.assign(new Error(message), { status, problems: [message], ...extra });
const KEY = /^wk_[A-Za-z0-9]{20,40}$/;
const CHAT_TTL = 30 * 60000, MAX_CHATS = 2000, MAX_TURNS = 40, MAX_MSG = 1000;
const newKey = () => "wk_" + crypto.randomBytes(18).toString("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 24).padEnd(24, "x");

function originOf(v) {
  try { const u = new URL(String(v).trim()); return /^https?:$/.test(u.protocol) && u.hostname ? u.origin.toLowerCase() : null; } catch (_) { return null; }
}

function createWebsite({ store, pool, runtime, webCalls, getTel, getFinalize, env = {}, fetchImpl = globalThis.fetch, now = () => new Date(), isAppOrigin = () => false }) {
  const q = (sql, args) => pool.query(sql, args);
  const chats = new Map();   // chat_id -> { schoolId, agentId, key, origin, started, last, lines, count }
  const hits = new Map();    // "ip:bucket" -> count (simple per-minute limits)

  // ---------- school settings ----------
  const COLS = "school_id, public_key, agent_id, enabled, allowed_origins, title, welcome, color, chat_enabled, voice_enabled, position, updated_at";
  async function get(sid) {
    let r = await q(`SELECT ${COLS} FROM platform.website_widgets WHERE school_id = $1`, [sid]);
    if (!r.rows[0]) {
      await q("INSERT INTO platform.website_widgets (school_id, public_key) VALUES ($1, $2) ON CONFLICT (school_id) DO NOTHING", [sid, newKey()]);
      r = await q(`SELECT ${COLS} FROM platform.website_widgets WHERE school_id = $1`, [sid]);
    }
    return r.rows[0];
  }
  async function update(sid, b) {
    const cur = await get(sid);
    const v = { ...cur };
    if (b.agent_id !== undefined) {
      if (b.agent_id === null || b.agent_id === "") v.agent_id = null;
      else {
        const a = await store.agents.get(sid, String(b.agent_id)).catch(() => null);   // scoped: another school's agent isn't found
        if (!a || ["in_app_assistant", "student_assistant"].includes(a.type)) throw bad(400, "Pick one of this school's agents.");
        v.agent_id = a.id;
      }
    }
    if (b.allowed_origins !== undefined) {
      const list = Array.isArray(b.allowed_origins) ? b.allowed_origins : String(b.allowed_origins || "").split(/[\s,]+/);
      const out = [];
      for (const raw of list.map((x) => String(x || "").trim()).filter(Boolean)) {
        const o = originOf(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
        if (!o || o.includes("*")) throw bad(400, `"${raw.slice(0, 60)}" isn't a website address. Use the form https://www.yourschool.com`);
        if (!out.includes(o)) out.push(o);
      }
      if (out.length > 10) throw bad(400, "Add up to 10 websites.");
      v.allowed_origins = out;
    }
    if (b.title !== undefined) { v.title = String(b.title || "").trim().slice(0, 60); if (!v.title) throw bad(400, "Give the widget a title."); }
    if (b.welcome !== undefined) v.welcome = String(b.welcome || "").trim().slice(0, 300);
    if (b.color !== undefined) { if (!/^#[0-9A-Fa-f]{6}$/.test(String(b.color))) throw bad(400, "Pick a colour like #005696."); v.color = String(b.color); }
    if (b.position !== undefined) v.position = b.position === "left" ? "left" : "right";
    for (const k of ["enabled", "chat_enabled", "voice_enabled"]) if (b[k] !== undefined) v[k] = !!b[k];
    if (!v.chat_enabled && !v.voice_enabled) throw bad(400, "Keep chat or voice on.");
    if (v.enabled && !v.agent_id) throw bad(400, "Pick the agent that answers on your website first.");
    await q(`UPDATE platform.website_widgets SET agent_id = $2, enabled = $3, allowed_origins = $4, title = $5, welcome = $6, color = $7,
      chat_enabled = $8, voice_enabled = $9, position = $10, updated_at = now() WHERE school_id = $1`,
    [sid, v.agent_id, v.enabled, v.allowed_origins, v.title, v.welcome, v.color, v.chat_enabled, v.voice_enabled, v.position]);
    return get(sid);
  }
  async function rotateKey(sid) {
    await get(sid);
    await q("UPDATE platform.website_widgets SET public_key = $2, updated_at = now() WHERE school_id = $1", [sid, newKey()]);
    return get(sid);
  }

  // ---------- public side ----------
  // Widget by key, only when everything is switched on. -> { w, school, agent }
  async function live(key) {
    if (!KEY.test(String(key || ""))) throw bad(404, "This website chat isn't set up.", { error: "unknown_key" });
    const r = await q(`SELECT ${COLS} FROM platform.website_widgets WHERE public_key = $1`, [key]);
    const w = r.rows[0];
    if (!w) throw bad(404, "This website chat isn't set up.", { error: "unknown_key" });
    const school = await store.school.get(w.school_id);
    if (!school || school.status !== "active" || !(school.features && school.features.website_agent) || !w.enabled || !w.agent_id) throw bad(403, "This website chat is turned off.", { error: "off" });
    const agent = await store.agents.get(w.school_id, w.agent_id);
    if (!agent || agent.status !== "active") throw bad(403, "This website chat is turned off.", { error: "off" });
    return { w, school, agent };
  }
  const originAllowed = (w, origin) => !!origin && (w.allowed_origins.includes(origin) || !!isAppOrigin(origin));
  function limit(ip, what, max) {
    const k = ip + ":" + what + ":" + Math.floor(Date.now() / 60000);
    const n = (hits.get(k) || 0) + 1;
    hits.set(k, n);
    if (hits.size > 20000) hits.clear();
    if (n > max) throw bad(429, "Too many messages. Wait a minute and try again.", { error: "rate_limited" });
  }

  function sweep() {
    const t = Date.now();
    for (const [id, c] of chats) if (t - c.last > CHAT_TTL) { chats.delete(id); saveChat(c).catch(() => {}); }
    while (chats.size > MAX_CHATS) { const [id, c] = chats.entries().next().value; chats.delete(id); saveChat(c).catch(() => {}); }
  }
  const sweeper = setInterval(sweep, 60000); sweeper.unref?.();

  function chatModel() {
    const openai = process.env.OPENAI_API_KEY || env.openaiKey;
    if (openai) return { url: "https://api.openai.com/v1/chat/completions", key: openai, model: process.env.WIDGET_CHAT_MODEL || "gpt-4.1-mini" };
    const xai = process.env.XAI_API_KEY || env.xaiKey;
    if (xai) return { url: (env.xaiApiBase || "https://api.x.ai") + "/v1/chat/completions", key: xai, model: process.env.WIDGET_CHAT_MODEL_XAI || "grok-3-mini" };
    return null;
  }

  async function chat({ key, chat_id, message }, { origin, ip }) {
    const { w, school, agent } = await live(key);
    if (!originAllowed(w, origin)) throw bad(403, "This website isn't allowed to use this chat.", { error: "origin" });
    if (!w.chat_enabled) throw bad(403, "Chat is turned off here.", { error: "off" });
    limit(ip, "chat", 20);
    const text = String(message || "").trim().slice(0, MAX_MSG);
    if (!text) throw bad(400, "Type a message.");
    let c = chat_id ? chats.get(String(chat_id)) : null;
    if (c && (c.key !== key || c.schoolId !== w.school_id)) c = null;
    if (!c) {
      c = { id: crypto.randomUUID(), key, schoolId: w.school_id, agentId: agent.id, agentName: agent.name, origin, started: Date.now(), last: Date.now(), lines: [], count: 0 };
      chats.set(c.id, c);
    }
    if (c.count >= MAX_TURNS) throw bad(429, "This chat is very long. Refresh the page to start a new one.", { error: "too_long" });
    c.count++; c.last = Date.now();
    c.lines.push({ role: "user", content: text, at: now().toISOString() });
    const m = chatModel();
    if (!m) throw bad(503, "The chat isn't available right now.", { error: "no_model" });
    const p = await runtime.promptFor(agent, school);
    let found = [];
    try { found = ((p.kb && p.kb.search(text, "")) || {}).results || []; } catch (_) {}
    const system = [
      fillSchool(p.instructions, school),
      "",
      "## This chat",
      `You are chatting in writing with a visitor on the ${school.name} website: a student, a parent, or someone interested in lessons.`,
      "Answer in 1 to 3 short sentences, in plain text (no headings, no tables). Use the guides below for school facts; if they don't cover it, say so and offer to take their name and number for the office.",
      "Never ask for card numbers, passwords or ID numbers. You can't book or change lessons in this chat; offer to take a message or point them to the phone number.",
      found.length ? "\n## From the school's guides\n" + found.slice(0, 4).map((x) => `### ${x.guide}\n${String(x.text).slice(0, 1200)}`).join("\n\n") : "\n(No guide matched this question.)",
    ].join("\n");
    const messages = [{ role: "system", content: system }, ...c.lines.slice(-20).map((l) => ({ role: l.role === "user" ? "user" : "assistant", content: l.content }))];
    let reply = "";
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetchImpl(m.url, { method: "POST", signal: ctrl.signal, headers: { Authorization: "Bearer " + m.key, "Content-Type": "application/json" }, body: JSON.stringify({ model: m.model, messages, max_tokens: 400, temperature: 0.4 }) });
      clearTimeout(t);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { log.warn("widget_chat_model_error", { status: r.status }); throw new Error("model"); }
      reply = String((((data.choices || [])[0] || {}).message || {}).content || "").trim();
    } catch (_) { c.lines.pop(); c.count--; throw bad(502, "Sorry, the chat couldn't answer just now. Please try again.", { error: "model" }); }
    if (!reply) reply = "Sorry, I didn't catch that. Could you say it another way?";
    c.lines.push({ role: "agent", content: reply.slice(0, 2000), at: now().toISOString() });
    return { chat_id: c.id, reply };
  }

  async function endChat({ key, chat_id }) {
    const c = chats.get(String(chat_id || ""));
    if (!c || c.key !== key) return { ok: true };
    chats.delete(c.id);
    await saveChat(c);
    return { ok: true };
  }

  // A text chat becomes a web call in Calls (no minutes: it has no talk time).
  async function saveChat(c) {
    if (c.saved || !c.lines.some((l) => l.role === "user")) return null;
    c.saved = true;
    const tel = getTel();
    if (!tel) return null;
    try {
      const row = await tel.calls.create(c.schoolId, { agent_id: c.agentId, agent_name: c.agentName, channel: "web", direction: "inbound", provider: "text", status: "in_progress" });
      await q("UPDATE platform.calls SET created_at = $3 WHERE school_id = $1 AND id = $2", [c.schoolId, row.id, new Date(c.started)]);
      for (const l of c.lines) await tel.calls.addMessage(c.schoolId, row.id, { role: l.role === "user" ? "user" : "agent", content: l.content, agent_name: l.role === "user" ? null : c.agentName, at: l.at });
      await tel.calls.update(c.schoolId, row.id, { end_reason: "text_chat", caller_name: "Website chat" });
      const fin = getFinalize();
      const fresh = await tel.calls.get(c.schoolId, row.id);
      if (fin) await fin(fresh, { status: "completed", endReason: "text_chat", endedAt: new Date(c.last) });
      return row.id;
    } catch (e) { log.warn("widget_chat_save_failed", { code: e.code || e.name }); return null; }
  }

  async function voice({ key }, { origin, ip }) {
    const { w, school, agent } = await live(key);
    if (!originAllowed(w, origin)) throw bad(403, "This website isn't allowed to use this chat.", { error: "origin" });
    if (!w.voice_enabled) throw bad(403, "Voice is turned off here.", { error: "off" });
    if (school.minutes_enabled && Number(school.minutes_balance) <= 0) throw bad(402, "Voice isn't available right now. Please use the chat instead.", { error: "no_minutes" });
    limit(ip, "voice", 4);
    const r = await webCalls.start(school.id, agent, null, { live: true, caller: "Website visitor" });
    return { call_id: r.call_id, client_secret: r.client_secret, calls_url: r.calls_url, model: r.model, voice: r.voice, greeting: r.greeting, silence_timeout_sec: r.silence_timeout_sec };
  }
  async function voiceTool(callId, b) {
    const { w } = await live(b.key);
    const r = await webCalls.tool(w.school_id, w.agent_id, callId, b);
    return { output: r.output, end: !!r.end };
  }
  async function voiceEnd(callId, b) {
    const { w } = await live(b.key).catch(async () => {   // still save a call that was running when the widget was switched off
      const x = await q(`SELECT ${COLS} FROM platform.website_widgets WHERE public_key = $1`, [String(b.key || "")]);
      if (!x.rows[0]) throw bad(404, "Not found.");
      return { w: x.rows[0] };
    });
    const r = await webCalls.end(w.school_id, w.agent_id, callId, { ...b, usage: [] });   // the browser's own usage numbers aren't trusted here
    return { ok: true, call_id: r.call_id };
  }

  // ---------- HTTP ----------
  let script = null;
  function widgetJs() {
    if (!script) script = fs.readFileSync(path.join(__dirname, "widget.client.js"), "utf8");
    return script;
  }
  async function readJson(req) {
    let size = 0; const chunks = [];
    for await (const ch of req) { size += ch.length; if (size > 300000) throw bad(413, "Too large."); chunks.push(ch); }
    try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch (_) { throw bad(400, "Bad request."); }
  }
  function cors(req, res) {
    const o = req.headers.origin;
    if (o) { res.setHeader("Access-Control-Allow-Origin", o); res.setHeader("Vary", "Origin"); }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  const json = (res, status, body) => { res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(body)); };
  const ipOf = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();

  // Returns true when the request is ours (it answers it in the background).
  function handle(req, res) {
    if (!String(req.url || "").startsWith("/w/")) return false;
    serve(req, res).catch(() => { try { json(res, 500, { error: "server_error" }); } catch (_) {} });
    return true;
  }
  async function serve(req, res) {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/w/widget.js" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" });
      res.end(widgetJs());
      return true;
    }
    if (!url.pathname.startsWith("/w/api/")) { json(res, 404, { error: "not_found" }); return true; }
    cors(req, res);
    if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return true; }
    const origin = originOf(req.headers.origin || "");
    const ctx = { origin, ip: ipOf(req) };
    try {
      const p = url.pathname.slice("/w/api/".length).split("/");
      if (p[0] === "config" && req.method === "GET") {
        const { w, school } = await live(url.searchParams.get("key"));
        if (!originAllowed(w, origin)) throw bad(403, "This website isn't allowed to use this chat.", { error: "origin" });
        return json(res, 200, { title: w.title, welcome: w.welcome || `Hi! Ask me anything about ${school.name}.`, color: w.color, position: w.position, chat: w.chat_enabled, voice: w.voice_enabled && !(school.minutes_enabled && Number(school.minutes_balance) <= 0), school_name: school.name }), true;
      }
      if (req.method !== "POST") throw bad(404, "Not found.");
      const b = await readJson(req);
      if (p[0] === "chat" && !p[1]) return json(res, 200, await chat(b, ctx)), true;
      if (p[0] === "chat" && p[1] === "end") return json(res, 200, await endChat(b)), true;
      if (p[0] === "voice" && !p[1]) return json(res, 200, await voice(b, ctx)), true;
      if (p[0] === "voice" && p[1] && p[2] === "tool") return json(res, 200, await voiceTool(p[1], b)), true;
      if (p[0] === "voice" && p[1] && p[2] === "end") return json(res, 200, await voiceEnd(p[1], b)), true;
      throw bad(404, "Not found.");
    } catch (e) {
      if (!e.status) log.warn("widget_error", { code: e.code || e.name, msg: String(e.message).slice(0, 120) });
      json(res, e.status || 500, { error: e.error || (e.status ? "bad_request" : "server_error"), problems: e.problems || ["Something went wrong. Please try again."] });
      return true;
    }
  }

  return { get, update, rotateKey, handle, chat, endChat, voice, live, sweep, _chats: chats, stop: () => clearInterval(sweeper) };
}

module.exports = { createWebsite, originOf };
