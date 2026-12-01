"use strict";
// Grok + OpenAI voice providers: choosing, sharing, falling back, and the
// OpenAI session format. Fake servers only, no real keys.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nicky-prov-"));
const settingsFile = path.join(tmp, "settings.json");
const base = { agentName: "Nicky", voice: "carina", fallbackVoice: "eve", greeting: "", silenceSeconds: 0, maxSessionsPerUser: 5, allowedOrigins: [] };
let gen = 0;
function setSettings(extra) {
  fs.writeFileSync(settingsFile, JSON.stringify({ ...base, ...extra, _gen: ++gen }));
  const t = new Date(Date.now() + gen * 1000); fs.utimesSync(settingsFile, t, t);
}
setSettings({});
process.env.SETTINGS_FILE = settingsFile;
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.LOG_LEVEL = "error";

const { WebSocketServer, WebSocket } = require("ws");
const { createService } = require("../src/server");
const { sign } = require("../scripts/dev-keys");
const voices = require("../src/voices");

const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const priv = keys.privateKey.export({ type: "pkcs8", format: "pem" });
const pub = keys.publicKey.export({ type: "spki", format: "pem" });
const now = () => Math.floor(Date.now() / 1000);
let n = 0;
const token = () => sign({ iss: "crm", aud: "chat-agent", sub: "u" + ++n, username: "x", schoolId: "s1", iat: now(), exp: now() + 300 }, priv);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Two fake providers. Each records the messages it gets.
function fake(name) {
  const srv = new WebSocketServer({ port: 0, verifyClient: (info, cb) => (srv.refuse ? cb(false, 429, "Too Many Requests") : cb(true)) });
  srv.log = [];
  srv.on("connection", (ws) => ws.on("message", (raw) => {
    const m = JSON.parse(raw.toString());
    srv.log.push(m);
    if (m.type === "response.create") {
      ws.send(JSON.stringify({ type: "response.created", response: { id: "r1" } }));
      ws.send(JSON.stringify({ type: "response.output_audio_transcript.delta", response_id: "r1", delta: "Hi from " + name }));
      ws.send(JSON.stringify({ type: "response.done", response: { id: "r1" } }));
    }
  }));
  srv.url = "ws://127.0.0.1:" + srv.address().port;
  return srv;
}
const grok = fake("grok"), openai = fake("openai");

let svc, addr;
test.before(async () => {
  voices._setCacheForTests(["eve", "carina"]);
  svc = createService({
    publicKeyPem: pub,
    env: { jwtIssuer: "crm", xaiKey: "k1", openaiKey: "k2" },
    history: null, summarize: null,
    openUpstream: async (provider, settings) => {
      assert.ok(settings && settings.voiceProvider, "settings passed to openUpstream");
      return new WebSocket((provider === "openai" ? openai : grok).url);
    },
  });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  addr = "ws://127.0.0.1:" + svc.server.address().port + "/ws";
});
test.after(async () => { await svc.close(); grok.close(); openai.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

async function chat() {
  const ws = new WebSocket(addr);
  const msgs = [];
  ws.on("message", (d) => msgs.push(JSON.parse(d.toString())));
  await new Promise((r, j) => { ws.on("open", r); ws.on("error", j); });
  ws.send(JSON.stringify({ type: "auth", token: token(), greet: false }));
  for (let i = 0; i < 200 && !msgs.find((m) => m.type === "ready" || m.type === "session.ended"); i++) await sleep(15);
  return { ws, msgs, ready: msgs.find((m) => m.type === "ready") };
}
const sessionUpdate = (srv) => srv.log.filter((m) => m.type === "session.update")[0];

test("default: chats go to Grok, with the Grok session format", async () => {
  setSettings({});
  const g0 = grok.log.length, o0 = openai.log.length;
  const c = await chat();
  assert.ok(c.ready);
  await sleep(50);
  assert.ok(grok.log.length > g0 && openai.log.length === o0);
  const su = grok.log.slice(g0).find((m) => m.type === "session.update");
  assert.equal(su.session.voice, "carina");
  assert.equal(su.session.type, undefined);
  c.ws.close(); await sleep(80);
});

test("OpenAI: GA session format (type realtime, voice under audio.output, tools)", async () => {
  setSettings({ voiceProvider: "openai", openaiVoice: "cedar" });
  const o0 = openai.log.length;
  const c = await chat();
  assert.ok(c.ready);
  assert.equal(c.ready.agent.voice, "cedar");
  await sleep(50);
  const su = openai.log.slice(o0).find((m) => m.type === "session.update");
  assert.equal(su.session.type, "realtime");
  assert.equal(su.session.voice, undefined);
  assert.equal(su.session.audio.output.voice, "cedar");
  assert.equal(su.session.audio.input.format.rate, 24000);
  assert.equal(su.session.audio.input.transcription.model, "gpt-4o-mini-transcribe");
  assert.ok(su.session.tools.length >= 3 && su.session.tools.every((t) => !("runs" in t)));
  // later instruction updates also carry session.type
  c.ws.send(JSON.stringify({ type: "page.context", page: { id: "billing", title: "Billing", brief: "x" } }));
  await sleep(80);
  const later = openai.log.slice(o0).filter((m) => m.type === "session.update");
  assert.ok(later.length >= 2 && later.every((m) => m.session.type === "realtime"));
  // answers relay to the chat as usual
  c.ws.send(JSON.stringify({ type: "user.text", text: "hello" }));
  for (let i = 0; i < 100 && !c.msgs.find((m) => /Hi from openai/.test(m.delta || "")); i++) await sleep(15);
  assert.ok(c.msgs.find((m) => /Hi from openai/.test(m.delta || "")));
  c.ws.close(); await sleep(80);
});

test("Grok refuses (limit reached): the chat starts on OpenAI instead", async () => {
  setSettings({ voiceProvider: "grok" });
  grok.refuse = true;
  const o0 = openai.log.length;
  const c = await chat();
  grok.refuse = false;
  assert.ok(c.ready, "chat started: " + JSON.stringify(c.msgs.map((m) => m.type)));
  await sleep(50);
  assert.ok(openai.log.length > o0);
  c.ws.close(); await sleep(80);
});

test("both: new chats are shared between Grok and OpenAI", async () => {
  setSettings({ voiceProvider: "both" });
  const g0 = grok.log.length, o0 = openai.log.length;
  const a = await chat(), b = await chat();
  await sleep(50);
  assert.ok(a.ready && b.ready);
  const r = await (await fetch(addr.replace("ws://", "http://").replace("/ws", "/health"))).json();
  assert.deepEqual(r.voice, { grok: 1, openai: 1 });
  assert.ok(grok.log.length > g0 && openai.log.length > o0);
  a.ws.close(); b.ws.close(); await sleep(120);
  const r2 = await (await fetch(addr.replace("ws://", "http://").replace("/ws", "/health"))).json();
  assert.deepEqual(r2.voice, { grok: 0, openai: 0 });
});

test("Grok at its limit (grokMaxSessions): extra chats go to OpenAI", async () => {
  setSettings({ voiceProvider: "grok", grokMaxSessions: 1 });
  const a = await chat(), b = await chat();
  await sleep(50);
  const r = await (await fetch(addr.replace("ws://", "http://").replace("/ws", "/health"))).json();
  assert.deepEqual(r.voice, { grok: 1, openai: 1 });
  a.ws.close(); b.ws.close(); await sleep(120);
});

test("both providers down: the chat ends cleanly", async () => {
  setSettings({ voiceProvider: "both" });
  grok.refuse = true; openai.refuse = true;
  const c = await chat();
  grok.refuse = false; openai.refuse = false;
  assert.ok(!c.ready);
  assert.ok(c.msgs.find((m) => m.type === "session.ended" && m.reason === "upstream_unavailable"), JSON.stringify(c.msgs));
});
