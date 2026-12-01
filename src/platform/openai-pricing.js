"use strict";
// OpenAI Realtime pricing, token usage -> USD, and the per-agent estimates
// shown in the Agent Editor (Agent details: cost per minute, latency, tokens).
//
// Rates are US dollars per 1M tokens. Update this table when OpenAI changes
// its prices; every cost shown in the app comes from here.
//   gpt-realtime(-2.1):      audio in 32, cached audio in 0.40, audio out 64, text in 4, text out 24
//   gpt-realtime(-2.1)-mini: audio in 10, cached audio in 0.30, audio out 20, text in 0.60, text out 2.40
// Cached text input is not listed separately; it uses the cached audio rate.
const PRICES = {
  full: { audio_in: 32, cached_audio_in: 0.4, audio_out: 64, text_in: 4, cached_text_in: 0.4, text_out: 24 },
  mini: { audio_in: 10, cached_audio_in: 0.3, audio_out: 20, text_in: 0.6, cached_text_in: 0.3, text_out: 2.4 },
};
const tierOf = (model) => (/mini/i.test(String(model || "")) ? "mini" : "full");
const pricesFor = (model) => PRICES[tierOf(model)];
const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : 0);

const EMPTY = () => ({ responses: 0, input_tokens: 0, output_tokens: 0, cached_tokens: 0, audio_in: 0, cached_audio_in: 0, text_in: 0, cached_text_in: 0, audio_out: 0, text_out: 0 });

// Adds one Realtime "response.done" usage object to the running totals.
function addUsage(acc, u) {
  if (!u || typeof u !== "object") return acc;
  const a = acc || EMPTY();
  const inD = u.input_token_details || {};
  const cD = inD.cached_tokens_details || {};
  const outD = u.output_token_details || {};
  const audioIn = n(inD.audio_tokens), textIn = n(inD.text_tokens);
  const cachedAudio = Math.min(audioIn, n(cD.audio_tokens));
  const cachedTotal = n(inD.cached_tokens);
  const cachedText = Math.min(textIn, cD.text_tokens !== undefined ? n(cD.text_tokens) : Math.max(0, cachedTotal - cachedAudio));
  a.responses += 1;
  a.input_tokens += n(u.input_tokens) || audioIn + textIn;
  a.output_tokens += n(u.output_tokens) || n(outD.audio_tokens) + n(outD.text_tokens);
  a.cached_tokens += cachedTotal || cachedAudio + cachedText;
  a.audio_in += audioIn - cachedAudio;
  a.cached_audio_in += cachedAudio;
  a.text_in += textIn - cachedText;
  a.cached_text_in += cachedText;
  a.audio_out += n(outD.audio_tokens);
  a.text_out += n(outD.text_tokens);
  return a;
}

// Exact cost of the tokens used, in USD (6 decimals).
function costFromUsage(acc, model) {
  if (!acc) return null;
  const p = pricesFor(model);
  const usd = (acc.audio_in * p.audio_in + acc.cached_audio_in * p.cached_audio_in + acc.text_in * p.text_in + acc.cached_text_in * p.cached_text_in + acc.audio_out * p.audio_out + acc.text_out * p.text_out) / 1e6;
  return Math.round(usd * 1e6) / 1e6;
}

// When no usage was reported: duration x an average per-minute rate for the model.
function costFromDuration(seconds, model) {
  const perMin = tierOf(model) === "mini" ? 0.027 : 0.085;   // the middle of estimatePerMinute() for a ~1.5k-token prompt
  return Math.round((Math.max(0, seconds) / 60) * perMin * 1e6) / 1e6;
}

const tokensOf = (text) => Math.ceil(String(text || "").length / 4);

// Agent details: a per-minute range from the prompt size and a typical call
// (3-6 responses a minute, the caller talking 30-45 s, the agent 25-45 s).
function estimatePerMinute({ model, promptTokens, carrierCentsPerMin = 0 }) {
  const p = pricesFor(model);
  const P = Math.max(200, promptTokens);
  const one = (R, audioIn, audioOut, history) => {
    const text = R * (P * 0.1 * p.text_in + P * 0.9 * p.cached_text_in);       // prompt re-read each response, mostly cached
    const hist = R * history * (0.2 * p.audio_in + 0.8 * p.cached_audio_in);  // earlier audio in the context
    const ai = (audioIn * p.audio_in + audioOut * p.audio_out + R * 40 * p.text_out + text + hist) / 1e6;
    return { ai: round4(ai), carrier: round4(carrierCentsPerMin / 100), total: round4(ai + carrierCentsPerMin / 100) };
  };
  return { low: one(3, 300, 500, 300), high: one(6, 450, 900, 900), tier: tierOf(model), rates: p };
}
const round4 = (x) => Math.round(x * 10000) / 10000;

// Latency range (ms): model + phone leg + knowledge lookups.
function estimateLatency({ model, phone, knowledge }) {
  const base = tierOf(model) === "mini" ? [420, 900] : [600, 1200];
  const ph = phone ? [150, 300] : [60, 120];
  const kb = knowledge ? [0, 450] : [0, 0];
  return { low: base[0] + ph[0] + kb[0], high: base[1] + ph[1] + kb[1] };
}

module.exports = { PRICES, tierOf, pricesFor, EMPTY, addUsage, costFromUsage, costFromDuration, tokensOf, estimatePerMinute, estimateLatency };
