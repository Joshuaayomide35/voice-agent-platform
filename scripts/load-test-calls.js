"use strict";
// Load test: many phone calls at the same time across several schools, using
// the agent templates. The carrier (Twilio) and the voice model are simulated,
// everything else is the real service: webhooks, the live audio socket,
// transcripts, call-end processing, usage roll-ups and reports.
//
// It checks that
//   - every call is saved in its own school (no cross-school leaks),
//   - every line said on every call is in the transcript, in order (no drops),
//   - Live Now showed only each school's own calls while they were running,
//   - analytics and usage counts match what was placed.
//
//   DATABASE_URL=postgres://... node scripts/load-test-calls.js [--calls 60] [--schools 3] [--turns 6] [--keep]
// Uses its own "Load test ..." schools and deletes them at the end (unless --keep).
// Never point it at production: it creates and deletes schools.
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const WebSocket = require("ws");

const arg = (name, d) => { const i = process.argv.indexOf("--" + name); return i > 0 ? Number(process.argv[i + 1]) : d; };
const CALLS = arg("calls", 60), SCHOOLS = arg("schools", 3), TURNS = arg("turns", 6);
const KEEP = process.argv.includes("--keep");
const DB = process.env.DATABASE_URL || process.env.TEST_DATABASE_URL;
if (!DB) { console.error("Set DATABASE_URL (a test database)."); process.exit(1); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "load-test-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
Object.assign(process.env, { SETTINGS_FILE: path.join(tmp, "settings.json"), PROMPT_FILE: path.join(tmp, "prompt.txt"), ENV_FILE: path.join(tmp, "none.env"),
  LOG_LEVEL: process.env.LOG_LEVEL || "error", TELEPHONY_PUBLIC_URL: "https://load.test", TELEPHONY_SECRET: "load-test-secret", CAMPAIGN_WORKER: "0" });

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { createTwilio } = require("../src/platform/telephony/carriers/twilio");
const { createCarriers } = require("../src/platform/telephony/carriers");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error("timed out"); await sleep(20); } };

(async () => {
  const t0 = Date.now();
  const tag = crypto.randomBytes(3).toString("hex");
  let sidN = 0;
  const hangups = new Set();
  const fetchImpl = async (url, opts = {}) => {
    if (String(url).startsWith("https://api.twilio.com")) {
      const body = Object.fromEntries(new URLSearchParams(String(opts.body || "")));
      const m = /Calls\/([^/.]+)\.json/.exec(String(url));
      if (m && body.Status === "completed") hangups.add(m[1]);
      return new Response(JSON.stringify({ sid: "CA" + tag + (++sidN), status: "queued" }), { status: 201 });
    }
    return new Response("{}", { status: 404 });
  };
  const twilio = createTwilio({ env: { TWILIO_ACCOUNT_SID: "ACload", TWILIO_AUTH_TOKEN: "tok" }, fetchImpl });
  const ups = [];
  const openUpstream = async (provider) => {
    const ws = new EventEmitter();
    ws.readyState = 1; ws.provider = provider; ws.sent = [];
    ws.send = (d) => ws.sent.push(JSON.parse(d));
    ws.close = () => { if (ws.readyState === 3) return; ws.readyState = 3; ws.emit("close", 1000); };
    ws.event = (o) => ws.emit("message", Buffer.from(JSON.stringify(o)));
    ups.push(ws);
    return ws;
  };
  const summarizeCall = async (messages) => ({ summary: "Load test call with " + messages.length + " lines.", mood: "neutral", outcome: "info_given", needsAttention: false });

  const store = createStore({ connectionString: DB, poolMax: 20 });
  const svc = createService({ publicKeyPem: crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" }),
    history: null, purgeOnStart: false, platformStore: store, openUpstream, fetchImpl, summarizeCall,
    carriers: createCarriers({ overrides: { twilio } }), env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const port = svc.server.address().port, base = "http://127.0.0.1:" + port;
  const P = svc.platform;
  const problems = [];
  const fail = (m) => { problems.push(m); };

  // ---- schools, agents from templates, one number each ----
  const { templates } = require("../src/platform/templates");
  const TPL = templates({ currentPrompt: "You are Nicky.", currentSettings: {} });
  const keys = ["sales", "service", "all_in_one", "reminders"];
  const schools = [];
  for (let i = 0; i < SCHOOLS; i++) {
    const s = await store.platform.createSchool({ name: `Load test ${tag} school ${i + 1}`, crm_school_id: `load-${tag}-${i}`, timezone: "UTC", features: { phone_calls: true } });
    const key = keys[i % keys.length], t = TPL[key];
    const a = await store.agents.create(s.id, { name: `${t.name} ${i + 1}`, type: key, greeting: t.greeting, instructions: t.instructions, tools: t.tools, working_hours: null, note: "Load test" }, null).catch((e) => { console.error(e.message); return null; });
    if (!a) throw new Error("could not create agent from template " + key);
    const e164 = "+1555" + String(parseInt(tag, 16) % 1000).padStart(3, "0") + String(i).padStart(4, "0");
    await P.telephony.tel.numbers.create(s.id, { e164, label: "Load test", agent_id: a.id, status: "active", carrier: "twilio", credential_ref: "TWILIO" });
    schools.push({ ...s, agent: a, e164, marker: `S${i + 1}-${tag}` });
  }

  async function hook(pathQ, params) {
    const sig = twilio.signature("tok", "https://load.test" + pathQ, params);
    const r = await fetch(base + pathQ, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Twilio-Signature": sig }, body: new URLSearchParams(params).toString() });
    return r.text();
  }

  // Setup is serialised (so each upstream is matched to its call); the talking is concurrent.
  let lock = Promise.resolve();
  // Everyone talks at once: no call starts talking until all are connected.
  let setups = 0, go; const allConnected = new Promise((r) => { go = r; });
  const connected = () => { if (++setups === CALLS) go(); };
  const liveSeen = [];
  async function oneCall(n) {
    const s = schools[n % schools.length];
    const sid = `CA${tag}L${n}`;
    let ws, up, callId;
    await (lock = lock.then(async () => {
      const twiml = await hook("/twilio/voice", { CallSid: sid, From: "+1666000" + String(n).padStart(4, "0"), To: s.e164, Direction: "inbound" });
      const p = Object.fromEntries([...twiml.matchAll(/<Parameter name="([^"]+)" value="([^"]+)"\/>/g)].map((m) => [m[1], m[2].replace(/&amp;/g, "&")]));
      if (!p.call) throw new Error("no stream for call " + n + ": " + twiml.slice(0, 120));
      callId = p.call;
      const before = ups.length;
      ws = new WebSocket("ws://127.0.0.1:" + port + "/twilio/stream");
      await new Promise((r, j) => { ws.once("open", r); ws.once("error", j); });
      ws.send(JSON.stringify({ event: "start", streamSid: "MZ" + n, start: { streamSid: "MZ" + n, callSid: sid, customParameters: p } }));
      up = await until(() => ups.length > before && ups[before]);
      await until(() => up.sent.some((m) => m.type === "session.update"));
    }).catch((e) => { fail("setup " + n + ": " + e.message); }));
    connected();
    await allConnected;
    if (!up) return null;
    const expected = [];
    for (let k = 0; k < TURNS; k++) {
      const u = `${s.marker} caller ${n} line ${k}`, a = `${s.marker} agent ${n} reply ${k}`;
      up.event({ type: "conversation.item.input_audio_transcription.completed", transcript: u });
      up.event({ type: "response.created" });
      up.event({ type: "response.output_audio_transcript.delta", delta: a });
      up.event({ type: "response.done" });
      expected.push(["user", u], ["agent", a]);
      await sleep(20 + Math.random() * 60);
    }
    up.event({ type: "response.function_call_arguments.done", call_id: "end" + n, name: "end_call", arguments: "{}" });
    await sleep(50);
    ws.close();
    return { n, school: s, callId, expected };
  }

  // Watch Live Now while the calls run: each school's view must hold only its own calls.
  let watching = true;
  const watcher = (async () => {
    while (watching) {
      for (const s of schools) {
        const items = await P.reports.liveList(s.id);
        liveSeen.push(items.length);
        for (const it of items) if (it.school_id !== s.id) fail(`Live Now for ${s.name} showed a call from ${it.school_name}`);
      }
      await sleep(30);
    }
  })();

  console.log(`Placing ${CALLS} concurrent calls across ${SCHOOLS} schools, ${TURNS} turns each...`);
  const results = (await Promise.all(Array.from({ length: CALLS }, (_, n) => oneCall(n)))).filter(Boolean);
  watching = false; await watcher;

  // Wait for call-end processing.
  await until(async () => {
    const r = await store.pool.query("SELECT count(*)::int AS n FROM platform.calls WHERE id = ANY($1) AND ended_at IS NOT NULL", [results.map((x) => x.callId)]);
    return r.rows[0].n === results.length;
  }, 30000).catch(() => fail("not every call finished"));

  // ---- checks ----
  let dropped = 0, leaks = 0;
  for (const r of results) {
    const row = (await store.pool.query("SELECT school_id FROM platform.calls WHERE id = $1", [r.callId])).rows[0];
    if (!row || row.school_id !== r.school.id) { leaks++; fail(`call ${r.n} saved in the wrong school`); continue; }
    const msgs = await P.telephony.tel.calls.messages(r.school.id, r.callId);
    const got = msgs.map((m) => [m.role, m.content]);
    if (JSON.stringify(got) !== JSON.stringify(r.expected)) { dropped++; fail(`call ${r.n}: transcript has ${got.length}/${r.expected.length} lines or wrong order`); }
    for (const m of msgs) if (!m.content.startsWith(r.school.marker)) { leaks++; fail(`call ${r.n}: line from another school: ${m.content}`); }
  }
  // Nothing of one school's words in another school's tables.
  for (const s of schools) {
    const other = schools.filter((x) => x.id !== s.id).map((x) => x.marker + "%");
    const r = await store.pool.query("SELECT count(*)::int AS n FROM platform.call_messages WHERE school_id = $1 AND content LIKE ANY($2)", [s.id, other]);
    if (r.rows[0].n) { leaks += r.rows[0].n; fail(`${s.name} holds ${r.rows[0].n} lines from other schools`); }
  }
  // Reports match what was placed.
  const today = new Date().toISOString().slice(0, 10);
  for (const s of schools) {
    const placed = results.filter((r) => r.school.id === s.id).length;
    const a = await P.reports.analytics(s.id, new URLSearchParams({ from: today, to: today }));
    if (a.kpis.calls !== placed) fail(`${s.name}: analytics shows ${a.kpis.calls} calls, placed ${placed}`);
    const u = await P.usage.report({ schoolId: s.id, from: today, to: today, group: "day" });
    if ((u.totals.calls || 0) !== placed) fail(`${s.name}: usage shows ${u.totals.calls} calls, placed ${placed}`);
  }

  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`Calls finished: ${results.length}/${CALLS}`);
  console.log(`Transcript lines checked: ${results.length * TURNS * 2}, dropped or out of order: ${dropped}`);
  console.log(`Cross-school leaks: ${leaks}`);
  console.log(`Live Now peak (one school): ${Math.max(0, ...liveSeen)} calls`);
  console.log(`Time: ${secs}s`);

  if (!KEEP) for (const s of schools) await store.pool.query("DELETE FROM platform.schools WHERE id = $1", [s.id]);
  await svc.close(); await store.close();
  if (problems.length) { console.log("\nFAILED:\n - " + [...new Set(problems)].slice(0, 30).join("\n - ")); process.exit(1); }
  console.log("\nPASSED: no cross-school leaks, no dropped transcript lines.");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
