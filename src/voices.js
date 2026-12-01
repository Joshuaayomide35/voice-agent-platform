"use strict";
// Voice list from xAI (GET /v1/tts/voices), cached for an hour.
// Used to (a) show the choices in settings and (b) fall back safely if the
// configured voice does not exist, instead of failing the whole session.
const log = require("./log");

const TTL_MS = 60 * 60 * 1000;
let cached = { at: 0, ids: null, raw: null };

function extractIds(body) {
  const arr = Array.isArray(body) ? body : body && (body.voices || body.data || body.items);
  if (!Array.isArray(arr)) return null;
  const ids = arr
    .map((v) => (typeof v === "string" ? v : v && (v.voice_id || v.id || v.name)))
    .filter((v) => typeof v === "string" && v)
    .map((v) => v.toLowerCase());
  return ids.length ? [...new Set(ids)] : null;
}

async function list({ apiBase, apiKey, fetchImpl = globalThis.fetch, force = false }) {
  if (!force && cached.ids && Date.now() - cached.at < TTL_MS) return cached;
  if (!apiKey || !fetchImpl) return cached;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetchImpl(apiBase + "/v1/tts/voices", { headers: { Authorization: "Bearer " + apiKey }, signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) { log.warn("voices_fetch_failed", { status: r.status }); return cached; }
    const raw = await r.json();
    const ids = extractIds(raw);
    if (ids) cached = { at: Date.now(), ids, raw };
    else log.warn("voices_unrecognised_format");
  } catch (e) {
    log.warn("voices_fetch_error", { code: e.name });
  }
  return cached;
}

// Returns the voice to use. If we know the list and the wanted voice is not in
// it, use the fallback. If the list is unknown, trust the configured value.
function resolve(wanted, fallback, ids) {
  if (!ids || !ids.length) return wanted;
  if (ids.includes(wanted)) return wanted;
  log.warn("voice_not_available_using_fallback", { wanted, fallback });
  return ids.includes(fallback) ? fallback : ids[0];
}

function _setCacheForTests(ids) { cached = { at: ids ? Date.now() : 0, ids, raw: null }; }

module.exports = { list, resolve, extractIds, _setCacheForTests };
