"use strict";
// Live check of the OpenAI Realtime voice (uses OPENAI_API_KEY from .env).
//   node scripts/check-openai.js
// Opens a session in the same format Nicky uses, asks one question and reports
// whether text and audio came back. Nothing is saved.
const WebSocket = require("ws");
const env = require("../src/config").env;
const s = require("../src/config").globalSettings();
if (!env.openaiKey) { console.log("OPENAI_API_KEY is not set in .env"); process.exit(1); }
const url = env.openaiRealtimeUrl + "?model=" + encodeURIComponent(s.openaiModel);
const ws = new WebSocket(url, { headers: { Authorization: "Bearer " + env.openaiKey } });
let text = "", audioBytes = 0, t0 = Date.now(), firstAudio = 0;
const stop = (code, msg) => { console.log(msg); try { ws.close(); } catch (_) {} process.exit(code); };
const timer = setTimeout(() => stop(1, "FAIL: no answer within 20 seconds."), 20000);
ws.on("unexpected-response", (_, res) => stop(1, "FAIL: OpenAI refused the connection (HTTP " + res.statusCode + "). Check the key, billing, and the model name: " + s.openaiModel));
ws.on("error", (e) => stop(1, "FAIL: " + e.message));
ws.on("open", () => {
  ws.send(JSON.stringify({ type: "session.update", session: { type: "realtime", instructions: "You are a short, friendly test assistant.", output_modalities: ["audio"],
    audio: { input: { format: { type: "audio/pcm", rate: 24000 }, transcription: { model: "gpt-4o-mini-transcribe" }, turn_detection: { type: "server_vad" } },
             output: { format: { type: "audio/pcm", rate: 24000 }, voice: s.openaiVoice } } } }));
  ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: "Say: the OpenAI voice test works." }] } }));
  ws.send(JSON.stringify({ type: "response.create" }));
});
ws.on("message", (raw) => {
  const m = JSON.parse(raw.toString());
  if (m.type === "error") stop(1, "FAIL: OpenAI error: " + JSON.stringify(m.error).slice(0, 300));
  if (/output_audio\.delta|response\.audio\.delta/.test(m.type)) { if (!firstAudio) firstAudio = Date.now() - t0; audioBytes += Buffer.from(m.delta || "", "base64").length; }
  if (/audio_transcript\.delta/.test(m.type)) text += m.delta || "";
  if (m.type === "response.done") {
    clearTimeout(timer);
    const sec = audioBytes / 48000;
    stop(audioBytes ? 0 : 1, (audioBytes ? "OK" : "FAIL") + ": model " + s.openaiModel + ", voice " + s.openaiVoice + ". She said: \"" + text.trim() + "\" (" + sec.toFixed(1) + " s of audio, first sound after " + firstAudio + " ms).");
  }
});
