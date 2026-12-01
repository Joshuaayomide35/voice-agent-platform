"use strict";
// Short voice sample for the admin page: opens a realtime session with the
// chosen provider + voice, asks it to read one sentence, and returns a WAV.
// Samples are cached in memory, so each voice costs a few seconds only once.
const log = require("./log");

const RATE = 24000;
const cache = new Map();
const LINE = (name) => "Hi, I'm " + name + ", your onboarding trainer for Driving School Software. Let's set up your school together, one step at a time.";

function wav(pcm) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

function sessionUpdate(provider, voice) {
  const instructions = "You are a voice sample. When asked, read the given sentence out loud exactly as written, in a warm, friendly, natural tone. Say nothing else.";
  if (provider === "openai") {
    return { type: "session.update", session: { type: "realtime", instructions, output_modalities: ["audio"],
      audio: { output: { format: { type: "audio/pcm", rate: RATE }, voice } } } };
  }
  return { type: "session.update", session: { voice, instructions, turn_detection: null,
    audio: { output: { format: { type: "audio/pcm", rate: RATE } } } } };
}

// openUpstream(provider, settings) -> WebSocket (same as live chats).
async function preview({ provider, voice, name = "Nicky", openUpstream, settings, timeoutMs = 20000 }) {
  const key = provider + "|" + voice + "|" + name;
  if (cache.has(key)) return cache.get(key);
  const ws = await openUpstream(provider, settings);
  const chunks = [];
  const out = await new Promise((resolve, reject) => {
    let asked = false;
    const done = (err) => {
      clearTimeout(t);
      ws.removeAllListeners("message");
      ws.on("error", () => {});
      try { ws.close(); } catch (_) {}
      if (err) reject(err); else resolve(Buffer.concat(chunks));
    };
    const t = setTimeout(() => done(chunks.length ? null : new Error("timeout")), timeoutMs);
    const ask = () => {
      if (asked) return; asked = true;
      ws.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: "Read this out loud: " + LINE(name) }] } }));
      ws.send(JSON.stringify({ type: "response.create" }));
    };
    ws.on("error", (e) => done(e));
    ws.on("unexpected-response", (_q, r) => done(new Error("provider refused (" + r.statusCode + ")")));
    ws.on("open", () => { ws.send(JSON.stringify(sessionUpdate(provider, voice))); setTimeout(ask, 1500); });
    ws.on("message", (raw) => {
      let m; try { m = JSON.parse(raw.toString()); } catch (_) { return; }
      if (m.type === "session.updated") ask();
      else if (/^response\.(output_)?audio\.delta$/.test(m.type) && m.delta) chunks.push(Buffer.from(m.delta, "base64"));
      else if (m.type === "response.done") done();
      else if (m.type === "error") done(new Error((m.error && (m.error.message || m.error.code)) || "provider error"));
    });
  });
  if (!out.length) throw new Error("no audio");
  const file = wav(out);
  if (cache.size > 60) cache.delete(cache.keys().next().value);
  cache.set(key, file);
  log.info("voice_preview", { provider, voice, seconds: Math.round(out.length / (RATE * 2)) });
  return file;
}

module.exports = { preview, wav };
