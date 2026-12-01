"use strict";
// After a chat ends, a small text model writes a short summary of it and rates
// the admin's mood. Nicky gets the summaries at the start of the admin's next
// chats; the admin page shows them and flags frustrated admins for the team.
// Default model: OpenAI gpt-4o-mini when OPENAI_API_KEY is set, otherwise xAI
// grok-3-mini. SUMMARY_MODEL / SUMMARY_PROVIDER override; SUMMARY_MODEL=off
// turns it off. If it fails, history still works (only the last messages).
const log = require("./log");

const SYSTEM =
  "You write memory notes for an onboarding and help assistant inside driving school management software. " +
  "Read the conversation between an admin and the assistant and reply with JSON only, in this shape: " +
  '{"summary": "...", "mood": "happy|neutral|frustrated", "mood_reason": "...", "needs_attention": true|false, "topics": ["..."]}. ' +
  "summary: 2 to 4 short sentences in English: what the admin wanted, which training steps or topics were covered, what was solved, what is still open, and any preference they stated. " +
  "mood: how the admin felt overall. frustrated = annoyed, confused for a long time, complaining, or asking for a person. " +
  "mood_reason: one short sentence why. needs_attention: true if a person from the team should follow up (frustrated, stuck, a bug, billing, or asked for a human). " +
  "topics: up to 5 short labels, e.g. \"Staff\", \"Locations\", \"Training #1\". " +
  "Do not include names, emails, phone numbers, IDs, addresses, passwords or payment details.";

const MOODS = ["happy", "neutral", "frustrated"];

function parse(text) {
  if (typeof text !== "string" || !text.trim()) return null;
  let j = null;
  try { j = JSON.parse(text); } catch (_) {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) { try { j = JSON.parse(m[0]); } catch (_) {} }
  }
  if (!j || typeof j !== "object") return { summary: text.trim().slice(0, 2000) };
  const mood = MOODS.includes(String(j.mood || "").toLowerCase()) ? String(j.mood).toLowerCase() : null;
  return {
    summary: String(j.summary || "").trim().slice(0, 2000),
    mood,
    moodReason: String(j.mood_reason || "").trim().slice(0, 300),
    needsAttention: j.needs_attention === true || mood === "frustrated",
    topics: (Array.isArray(j.topics) ? j.topics : []).map((t) => String(t).trim().slice(0, 60)).filter(Boolean).slice(0, 5),
  };
}

// Picks the model and endpoint from what is configured.
function pick({ model, provider, xaiKey, xaiBase, openaiKey }) {
  if (String(model).toLowerCase() === "off") return null;
  const prov = provider || (model ? (/^(gpt|o\d)/i.test(model) ? "openai" : "xai") : openaiKey ? "openai" : "xai");
  if (prov === "openai") return openaiKey ? { url: "https://api.openai.com/v1/chat/completions", key: openaiKey, model: model || "gpt-4o-mini", json: true } : null;
  return xaiKey ? { url: xaiBase + "/v1/chat/completions", key: xaiKey, model: model || "grok-3-mini", json: false } : null;
}

function createSummarizer({ apiBase, apiKey, model, provider, openaiKey, fetchImpl = globalThis.fetch, timeoutMs = 25000 }) {
  const t = pick({ model: model || "", provider, xaiKey: apiKey, xaiBase: apiBase, openaiKey });
  if (!t || !fetchImpl) return null;
  log.info("summaries_on", { model: t.model });
  return async function summarize(messages) {
    const lines = messages
      .filter((m) => m && m.content)
      .map((m) => (m.role === "user" ? "Admin: " : "Assistant: ") + String(m.content).slice(0, 1500));
    if (lines.length < 2) return null;
    let transcript = lines.join("\n");
    if (transcript.length > 24000) transcript = transcript.slice(-24000);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetchImpl(t.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + t.key },
        body: JSON.stringify({
          model: t.model,
          temperature: 0.2,
          max_tokens: 400,
          ...(t.json ? { response_format: { type: "json_object" } } : {}),
          messages: [{ role: "system", content: SYSTEM }, { role: "user", content: transcript }],
        }),
        signal: ctrl.signal,
      });
      if (!r.ok) { log.warn("summary_failed", { status: r.status }); return null; }
      const j = await r.json();
      const text = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      const out = parse(text);
      return out && out.summary ? out : null;
    } catch (e) {
      log.warn("summary_error", { code: e.name });
      return null;
    } finally {
      clearTimeout(timer);
    }
  };
}

module.exports = { createSummarizer, parse, pick };
