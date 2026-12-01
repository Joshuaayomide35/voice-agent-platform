"use strict";
// Call-end processing: duration, AI summary + mood + outcome, cost, and the
// needs-attention flag. Safe to run twice (the second run does nothing).
const log = require("../../log");
const { parse: parseSummary, pick } = require("../../summarize");
const { extractionInstruction, cleanExtracted } = require("../agent-settings");

const OUTCOMES = ["booked", "info_given", "message_taken", "callback_requested", "transferred", "voicemail", "not_interested", "no_answer", "other"];

const SYSTEM =
  "You review phone calls handled by an AI receptionist for a driving school. Read the transcript and the list of actions, and reply with JSON only: " +
  '{"summary": "...", "mood": "happy|neutral|frustrated", "mood_reason": "...", "outcome": "' + OUTCOMES.join("|") + '", "needs_attention": true|false, "topics": ["..."]}. ' +
  "summary: 2 to 4 short sentences: who called (student, parent, new lead), what they wanted, what was done, what is still open. " +
  "outcome: booked = a lesson or test was booked; info_given = questions answered; message_taken = a message was left for the team; callback_requested = they want a call back; " +
  "transferred = handed to a person; not_interested = an outbound call the person declined. " +
  "needs_attention: true if a person from the school should follow up (callback, message, complaint, problem, frustrated caller, failed transfer). " +
  "Do not include card numbers, passwords or ID numbers.";

// Rough per-minute costs in US cents (override with env). Shown as an estimate.
function rates(env = process.env) {
  const n = (k, d) => (Number.isFinite(Number(env[k])) && env[k] !== "" && env[k] !== undefined ? Number(env[k]) : d);
  return {
    carrierIn: n("CALL_COST_CARRIER_IN", 0.85),
    carrierOut: n("CALL_COST_CARRIER_OUT", 1.4),
    grok: n("CALL_COST_GROK", 5),
    openai: n("CALL_COST_OPENAI", 6),
  };
}

// The carrier bills each started minute; the voice model by the second.
// openaiUsd: the exact OpenAI credit from token usage (replaces the per-minute AI estimate).
// web: browser calls have no carrier leg.
function costOf({ seconds, direction, provider, transferSeconds = 0, openaiUsd = null, web = false }, r = rates()) {
  if (!seconds && openaiUsd == null) return { cents: 0, detail: { carrier: 0, ai: 0, minutes: 0 } };
  const carrierMin = web ? 0 : Math.ceil(seconds / 60) + (transferSeconds ? Math.ceil(transferSeconds / 60) : 0);
  const carrier = carrierMin * (direction === "outbound" ? r.carrierOut : r.carrierIn);
  const aiSec = Math.max(0, seconds - transferSeconds);
  const exact = openaiUsd != null && Number.isFinite(Number(openaiUsd));
  const ai = exact ? Number(openaiUsd) * 100 : (aiSec / 60) * (provider === "openai" ? r.openai : r.grok);
  const round = (x) => Math.round(x * 10000) / 10000;
  return { cents: round(carrier + ai), detail: { carrier: round(carrier), ai: round(ai), minutes: Math.round((seconds / 60) * 100) / 100, provider: provider || null, estimate: !exact, ...(exact ? { openai_usd: Number(openaiUsd) } : {}) } };
}

function createCallSummarizer({ env, fetchImpl = globalThis.fetch, timeoutMs = 25000 }) {
  const t = pick({ model: env.summaryModel || "", provider: env.summaryProvider, xaiKey: env.xaiKey, xaiBase: env.xaiApiBase, openaiKey: env.openaiKey });
  if (!t || !fetchImpl) return null;
  return async function summarizeCall(messages, actions, fields) {
    const lines = messages.map((m) => (m.role === "user" ? "Caller: " : m.role === "agent" ? "Agent" + (m.agent_name ? " (" + m.agent_name + ")" : "") + ": " : "[") + String(m.content).slice(0, 1500) + (m.role === "system" ? "]" : ""));
    if (lines.length < 1) return null;
    let text = lines.join("\n");
    if (text.length > 24000) text = text.slice(-24000);
    if (actions && actions.length) text += "\n\nActions: " + actions.map((a) => a.kind + (a.name ? ":" + a.name : "") + (a.ok === false ? " (failed)" : "")).join(", ");
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetchImpl(t.url, {
        method: "POST", signal: ctrl.signal,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + t.key },
        body: JSON.stringify({ model: t.model, temperature: 0.2, max_tokens: fields && fields.length ? 700 : 400, ...(t.json ? { response_format: { type: "json_object" } } : {}), messages: [{ role: "system", content: SYSTEM + extractionInstruction(fields) }, { role: "user", content: text }] }),
      });
      if (!r.ok) { log.warn("call_summary_failed", { status: r.status }); return null; }
      const j = await r.json();
      const raw = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      const out = parseSummary(raw);
      if (!out) return null;
      let outcome = null;
      let extracted = null;
      try { const j2 = JSON.parse(String(raw).match(/\{[\s\S]*\}/)[0]); if (OUTCOMES.includes(j2.outcome)) outcome = j2.outcome; extracted = cleanExtracted(fields, j2.extracted); } catch (_) {}
      return { ...out, outcome, extracted };
    } catch (e) { log.warn("call_summary_error", { code: e.name }); return null; }
    finally { clearTimeout(timer); }
  };
}

// What the actions alone say about the call (used when there is no AI summary, and to fill gaps).
function outcomeFromActions(actions, call) {
  const ok = (k) => actions.some((a) => a.kind === k && a.ok !== false);
  if (call.status === "voicemail") return "voicemail";
  if (["no_answer", "busy", "failed", "canceled"].includes(call.status) && !call.answered_at) return "no_answer";
  if (ok("transfer_human")) return "transferred";
  if (actions.some((a) => a.kind === "message")) return call.callback_requested ? "callback_requested" : "message_taken";
  return null;
}

async function finalizeCall({ tel, schoolId, callId, status, endReason, endedAt = new Date(), summarizeCall, rateTable, fields }) {
  const call = await tel.calls.get(schoolId, callId);
  if (!call) return null;
  if (call.ended_at && call.summary != null) return call;   // already done
  const messages = await tel.calls.messages(schoolId, callId);
  const actions = await tel.calls.actions(schoolId, callId);
  const finalStatus = status || (call.status === "in_progress" || call.status === "transferring" ? "completed" : call.status);
  const seconds = call.answered_at ? Math.max(0, Math.round((new Date(endedAt) - new Date(call.answered_at)) / 1000)) : 0;
  const transferSeconds = actions.filter((a) => a.kind === "transfer_human" && a.ok !== false).reduce((s, a) => s + (Number(a.output && a.output.seconds) || 0), 0);
  const cost = costOf({ seconds, direction: call.direction, provider: call.provider, transferSeconds, openaiUsd: call.openai_cost_usd, web: call.channel === "web" }, rateTable || rates());

  let ai = null;
  if (summarizeCall && messages.length) {
    try { ai = await summarizeCall(messages, actions, fields && fields.length ? fields : undefined); } catch (_) { ai = null; }
  }
  const failedTransfer = actions.some((a) => a.kind === "transfer_human" && a.ok === false);
  const outcome = (ai && ai.outcome) || outcomeFromActions(actions, { ...call, status: finalStatus }) || (messages.length ? "other" : null);
  const callback = call.callback_requested || outcome === "callback_requested";
  const needsAttention = call.needs_attention || callback || failedTransfer || outcome === "message_taken" || !!(ai && ai.needsAttention) || (ai && ai.mood === "frustrated");

  return tel.calls.update(schoolId, callId, {
    status: finalStatus,
    end_reason: call.end_reason || endReason || null,
    ended_at: new Date(endedAt).toISOString(),
    duration_sec: seconds,
    cost_cents: cost.cents,
    cost_detail: cost.detail,
    summary: ai ? ai.summary : (messages.length ? "" : null) || "",
    mood: ai ? ai.mood : null,
    mood_reason: ai ? ai.moodReason || null : null,
    outcome,
    callback_requested: callback,
    needs_attention: !!needsAttention,
    ...(ai && ai.extracted ? { extracted: ai.extracted } : {}),
  });
}

module.exports = { finalizeCall, createCallSummarizer, costOf, rates, outcomeFromActions, OUTCOMES };
