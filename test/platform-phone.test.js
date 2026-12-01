"use strict";
// Platform Phase 3: phone numbers, inbound routing, working hours, live call
// relay, agent/human transfers, outbound campaigns, call-end processing.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-phone.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const WebSocket = require("ws");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-phone-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = "error";
process.env.TELEPHONY_PUBLIC_URL = "https://phone.test";
process.env.TELEPHONY_SECRET = "test-secret";

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { hashPassword } = require("../src/admin");
const { createTwilio } = require("../src/platform/telephony/carriers/twilio");
const { createCarriers } = require("../src/platform/telephony/carriers");
const { costOf } = require("../src/platform/telephony/finalize");
const { campaignWindow, isOpen } = require("../src/platform/telephony/hours");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(3).toString("hex");
const num = (n) => "+1555" + String(parseInt(tag, 16) % 1000).padStart(3, "0") + String(n).padStart(4, "0");
const until = async (fn, ms = 3000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error("timed out waiting"); await new Promise((r) => setTimeout(r, 25)); } };

test("platform phase 3: phone", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  // ---- fakes: Twilio REST, voice providers, summarizer, clock ----
  const twilioCalls = [];
  let sidN = 0;
  const fetchImpl = async (url, opts = {}) => {
    if (String(url).startsWith("https://api.twilio.com")) {
      const body = Object.fromEntries(new URLSearchParams(String(opts.body || "")));
      twilioCalls.push({ url: String(url), body });
      return new Response(JSON.stringify({ sid: "CA" + tag + (++sidN), status: "queued" }), { status: 201 });
    }
    return new Response("{}", { status: 404 });
  };
  const twilio = createTwilio({ env: { TWILIO_ACCOUNT_SID: "ACtest", TWILIO_AUTH_TOKEN: "tok" }, fetchImpl });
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
  let clock = () => new Date();
  const summaries = [];
  const summarizeCall = async (messages, actions) => { summaries.push({ messages, actions }); return { summary: "Caller asked about lessons.", mood: "neutral", moodReason: "", outcome: "info_given", needsAttention: false }; };

  const store = createStore({ connectionString: DB });
  // The worker runs over every active campaign: park ones left by earlier test runs.
  await store.pool.query("UPDATE platform.campaigns SET status = 'paused' WHERE status = 'active'");
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, openUpstream, fetchImpl, summarizeCall,
    carriers: createCarriers({ overrides: { twilio } }), now: () => clock(), env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const port = svc.server.address().port;
  const base = "http://127.0.0.1:" + port;
  const phone = svc.platform.telephony;
  t.after(async () => { await svc.close(); await store.close(); });

  function browser() {
    let cookie = "";
    return async function call(method, url, body, headers = {}) {
      const isBuf = Buffer.isBuffer(body);
      const r = await fetch(base + url, { method, headers: { ...(isBuf ? {} : { "Content-Type": "application/json" }), "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body === undefined ? undefined : isBuf ? body : JSON.stringify(body) });
      const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      let data = null; try { data = await r.json(); } catch (_) {}
      return { status: r.status, data };
    };
  }
  // A carrier webhook, signed like Twilio signs it.
  async function hook(pathQ, params, { sign = true } = {}) {
    const sig = twilio.signature("tok", "https://phone.test" + pathQ, params);
    const r = await fetch(base + pathQ, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", ...(sign ? { "X-Twilio-Signature": sig } : {}) }, body: new URLSearchParams(params).toString() });
    return { status: r.status, text: await r.text() };
  }
  const streamParams = (twiml) => Object.fromEntries([...twiml.matchAll(/<Parameter name="([^"]+)" value="([^"]+)"\/>/g)].map((m) => [m[1], m[2].replace(/&amp;/g, "&")]));
  async function openStream(params, streamSid = "MZ" + crypto.randomBytes(4).toString("hex")) {
    const ws = new WebSocket("ws://127.0.0.1:" + port + "/twilio/stream");
    ws.got = []; ws.on("message", (d) => ws.got.push(JSON.parse(String(d))));
    await new Promise((r, j) => { ws.once("open", r); ws.once("error", j); });
    ws.send(JSON.stringify({ event: "start", streamSid, start: { streamSid, callSid: "x", customParameters: params } }));
    return ws;
  }

  // ---- schools, people, agents ----
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Core " + tag, crm_school_id: "core-" + tag, timezone: "America/New_York", features: { phone_calls: true, outbound_campaigns: true } });
  const O = await store.platform.createSchool({ name: "Other " + tag, crm_school_id: "other-" + tag, features: { phone_calls: true } });
  const mk = async (sid, email, role) => { const u = await store.school.addMember(sid, { email, role }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  const admin = await mk(S.id, `pa-${tag}@example.com`, "school_admin");
  await mk(S.id, `ps-${tag}@example.com`, "school_staff");
  await mk(O.id, `po-${tag}@example.com`, "school_admin");
  const asA = browser(), asStaff = browser(), asO = browser();
  await asA("POST", "/platform/api/auth/login", { email: admin.email, password: pw });
  await asStaff("POST", "/platform/api/auth/login", { email: `ps-${tag}@example.com`, password: pw });
  await asO("POST", "/platform/api/auth/login", { email: `po-${tag}@example.com`, password: pw });
  const P = `/platform/api/schools/${S.id}`;
  const PO = `/platform/api/schools/${O.id}`;

  const service = (await asA("POST", `${P}/agents`, { template: "service", name: "Support" })).data.agent;
  const sales = (await asA("POST", `${P}/agents`, { template: "sales", name: "Sales" })).data.agent;
  await asA("PATCH", `${P}/agents/${sales.id}`, {
    greeting: "Thanks for calling {{school_name}}!", tools: { lookup: true, transfer: true, take_message: true },
    transfer_number: "+1 (555) 000-1111", transfer_agent_ids: [service.id], working_hours: null,
  });
  const otherAgent = (await asO("POST", `${PO}/agents`, { template: "sales" })).data.agent;

  let mainNumber, mainCall;
  await t.test("(a) numbers: add, isolation, inbound lookup by E.164", async () => {
    const add = await asA("POST", `${P}/phone-numbers`, { e164: num(1), label: "Main line", agent_id: sales.id });
    assert.equal(add.status, 201); mainNumber = add.data.number;
    assert.equal((await asA("POST", `${P}/phone-numbers`, { e164: "5551234", agent_id: sales.id })).status, 400, "E.164 required");
    assert.equal((await asO("POST", `${PO}/phone-numbers`, { e164: num(1) })).status, 409, "one number = one school");
    assert.equal((await asA("POST", `${P}/phone-numbers`, { e164: num(2), agent_id: otherAgent.id })).status, 400, "agent must be in the same school");
    assert.equal((await asStaff("POST", `${P}/phone-numbers`, { e164: num(3) })).status, 403, "staff can't add numbers");
    assert.equal((await asO("GET", `${P}/phone-numbers`)).status, 403, "other school can't see our numbers");
    await asO("POST", `${PO}/phone-numbers`, { e164: num(9), agent_id: otherAgent.id });

    // No signature -> refused. Unknown number -> polite goodbye.
    assert.equal((await hook("/twilio/voice", { CallSid: "CAnosig", From: "+15550001", To: num(1) }, { sign: false })).status, 403);
    assert.match((await hook("/twilio/voice", { CallSid: "CAunk", From: "+15550001", To: "+15559999999" })).text, /not available/);

    const r = await hook("/twilio/voice", { CallSid: "CAin" + tag, From: "+15550002222", To: num(1), Direction: "inbound" });
    assert.equal(r.status, 200);
    assert.match(r.text, /<Connect><Stream url="wss:\/\/phone\.test\/twilio\/stream">/);
    const p = streamParams(r.text);
    assert.equal(p.mode, "normal");
    const list = await asA("GET", `${P}/calls`);
    mainCall = list.data.calls.find((c) => c.id === p.call);
    assert.ok(mainCall, "call saved in the number's school");
    assert.equal(mainCall.agent_id, sales.id); assert.equal(mainCall.direction, "inbound"); assert.equal(mainCall.from_number, "+15550002222");
    assert.ok(!(await asO("GET", `${PO}/calls`)).data.calls.some((c) => c.id === mainCall.id), "other school does not see it");
    assert.equal((await asO("GET", `${PO}/calls/${mainCall.id}`)).status, 404, "other school can't open it by id");
    mainCall.params = p;
  });

  await t.test("(b) working hours and after-hours routing", async () => {
    const hours = { mon: { open: "09:00", close: "17:00" }, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };
    assert.equal(isOpen(hours, "America/New_York", new Date("2026-11-30T15:00:00Z")), true, "Mon 10:00 New York");
    assert.equal(isOpen(hours, "America/New_York", new Date("2026-12-01T02:00:00Z")), false, "Mon 21:00 New York");
    const night = (await asA("POST", `${P}/agents`, { template: "service", name: "Night" })).data.agent;
    await asA("PATCH", `${P}/agents/${night.id}`, { working_hours: hours, after_hours_message: "{{school_name}} is closed.", tools: { take_message: true } });
    await asA("POST", `${P}/phone-numbers`, { e164: num(4), agent_id: night.id });

    clock = () => new Date("2026-11-30T15:00:00Z");
    assert.equal(streamParams((await hook("/twilio/voice", { CallSid: "CAopen" + tag, From: "+15550003333", To: num(4) })).text).mode, "normal");
    clock = () => new Date("2026-12-01T02:00:00Z");
    const ah = await hook("/twilio/voice", { CallSid: "CAah" + tag, From: "+15550003333", To: num(4) });
    const p = streamParams(ah.text);
    assert.equal(p.mode, "after_hours", "closed + take_message = agent takes a message");
    const c = (await asA("GET", `${P}/calls/${p.call}`)).data;
    assert.equal(c.call.after_hours, true);
    assert.ok(c.actions.some((a) => a.kind === "after_hours"));

    await asA("PATCH", `${P}/agents/${night.id}`, { tools: { take_message: false } });
    const closed = await hook("/twilio/voice", { CallSid: "CAclosed" + tag, From: "+15550003333", To: num(4) });
    assert.match(closed.text, /<Say[^>]*>Core [0-9a-f]+ is closed\.<\/Say><Hangup\/>/, "closed: after-hours message, then hang up");
    const calls = (await asA("GET", `${P}/calls`)).data.calls;
    const cc = await until(async () => { const x = (await asA("GET", `${P}/calls`)).data.calls.find((y) => y.carrier_call_sid === "CAclosed" + tag); return x && x.ended_at && x; });
    assert.equal(cc.end_reason, "after_hours");
    assert.ok(calls.length >= 3);
    clock = () => new Date();
  });

  await t.test("(c) live relay, agent-to-agent and human transfer with no-answer fallback", async () => {
    const before = ups.length;
    const ws = await openStream(mainCall.params);
    const up = await until(() => ups.length > before && ups[ups.length - 1]);
    const cfg = up.sent.find((m) => m.type === "session.update").session;
    assert.match(cfg.instructions, /## Phone call/);
    const names = cfg.tools.map((x) => x.name);
    for (const n of ["end_call", "transfer_to_agent", "transfer_to_human", "take_message"]) assert.ok(names.includes(n), n);
    assert.deepEqual(cfg.tools.find((x) => x.name === "transfer_to_agent").parameters.properties.agent.enum, ["Support"]);
    const hello = up.sent.find((m) => m.type === "response.create");
    assert.match(hello.response.instructions, new RegExp("Thanks for calling Core " + tag));

    // Audio both ways: mu-law from the phone -> PCM to the model, and back.
    ws.send(JSON.stringify({ event: "media", media: { payload: Buffer.alloc(160, 0xff).toString("base64") } }));
    await until(() => up.sent.some((m) => m.type === "input_audio_buffer.append"));
    assert.equal(Buffer.from(up.sent.find((m) => m.type === "input_audio_buffer.append").audio, "base64").length, 960, "160 mu-law samples -> 480 PCM16 samples at 24 kHz");
    up.event({ type: "response.created" });
    up.event({ type: "response.output_audio.delta", delta: Buffer.alloc(960).toString("base64") });
    await until(() => ws.got.some((m) => m.event === "media"));
    up.event({ type: "response.output_audio_transcript.delta", delta: "Hi, how can I help?" });
    up.event({ type: "response.done" });
    up.event({ type: "conversation.item.input_audio_transcription.completed", transcript: "My lesson needs moving, can support help?" });

    // Agent-to-agent: new instructions/voice/knowledge, same call.
    up.event({ type: "response.function_call_arguments.done", call_id: "c1", name: "transfer_to_agent", arguments: JSON.stringify({ agent: "Support", reason: "reschedule" }) });
    const up2 = await until(() => ups.length > before + 1 && ups[ups.length - 1]);
    const cfg2 = up2.sent.find((m) => m.type === "session.update").session;
    assert.match(cfg2.instructions, /You are taking over this call/);
    assert.match(cfg2.instructions, /My lesson needs moving/, "the new agent gets the conversation so far");
    assert.equal(ws.readyState, 1, "caller still on the line");
    assert.equal(up.readyState, 3, "old agent's session closed");
    const afterSwap = await until(async () => { const d = (await asA("GET", `${P}/calls/${mainCall.id}`)).data; return d.call.agent_id === service.id && d; });
    assert.ok(afterSwap.actions.some((a) => a.kind === "transfer_agent" && a.name === "Support"));
    // Support has no transfer permission, so the human transfer is made by switching back... use Sales' settings directly:
    await asA("PATCH", `${P}/agents/${service.id}`, { tools: { transfer: true, take_message: true }, transfer_number: "+15550001111" });
    ws.close();
    await until(async () => (await asA("GET", `${P}/calls/${mainCall.id}`)).data.call.ended_at);

    // Human transfer on a fresh call.
    const r = await hook("/twilio/voice", { CallSid: "CAhum" + tag, From: "+15550004444", To: num(1) });
    const p = streamParams(r.text);
    const n0 = ups.length, t0 = twilioCalls.length;
    const ws2 = await openStream(p);
    const up3 = await until(() => ups.length > n0 && ups[ups.length - 1]);
    await until(() => up3.sent.some((m) => m.type === "session.update"));
    up3.event({ type: "response.function_call_arguments.done", call_id: "h1", name: "transfer_to_human", arguments: "{\"reason\":\"wants a person\"}" });
    const redirect = await until(() => twilioCalls.length > t0 && twilioCalls[twilioCalls.length - 1]);
    assert.match(redirect.url, new RegExp("/Calls/CAhum" + tag + "\\.json$"));
    assert.match(redirect.body.Twiml, /<Dial timeout="20" action="https:\/\/phone\.test\/twilio\/dial-result\?call=[^"]+" method="POST" callerId="\+1555\d+">\+15550001111<\/Dial>/);
    const st = await until(async () => { const d = (await asA("GET", `${P}/calls/${p.call}`)).data; return d.call.status === "transferring" && d; });
    assert.ok(st.actions.some((a) => a.kind === "transfer_human"));
    ws2.close();

    // Nobody answers -> back to the agent to take a message; callback flagged.
    const action = redirect.body.Twiml.match(/action="([^"]+)"/)[1].replace(/&amp;/g, "&").replace("https://phone.test", "");
    const dr = await hook(action, { CallSid: "CAhum" + tag, DialCallStatus: "no-answer" });
    const mp = streamParams(dr.text);
    assert.equal(mp.mode, "missed_transfer");
    const d = (await asA("GET", `${P}/calls/${p.call}`)).data;
    assert.equal(d.call.needs_attention, true); assert.equal(d.call.callback_requested, true);
    assert.ok(d.actions.some((a) => a.kind === "transfer_human" && a.ok === false));
    const n1 = ups.length;
    const ws3 = await openStream(mp);
    const up4 = await until(() => ups.length > n1 && ups[ups.length - 1]);
    const cfg4 = await until(() => { const m = up4.sent.find((x) => x.type === "session.update"); return m && m.session; });
    assert.match(cfg4.instructions, /The transfer did not go through/);
    assert.ok(!cfg4.tools.some((x) => x.name === "transfer_to_human"), "no second transfer attempt");
    up4.event({ type: "response.function_call_arguments.done", call_id: "m1", name: "take_message", arguments: JSON.stringify({ caller_name: "Ana", callback_number: "+15550004444", message: "Call me back about my test" }) });
    await until(async () => (await asA("GET", `${P}/calls/${p.call}`)).data.actions.some((a) => a.kind === "message"));
    ws3.close();
    // Wrong signature on the dial result -> refused.
    assert.equal((await hook(action.replace(/sig=[^&]+/, "sig=bad"), { DialCallStatus: "no-answer" })).status, 403);
  });

  let campaign;
  await t.test("(d) campaigns: contacts upload, schedule, quiet hours, retries", async () => {
    const out = (await asA("POST", `${P}/phone-numbers`, { e164: num(5), agent_id: sales.id })).data.number;
    const c = await asA("POST", `${P}/campaigns`, { name: "Road test reminders", agent_id: sales.id, phone_number_id: out.id,
      schedule: { days: ["mon", "tue", "wed", "thu", "fri"], window_start: "09:00", window_end: "18:00" }, quiet_hours: { start: "12:00", end: "13:00" },
      max_attempts: 2, retry_minutes: 30, retry_on: ["no_answer", "busy"], max_concurrent: 2 });
    assert.equal(c.status, 201); campaign = c.data.campaign;
    assert.equal((await asA("POST", `${P}/campaigns`, { name: "x", schedule: { window_start: "18:00", window_end: "09:00" } })).status, 400);
    const csv = Buffer.from("Name,Phone,Lesson\nAna Lopez,(555) 201-0001,Road test\nBen,555-201-0002,Beginner\nBad,12,\nCara,+15552010003,Highway\n");
    const up = await asA("POST", `${P}/campaigns/${campaign.id}/contacts?filename=list.csv`, csv, { "Content-Type": "text/csv" });
    assert.deepEqual(up.data, { added: 3, duplicates: 0, invalid: 1, rows: 4 });
    assert.equal((await asO("POST", `${P}/campaigns/${campaign.id}/contacts?filename=x.csv`, csv, { "Content-Type": "text/csv" })).status, 403);
    assert.equal((await asA("PATCH", `${P}/campaigns/${campaign.id}`, { status: "active" })).status, 200);

    // Schedule rules (pure) and the worker.
    assert.deepEqual(campaignWindow(campaign, "America/New_York", new Date("2026-11-29T15:00:00Z")), { ok: false, reason: "day" }, "Sunday");
    clock = () => new Date("2026-11-30T17:30:00Z");   // Mon 12:30 New York = quiet hours
    assert.equal(await phone.tick(), 0, "no calls in quiet hours");
    clock = () => new Date("2026-11-30T23:30:00Z");   // Mon 18:30 = outside window
    assert.equal(await phone.tick(), 0, "no calls outside calling hours");
    clock = () => new Date("2026-11-30T15:00:00Z");   // Mon 10:00
    const t0 = twilioCalls.length;
    assert.equal(await phone.tick(), 2, "max 2 at the same time");
    assert.equal(await phone.tick(), 0, "still 2 calling");
    const placed = twilioCalls.slice(t0);
    assert.equal(placed[0].body.From, num(5));
    assert.equal(placed[0].body.MachineDetection, "DetectMessageEnd", "voicemail detection on campaigns");
    assert.match(placed[0].body.StatusCallback, /^https:\/\/phone\.test\/twilio\/status\?call=/);

    const detail = async () => (await asA("GET", `${P}/campaigns/${campaign.id}`)).data;
    let dd = await detail();
    assert.equal(dd.counts.calling, 2); assert.equal(dd.counts.pending, 1);
    const callOf = (to) => dd.calls.find((x) => x.to_number === to);
    const statusUrl = (b) => b.StatusCallback.replace("https://phone.test", "");
    // First person: no answer -> retry in 30 min. Second: answered and talked -> done.
    const [a, b] = placed;
    await hook(statusUrl(a.body), { CallSid: callOf(a.body.To).carrier_call_sid, CallStatus: "no-answer" });
    await hook(b.body.Url.replace("https://phone.test", ""), { CallSid: callOf(b.body.To).carrier_call_sid, AnsweredBy: "human" });
    await hook(statusUrl(b.body), { CallSid: callOf(b.body.To).carrier_call_sid, CallStatus: "completed", CallDuration: "40" });
    dd = await detail();
    const ca = dd.contacts.find((x) => x.phone === a.body.To), cb = dd.contacts.find((x) => x.phone === b.body.To);
    assert.equal(ca.status, "retry"); assert.equal(ca.last_result, "no_answer"); assert.equal(ca.attempts, 1);
    assert.equal(new Date(ca.next_attempt_at).getTime(), new Date("2026-11-30T15:30:00Z").getTime(), "retry after 30 minutes");
    assert.equal(cb.status, "done");

    // Third contact gets the free slot; the retry is not due yet.
    const t1 = twilioCalls.length;
    assert.equal(await phone.tick(), 1);
    assert.notEqual(twilioCalls[t1].body.To, a.body.To);
    await hook(statusUrl(twilioCalls[t1].body), { CallSid: (await detail()).calls.find((x) => x.to_number === twilioCalls[t1].body.To).carrier_call_sid, CallStatus: "busy" });
    // Time passes: the retry is due. Second no-answer = out of attempts.
    clock = () => new Date("2026-11-30T15:31:00Z");
    const t2 = twilioCalls.length;
    assert.equal(await phone.tick(), 2, "retry + busy retry");
    for (const x of twilioCalls.slice(t2)) {
      const callRow = (await detail()).calls.find((y) => y.to_number === x.body.To && !y.ended_at);
      await hook(statusUrl(x.body), { CallSid: callRow.carrier_call_sid, CallStatus: "no-answer" });
    }
    dd = await detail();
    assert.equal(dd.contacts.find((x) => x.phone === a.body.To).status, "failed", "out of attempts");
    assert.equal(dd.contacts.find((x) => x.phone === a.body.To).attempts, 2);
    assert.equal(dd.campaign.status, "completed", "campaign completes when every contact is final");
    clock = () => new Date();
  });

  await t.test("(e) call end: transcript, summary, mood, outcome, cost saved", async () => {
    const r = await hook("/twilio/voice", { CallSid: "CAend" + tag, From: "+15550005555", To: num(1) });
    const p = streamParams(r.text);
    const n0 = ups.length;
    const ws = await openStream(p);
    const up = await until(() => ups.length > n0 && ups[ups.length - 1]);
    await until(() => up.sent.some((m) => m.type === "session.update"));
    up.event({ type: "conversation.item.input_audio_transcription.completed", transcript: "How much is a road test?" });
    up.event({ type: "response.created" });
    up.event({ type: "response.output_audio_transcript.delta", delta: "A road test is 80 dollars." });
    up.event({ type: "response.done" });
    clock = () => new Date(Date.now() + 65000);   // the call lasted 65 seconds
    up.event({ type: "response.function_call_arguments.done", call_id: "e1", name: "end_call", arguments: "{}" });
    const hang = await until(() => twilioCalls.find((x) => /CAend/.test(x.url) && x.body.Status === "completed"));
    assert.ok(hang, "agent hung up through the carrier");
    ws.close();
    const d = await until(async () => { const x = (await asA("GET", `${P}/calls/${p.call}`)).data; return x.call.ended_at && x; });
    assert.deepEqual(d.messages.map((m) => [m.role, m.content]), [["user", "How much is a road test?"], ["agent", "A road test is 80 dollars."]]);
    assert.equal(d.call.summary, "Caller asked about lessons.");
    assert.equal(d.call.mood, "neutral"); assert.equal(d.call.outcome, "info_given");
    assert.ok(d.call.duration_sec >= 64 && d.call.duration_sec <= 67, "duration " + d.call.duration_sec);
    assert.equal(d.call.cost_cents, costOf({ seconds: d.call.duration_sec, direction: "inbound", provider: "grok" }).cents);
    assert.ok(d.call.cost_cents > 0);
    assert.equal(d.call.provider, "grok"); assert.equal(d.call.needs_attention, false);
    assert.ok(d.actions.some((a) => a.kind === "tool" && a.name === "end_call"));
    // Status callback afterwards does not process the call twice.
    const nSum = summaries.length;
    await hook("/twilio/status", { CallSid: "CAend" + tag, CallStatus: "completed", CallDuration: "65" });
    assert.equal(summaries.length, nSum);
    // Missed-transfer call from (c) got flagged and summarized too.
    const flagged = (await asA("GET", `${P}/calls?attention=1`)).data.calls;
    assert.ok(flagged.length >= 1 && flagged.every((c) => c.needs_attention));
    // Staff can read calls but not change them.
    assert.equal((await asStaff("GET", `${P}/calls/${p.call}`)).status, 200);
    assert.equal((await asStaff("PATCH", `${P}/calls/${p.call}`, { needs_attention: false })).status, 403);
    clock = () => new Date();
  });

  await t.test("outbound test call from the admin", async () => {
    const t0 = twilioCalls.length;
    const r = await asA("POST", `${P}/calls/outbound`, { agent_id: sales.id, phone_number_id: mainNumber.id, to: "+1 555 777 0000" });
    assert.equal(r.status, 201);
    assert.equal(twilioCalls[t0].body.To, "+15557770000");
    assert.equal(twilioCalls[t0].body.From, num(1));
    assert.ok(!twilioCalls[t0].body.MachineDetection, "single calls skip voicemail detection");
    assert.equal((await asA("POST", `${P}/calls/outbound`, { agent_id: otherAgent.id, phone_number_id: mainNumber.id, to: "+15557770000" })).status, 400);
    assert.equal((await asO("POST", `${P}/calls/outbound`, { agent_id: sales.id, phone_number_id: mainNumber.id, to: "+15557770000" })).status, 403);
  });
});
