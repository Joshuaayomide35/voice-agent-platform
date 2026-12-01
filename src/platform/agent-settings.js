"use strict";
// Agent "Global settings" (Agent Editor > Global settings). Stored as one
// versioned jsonb column, agents.settings, so rollback and audit cover it.
//
//   transition_mode  flex | rigid               (conversational flow agents)
//   speech           responsiveness, interruption (0..1), background (saved only)
//   transcription    keywords (boosted terms for speech recognition)
//   call             silence_timeout_sec, voicemail_detection
//   security         pii_redaction, opt_out
//   extraction       [{ name, type, description, options }]   (after every call)
//   memory           { enabled, days }        (repeat callers, by phone number)
//   webhook          { url, events }          (agent-level, signed, best effort)
//
// Voice speed, language, max call length, working hours and the fallback
// provider stay in their own columns.
const crypto = require("crypto");
const log = require("../log");

const BACKGROUNDS = ["none", "office", "cafe", "call_center"];
const FIELD_TYPES = ["text", "number", "boolean", "enum"];
const AGENT_EVENTS = ["call.started", "call.ended", "booking.created", "message.taken", "needs_attention"];
const DEFAULTS = {
  transition_mode: "flex",
  speech: { responsiveness: 0.5, interruption: 0.5, background: "none" },
  transcription: { keywords: [] },
  call: { silence_timeout_sec: 30, voicemail_detection: true },
  security: { pii_redaction: false, opt_out: true },
  extraction: [],
  memory: { enabled: false, days: 30 },
  webhook: { url: "", events: ["call.ended"] },
};
const bad = (msg) => Object.assign(new Error("bad_request"), { status: 400, problems: [msg] });
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const str = (v, n) => String(v == null ? "" : v).slice(0, n);

function cleanSettings(s) {
  const o = s && typeof s === "object" && !Array.isArray(s) ? s : {};
  const sp = o.speech || {}, tr = o.transcription || {}, ca = o.call || {}, se = o.security || {}, me = o.memory || {}, wh = o.webhook || {};
  const keywords = [...new Set((Array.isArray(tr.keywords) ? tr.keywords : String(tr.keywords || "").split(/[,\n]/)).map((k) => str(k, 60).trim()).filter(Boolean))].slice(0, 50);
  const fields = (Array.isArray(o.extraction) ? o.extraction : []).slice(0, 25).map((f) => ({
    name: str(f && f.name, 40).trim().replace(/[^A-Za-z0-9_]/g, "_").replace(/^_+|_+$/g, "").toLowerCase(),
    type: FIELD_TYPES.includes(f && f.type) ? f.type : "text",
    description: str(f && f.description, 200),
    options: (f && f.type === "enum" && Array.isArray(f.options) ? f.options : []).map((x) => str(x, 40).trim()).filter(Boolean).slice(0, 12),
  })).filter((f) => f.name);
  const names = new Set();
  for (const f of fields) { if (names.has(f.name)) throw bad(`Two extraction fields are called "${f.name}".`); names.add(f.name); }
  let url = str(wh.url, 500).trim();
  if (url) {
    let u; try { u = new URL(url); } catch (_) { throw bad("The agent webhook URL isn't valid."); }
    if (u.protocol !== "https:" && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) throw bad("The agent webhook URL must start with https://.");
    url = u.toString();
  }
  return {
    transition_mode: o.transition_mode === "rigid" ? "rigid" : "flex",
    speech: { responsiveness: num(sp.responsiveness, 0, 1, 0.5), interruption: num(sp.interruption, 0, 1, 0.5), background: BACKGROUNDS.includes(sp.background) ? sp.background : "none" },
    transcription: { keywords },
    call: { silence_timeout_sec: Math.round(num(ca.silence_timeout_sec, 5, 300, 30)), voicemail_detection: ca.voicemail_detection !== false },
    security: { pii_redaction: !!se.pii_redaction, opt_out: se.opt_out !== false },
    extraction: fields,
    memory: { enabled: !!me.enabled, days: Math.round(num(me.days, 1, 365, 30)) },
    webhook: { url, events: [...new Set((Array.isArray(wh.events) ? wh.events : []).filter((e) => AGENT_EVENTS.includes(e)))] },
  };
}
const settingsOf = (agent) => cleanSettings(agent && agent.settings);

// Turn detection for OpenAI Realtime from the two sliders.
//  responsiveness 1 = answers quickly (short pause), 0 = waits longer.
//  interruption   1 = the caller interrupts easily (low threshold).
function vadFor(agent) {
  const s = settingsOf(agent).speech;
  return {
    type: "server_vad",
    threshold: Math.round((0.75 - s.interruption * 0.45) * 100) / 100,          // 0.75 .. 0.30
    silence_duration_ms: Math.round(1000 - s.responsiveness * 750),               // 1000 .. 250 ms
    prefix_padding_ms: 300,
  };
}
// Boosted terms go to the transcription model as a hint.
function transcriptionFor(agent, model = "gpt-4o-mini-transcribe") {
  const s = settingsOf(agent);
  const o = { model };
  const lang = String(agent.language || "auto");
  if (lang !== "auto") o.language = lang.slice(0, 2);
  if (s.transcription.keywords.length) o.prompt = "Words that may come up: " + s.transcription.keywords.join(", ") + ".";
  return o;
}
// Extra lines for the session prompt.
function settingsBlock(agent) {
  const s = settingsOf(agent);
  const L = [];
  if (s.security.opt_out) L.push("If the caller asks not to be contacted again, confirm politely that they won't be contacted, then call end_call with reason \"opt_out\".");
  if (s.security.pii_redaction) L.push("Never repeat card numbers, bank details, passwords or full ID numbers back to the caller.");
  return L.length ? "\n\n## Call rules\n" + L.join("\n") : "";
}
// Masks card numbers, IBAN-like and SSN-like strings and e-mail local parts.
function redact(text) {
  return String(text || "")
    .replace(/\b\d(?:[ -]?\d){12,18}\b/g, "[card number]")
    .replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}\b/g, "[account number]")
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[id number]")
    .replace(/\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, "[email]@$1");
}
// Fields for the post-call summary model.
function extractionInstruction(fields) {
  if (!fields || !fields.length) return "";
  return ' Also add "extracted": {' + fields.map((f) => `"${f.name}": ${f.type === "number" ? "number|null" : f.type === "boolean" ? "true|false|null" : f.type === "enum" ? `"${f.options.join("|")}"|null` : "\"...\"|null"}`).join(", ") +
    "}. Fill each from the call only (null when it wasn't said): " + fields.map((f) => `${f.name}${f.description ? " = " + f.description : ""}`).join("; ") + ".";
}
function cleanExtracted(fields, raw) {
  if (!fields || !fields.length || !raw || typeof raw !== "object") return null;
  const out = {};
  for (const f of fields) {
    let v = raw[f.name];
    if (v === undefined || v === null || v === "") { out[f.name] = null; continue; }
    if (f.type === "number") v = Number.isFinite(Number(v)) ? Number(v) : null;
    else if (f.type === "boolean") v = v === true || /^(true|yes)$/i.test(String(v)) ? true : v === false || /^(false|no)$/i.test(String(v)) ? false : null;
    else if (f.type === "enum") v = f.options.includes(String(v)) ? String(v) : null;
    else v = str(v, 300);
    out[f.name] = v;
  }
  return out;
}

// Agent-level webhook: signed like the CRM & API webhooks, with a secret
// derived from the server secret and the agent id (shown in the editor).
function agentWebhookSecret(agentId) {
  const base = process.env.TELEPHONY_SECRET || process.env.PLATFORM_ENCRYPTION_KEY || "dev-only-secret";
  return "whsec_" + crypto.createHmac("sha256", base).update("agent-webhook:" + agentId).digest("hex").slice(0, 40);
}
async function deliverAgentWebhook({ fetchImpl = globalThis.fetch, agent, schoolId, event, data, now = () => new Date() }) {
  const s = settingsOf(agent).webhook;
  if (!s.url || !s.events.includes(event)) return null;
  const body = JSON.stringify({ id: crypto.randomUUID(), event, created_at: now().toISOString(), school_id: schoolId, agent_id: agent.id, data });
  const ts = String(Math.floor(now().getTime() / 1000));
  const sig = "v1=" + crypto.createHmac("sha256", agentWebhookSecret(agent.id)).update(ts + "." + body).digest("hex");
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetchImpl(s.url, { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", "X-Platform-Event": event, "X-Platform-Timestamp": ts, "X-Platform-Signature": sig, "X-Platform-Agent": agent.id }, body });
    return r.status;
  } catch (e) { log.warn("agent_webhook_failed", { event, code: e.name }); return 0; }
  finally { clearTimeout(t); }
}

module.exports = { DEFAULTS, AGENT_EVENTS, BACKGROUNDS, cleanSettings, settingsOf, vadFor, transcriptionFor, settingsBlock, redact, extractionInstruction, cleanExtracted, agentWebhookSecret, deliverAgentWebhook };
