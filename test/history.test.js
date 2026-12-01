"use strict";
// Chat history tests against a REAL PostgreSQL (run deploy/db-setup.sql first).
//   TEST_DATABASE_URL=postgres://nicky_app:PASS@127.0.0.1:5432/nicky_agent npm run test:history
// Skipped when TEST_DATABASE_URL is not set.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
if (!DB) { test("history tests (skipped: TEST_DATABASE_URL not set)", { skip: true }, () => {}); return; }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nicky-hist-"));
const settingsFile = path.join(tmp, "settings.json");
fs.writeFileSync(settingsFile, JSON.stringify({
  agentName: "Nicky", voice: "eve", greeting: "Say hello.", silenceSeconds: 0,
  tokenRefreshGraceSeconds: 0, historyTurns: 10, historySummaries: 3, retentionDays: 7,
  schools: { "no-history-school": { saveHistory: false } },
}));
process.env.SETTINGS_FILE = settingsFile;
process.env.ENV_FILE = path.join(tmp, "none.env");

const { Pool } = require("pg");
const { WebSocketServer, WebSocket } = require("ws");
const { createService } = require("../src/server");
const { createHistory } = require("../src/history");
const { sign } = require("../scripts/dev-keys");
const voices = require("../src/voices");

const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const privPem = keys.privateKey.export({ type: "pkcs8", format: "pem" });
const pubPem = keys.publicKey.export({ type: "spki", format: "pem" });
const now = () => Math.floor(Date.now() / 1000);
const token = (over = {}) => sign({ iss: "dss", aud: "chat-agent", sub: "u-1", username: "maria", schoolId: "s-1", iat: now(), exp: now() + 300, ...over }, privPem);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const raw = new Pool({ connectionString: DB });
const store = createHistory({ connectionString: DB });
async function wipe() { await raw.query("DELETE FROM nicky.messages"); await raw.query("DELETE FROM nicky.conversations"); }
const count = async (sql, p) => Number((await raw.query(sql, p)).rows[0].n);

// ---- fake xAI ----
const upLog = [];
const mock = new WebSocketServer({ port: 0 });
mock.on("connection", (ws) => {
  ws.on("message", (b) => {
    const m = JSON.parse(b.toString());
    upLog.push(m);
    const send = (o) => ws.send(JSON.stringify(o));
    if (m.type === "input_audio_buffer.commit") {
      send({ type: "input_audio_buffer.speech_started" });
      send({ type: "conversation.item.input_audio_transcription.updated", item_id: "i1", transcript: "how do I sched" });
      send({ type: "conversation.item.input_audio_transcription.completed", item_id: "i1", transcript: "How do I schedule a lesson?" });
      send({ type: "response.created" });
      send({ type: "response.output_audio_transcript.delta", delta: "Open the calendar, " });
      send({ type: "response.output_audio_transcript.delta", delta: "then click New lesson." });
      send({ type: "response.done" });
    }
    if (m.type === "conversation.item.create" && m.item.type === "message" && /save my profile/.test(m.item.content[0].text)) ws.profileCall = true;
    if (m.type === "response.create" && !m.response && ws.profileCall) {
      ws.profileCall = false;
      send({ type: "response.created" });
      send({ type: "response.function_call_arguments.done", call_id: "p1", name: "update_profile", arguments: JSON.stringify({ tech_level: "beginner", trainings_completed: ["Training #1"], next_session_start: "T2-01", follow_ups: ["Send Zendesk login"], notes: "Prefers short steps." }) });
      send({ type: "response.done" });
      return;
    }
    if (m.type === "response.create" && !m.response) {
      send({ type: "response.created" });
      send({ type: "response.output_audio_transcript.delta", delta: "Go to Students, then Add student." });
      send({ type: "response.done" });
    }
  });
});
const mockUrl = "ws://127.0.0.1:" + mock.address().port;

const summaries = [];
function makeService(historyOverride) {
  return createService({
    publicKeyPem: pubPem,
    env: { jwtIssuer: "dss", xaiKey: "k" },
    openUpstream: () => new WebSocket(mockUrl),
    history: historyOverride,
    summarize: async (t) => { summaries.push(t); return "Admin asked how to add a student; it was explained."; },
    purgeOnStart: false,
  });
}

let svc, base;
test.before(async () => {
  voices._setCacheForTests(["eve"]);
  await wipe();
  svc = makeService(store);
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  base = "127.0.0.1:" + svc.server.address().port;
});
test.after(async () => { await svc.close(); await store.close(); await raw.end(); mock.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

function client(b = base) {
  const ws = new WebSocket("ws://" + b + "/ws");
  const msgs = [];
  ws.on("message", (d) => msgs.push(JSON.parse(d.toString())));
  const opened = new Promise((res, rej) => { ws.on("open", res); ws.on("error", rej); });
  return {
    msgs, opened, send: (o) => ws.send(JSON.stringify(o)),
    async waitFor(pred, ms = 4000) {
      const end = Date.now() + ms;
      while (Date.now() < end) { const f = msgs.find(pred); if (f) return f; await sleep(15); }
      throw new Error("timeout; got " + JSON.stringify(msgs.map((x) => x.type)));
    },
    close: () => ws.close(),
  };
}
async function live(tok, extra = { greet: false }, b) {
  const c = client(b); await c.opened;
  c.send({ type: "auth", token: tok, ...extra });
  await c.waitFor((m) => m.type === "ready");
  return c;
}
async function endChat(c) { c.send({ type: "end" }); await c.waitFor((m) => m.type === "session.ended"); await sleep(250); }

// ================= store-level tests =================

test("store: every read and delete is scoped to one admin in one school", async () => {
  await wipe();
  const a = await store.startConversation({ schoolId: "s-1", userId: "u-1" });
  const b = await store.startConversation({ schoolId: "s-1", userId: "u-2" });
  const c = await store.startConversation({ schoolId: "s-2", userId: "u-1" }); // same user id, other school
  await store.addMessage({ conversationId: a, schoolId: "s-1", userId: "u-1", role: "user", content: "A question" });
  await store.addMessage({ conversationId: b, schoolId: "s-1", userId: "u-2", role: "user", content: "B question" });
  await store.addMessage({ conversationId: c, schoolId: "s-2", userId: "u-1", role: "user", content: "C question" });

  const r = await store.recent({ schoolId: "s-1", userId: "u-1" });
  assert.deepEqual(r.turns.map((t) => t.content), ["A question"]);
  const l = await store.list({ schoolId: "s-1", userId: "u-1" });
  assert.equal(l.length, 1);
  assert.equal(l[0].messages[0].content, "A question");

  // Writing into someone else's conversation does nothing.
  await store.addMessage({ conversationId: b, schoolId: "s-1", userId: "u-1", role: "user", content: "sneaky" });
  assert.equal(await count("SELECT count(*) n FROM nicky.messages WHERE content = 'sneaky'"), 0);

  assert.equal(await store.deleteAll({ schoolId: "s-1", userId: "u-1" }), 1);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages"), 2, "other admins keep their history");
});

test("store: Nicky only looks back memoryDays; purge deletes after retentionDays; 0 keeps forever", async () => {
  await wipe();
  const old = await store.startConversation({ schoolId: "s-1", userId: "u-1" });
  await store.addMessage({ conversationId: old, schoolId: "s-1", userId: "u-1", role: "user", content: "old" });
  await store.setSummary({ conversationId: old, schoolId: "s-1", userId: "u-1", summary: "old summary" });
  await raw.query("UPDATE nicky.messages SET created_at = now() - interval '8 days'");
  await raw.query("UPDATE nicky.conversations SET started_at = now() - interval '8 days'");
  const fresh = await store.startConversation({ schoolId: "s-1", userId: "u-1" });
  await store.addMessage({ conversationId: fresh, schoolId: "s-1", userId: "u-1", role: "user", content: "new" });

  const r = await store.recent({ schoolId: "s-1", userId: "u-1", memoryDays: 7 });
  assert.deepEqual(r.turns.map((t) => t.content), ["new"]);
  assert.equal(r.summaries.length, 0);
  const wide = await store.recent({ schoolId: "s-1", userId: "u-1", memoryDays: 30 });
  assert.deepEqual(wide.turns.map((t) => t.content), ["old", "new"]);

  assert.deepEqual(await store.purge(0), { conversations: 0, messages: 0 }, "0 = keep forever");
  assert.equal(await count("SELECT count(*) n FROM nicky.conversations"), 2);
  const p = await store.purge(7);
  assert.deepEqual(p, { conversations: 1, messages: 1 });
  assert.equal(await count("SELECT count(*) n FROM nicky.conversations"), 1);
});

test("store: summary with mood; frustrated chats are flagged until marked handled", async () => {
  await wipe();
  const a = await store.startConversation({ schoolId: "s-1", userId: "u-1" });
  await store.addMessage({ conversationId: a, schoolId: "s-1", userId: "u-1", role: "user", content: "this is not working!" });
  await store.setSummary({ conversationId: a, schoolId: "s-1", userId: "u-1", summary: "Stuck on Locations.", mood: "frustrated", moodReason: "Could not save", topics: ["Locations"] });
  const b = await store.startConversation({ schoolId: "s-1", userId: "u-2" });
  await store.addMessage({ conversationId: b, schoolId: "s-1", userId: "u-2", role: "user", content: "thanks" });
  await store.setSummary({ conversationId: b, schoolId: "s-1", userId: "u-2", summary: "Added staff.", mood: "happy" });
  const all = await store.listAll();
  assert.equal(all.length, 2);
  const flagged = await store.listAll({ attention: true });
  assert.deepEqual(flagged.map((c) => c.summary), ["Stuck on Locations."]);
  assert.equal(flagged[0].mood, "frustrated");
  assert.deepEqual(flagged[0].topics, ["Locations"]);
  const full = await store.getConversation(a);
  assert.equal(full.messages[0].content, "this is not working!");
  assert.equal(await store.markReviewed(a), 1);
  assert.equal((await store.listAll({ attention: true })).length, 0);
  const r = await store.recent({ schoolId: "s-1", userId: "u-1", summaries: 3 });
  assert.equal(r.summaries[0].mood, "frustrated");
});

test("store: only the last N messages, oldest first", async () => {
  await wipe();
  const id = await store.startConversation({ schoolId: "s-1", userId: "u-1" });
  for (let i = 1; i <= 15; i++) await store.addMessage({ conversationId: id, schoolId: "s-1", userId: "u-1", role: i % 2 ? "user" : "assistant", content: "m" + i });
  const r = await store.recent({ schoolId: "s-1", userId: "u-1", turns: 4 });
  assert.deepEqual(r.turns.map((t) => t.content), ["m12", "m13", "m14", "m15"]);
});

// ================= through the live service =================

test("a chat is saved: typed and spoken questions, Nicky's answers, end reason, summary", async () => {
  await wipe(); summaries.length = 0;
  const c = await live(token());
  c.send({ type: "user.text", text: "How do I add a student?" });
  await c.waitFor((m) => m.type === "response.done");
  c.send({ type: "audio", audio: Buffer.alloc(960).toString("base64") });
  c.send({ type: "audio.commit" });
  await c.waitFor((m) => m.type === "conversation.item.input_audio_transcription.completed");
  await sleep(150);
  await endChat(c);

  const rows = (await raw.query("SELECT role, content, school_id, user_id FROM nicky.messages ORDER BY id")).rows;
  assert.deepEqual(rows.map((r) => r.role + ": " + r.content), [
    "user: How do I add a student?",
    "assistant: Go to Students, then Add student.",
    "user: How do I schedule a lesson?",
    "assistant: Open the calendar, then click New lesson.",
  ]);
  assert.ok(rows.every((r) => r.school_id === "s-1" && r.user_id === "u-1"));
  const conv = (await raw.query("SELECT end_reason, summary, seconds FROM nicky.conversations")).rows[0];
  assert.equal(conv.end_reason, "user_ended");
  assert.equal(conv.summary, "Admin asked how to add a student; it was explained.");
  assert.equal(summaries.length, 1);
});

test("the next chat remembers: history and summary are given to Nicky, IDs are not", async () => {
  const n = upLog.length;
  const c = await live(token(), {}); // with greeting
  await sleep(200);
  const su = upLog.slice(n).find((m) => m.type === "session.update");
  const ins = su.session.instructions;
  assert.ok(ins.includes("WHAT YOU REMEMBER FROM EARLIER CHATS"));
  assert.ok(ins.includes("Admin: How do I add a student?"));
  assert.ok(ins.includes("Nicky: Go to Students, then Add student."));
  assert.ok(ins.includes("Admin asked how to add a student"));
  assert.ok(ins.includes("Do not ask whether they are new"));
  assert.ok(!ins.includes("u-1") && !ins.includes("s-1"), "no IDs in the instructions");
  const greet = upLog.slice(n).find((m) => m.type === "response.create" && m.response);
  assert.ok(greet.response.instructions.includes("welcome them back"));
  await endChat(c);
});

test("another admin does not see this admin's history", async () => {
  const n = upLog.length;
  const c = await live(token({ sub: "u-2" }));
  await sleep(100);
  const ins = upLog.slice(n).find((m) => m.type === "session.update").session.instructions;
  assert.ok(!ins.includes("WHAT YOU REMEMBER"));
  c.send({ type: "history.list" });
  const h = await c.waitFor((m) => m.type === "history");
  assert.equal(h.conversations.length, 0);
  await endChat(c);
});

test("history.list shows the admin's own chats", async () => {
  const c = await live(token());
  c.send({ type: "history.list" });
  const h = await c.waitFor((m) => m.type === "history");
  assert.equal(h.enabled, true);
  assert.equal(h.retentionDays, 7);
  assert.equal(h.conversations.length, 1, "chats where nothing was said are not listed");
  const withMsgs = h.conversations.find((x) => x.messages.length === 4);
  assert.ok(withMsgs && withMsgs.summary);
  await endChat(c);
});

test("delete my history (in the chat) removes everything for this admin only", async () => {
  const other = await store.startConversation({ schoolId: "s-1", userId: "u-9" });
  await store.addMessage({ conversationId: other, schoolId: "s-1", userId: "u-9", role: "user", content: "keep me" });

  const c = await live(token());
  const n = upLog.length;
  c.send({ type: "history.delete" });
  const d = await c.waitFor((m) => m.type === "history.deleted");
  assert.ok(d.count >= 2);
  await sleep(150);
  const su = upLog.slice(n).find((m) => m.type === "session.update");
  assert.ok(su && !su.session.instructions.includes("WHAT YOU REMEMBER"), "Nicky forgets it in this chat too");
  // keeps saving after the delete
  c.send({ type: "user.text", text: "fresh start" });
  await c.waitFor((m) => m.type === "response.done");
  await endChat(c);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages WHERE user_id = 'u-1' AND content = 'fresh start'"), 1);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages WHERE user_id = 'u-1'"), 2);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages WHERE user_id = 'u-9'"), 1);
});

test("delete my history (HTTP endpoint) needs a valid token", async () => {
  const bad = await fetch("http://" + base + "/history/delete", { method: "POST", headers: { Authorization: "Bearer nope" } });
  assert.equal(bad.status, 401);
  const none = await fetch("http://" + base + "/history/delete", { method: "POST" });
  assert.equal(none.status, 401);
  const ok = await fetch("http://" + base + "/history/delete", { method: "POST", headers: { Authorization: "Bearer " + token() } });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).deleted, 1);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages WHERE user_id = 'u-1'"), 0);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages WHERE user_id = 'u-9'"), 1);
});

test("a school with saveHistory off stores nothing", async () => {
  const before = await count("SELECT count(*) n FROM nicky.messages");
  const c = await live(token({ schoolId: "no-history-school" }));
  c.send({ type: "user.text", text: "do not keep this" });
  await c.waitFor((m) => m.type === "response.done");
  c.send({ type: "history.list" });
  assert.equal((await c.waitFor((m) => m.type === "history")).enabled, false);
  await endChat(c);
  assert.equal(await count("SELECT count(*) n FROM nicky.messages"), before);
});

test("if the database is down, chats still work (just without memory)", async () => {
  const down = createHistory({ connectionString: "postgres://nicky_app:x@127.0.0.1:1/nicky_agent" });
  const s2 = makeService(down);
  await new Promise((r) => s2.server.listen(0, "127.0.0.1", r));
  const b = "127.0.0.1:" + s2.server.address().port;
  try {
    const c = await live(token(), { greet: false }, b);
    c.send({ type: "user.text", text: "still works?" });
    await c.waitFor((m) => m.type === "response.done");
    c.send({ type: "history.list" });
    await c.waitFor((m) => m.type === "error" && m.code === "history_unavailable");
    c.close();
  } finally { await s2.close(); await down.close(); }
});

test("history operations never log message text or IDs", async () => {
  const lines = [];
  const ow = process.stdout.write.bind(process.stdout), ew = process.stderr.write.bind(process.stderr);
  process.stdout.write = (s, ...a) => { lines.push(String(s)); return ow(s, ...a); };
  process.stderr.write = (s, ...a) => { lines.push(String(s)); return ew(s, ...a); };
  try {
    const c = await live(token({ sub: "u-secret-55" }));
    c.send({ type: "user.text", text: "private billing question" });
    await c.waitFor((m) => m.type === "response.done");
    c.send({ type: "history.delete" });
    await c.waitFor((m) => m.type === "history.deleted");
    await endChat(c);
    const all = lines.join("");
    for (const s of ["u-secret-55", "s-1", "private billing", "Go to Students"]) assert.ok(!all.includes(s), "log leaked: " + s);
  } finally { process.stdout.write = ow; process.stderr.write = ew; }
});

test("usage: each finished chat adds to the day's count for its school (no content, no user id)", async () => {
  await raw.query("DELETE FROM nicky.usage_daily");
  const c = await live(token({ schoolId: "usage-school" }));
  c.send({ type: "user.text", text: "hello" });
  await c.waitFor((m) => m.type === "response.done");
  await sleep(1100);
  await endChat(c);
  const rows = await store.usage(30);
  const r = rows.find((x) => x.schoolId === "usage-school");
  assert.equal(r.chats, 1);
  assert.ok(r.seconds >= 1);
  const cols = (await raw.query("SELECT column_name FROM information_schema.columns WHERE table_schema='nicky' AND table_name='usage_daily'")).rows.map((x) => x.column_name).sort();
  assert.deepEqual(cols, ["chats", "day", "school_id", "seconds"]);
});

test("profile store: merges what Nicky learns, keeps it per admin, deleted with the history", async () => {
  const o = { schoolId: "s-prof", userId: "u-prof" };
  await raw.query("DELETE FROM nicky.user_profiles WHERE school_id = $1", [o.schoolId]);
  await store.saveProfile({ ...o, patch: { tech_level: "beginner", trainings_completed: ["Training #1"], steps_completed: ["T1-06"], follow_ups: ["a"] } });
  const p = await store.saveProfile({ ...o, patch: { tech_level: "comfortable", steps_completed: ["T1-07"], follow_ups: ["b"], password: "x", notes: "x".repeat(2000) }, endedSession: true });
  assert.equal(p.tech_level, "comfortable");
  assert.deepEqual(p.steps_completed, ["T1-06", "T1-07"]);
  assert.deepEqual(p.trainings_completed, ["Training #1"]);
  assert.deepEqual(p.follow_ups, ["b"]);
  assert.equal(p.password, undefined, "unknown fields are dropped");
  assert.ok(p.notes.length <= 600);
  assert.equal(p.sessions, 1);
  assert.equal((await store.getProfile({ schoolId: "s-prof", userId: "someone-else" })), null);
  await store.deleteAll(o);
  assert.equal(await store.getProfile(o), null);
});

test("Nicky saves a profile with update_profile, and the next chat starts with it", async () => {
  const sub = "u-profile-" + Date.now();
  await raw.query("DELETE FROM nicky.user_profiles WHERE user_id = $1", [sub]);
  const c = await live(token({ sub }));
  c.send({ type: "user.text", text: "please save my profile" });
  for (let i = 0; i < 100 && !(await store.getProfile({ schoolId: "s-1", userId: sub })); i++) await sleep(30);
  const prof = await store.getProfile({ schoolId: "s-1", userId: sub });
  assert.equal(prof.tech_level, "beginner");
  assert.deepEqual(prof.trainings_completed, ["Training #1"]);
  await endChat(c);
  const n0 = upLog.length;
  const c2 = await live(token({ sub }));
  await sleep(200);
  const instr = upLog.slice(n0).find((m) => m.type === "session.update" && m.session.instructions).session.instructions;
  assert.match(instr, /WHAT YOU KNOW ABOUT THIS ADMIN/);
  assert.match(instr, /Comfort with technology: beginner/);
  assert.match(instr, /Start next session at: T2-01/);
  assert.match(instr, /Sessions so far: 1/);
  const tools = upLog.slice(n0).find((m) => m.type === "session.update" && m.session.tools).session.tools.map((t) => t.name);
  assert.ok(tools.includes("update_profile"));
  await endChat(c2);
});
