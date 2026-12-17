"use strict";
// Platform Phase 4: CRM caller lookup, guarded CRM booking + booking.created,
// Platform API v1 (scopes, isolation), signed webhooks with retry.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-integrations.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const WebSocket = require("ws");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-int-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
Object.assign(process.env, {
  SETTINGS_FILE: path.join(tmp, "settings.json"), PROMPT_FILE: path.join(tmp, "prompt.txt"), ENV_FILE: path.join(tmp, "none.env"),
  ADMIN_COOKIE_SECURE: "0", LOG_LEVEL: "error", TELEPHONY_PUBLIC_URL: "https://phone.test", TELEPHONY_SECRET: "test-secret",
  PLATFORM_ENCRYPTION_KEY: "integration-test-key", CRM_ALLOW_PRIVATE_URLS: "1",
});

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { hashPassword } = require("../src/admin");
const { createTwilio } = require("../src/platform/telephony/carriers/twilio");
const { createCarriers } = require("../src/platform/telephony/carriers");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(3).toString("hex");
const num = (n) => "+1556" + String(parseInt(tag, 16) % 1000).padStart(3, "0") + String(n).padStart(4, "0");
const until = async (fn, ms = 4000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() > end) throw new Error("timed out waiting"); await new Promise((r) => setTimeout(r, 25)); } };

test("platform phase 4: CRM, API v1, webhooks", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  // ---- a webhook receiver: first answer 500 when asked to, then 200 ----
  const received = [];
  let failNext = 0;
  const receiver = http.createServer((req, res) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      received.push({ headers: req.headers, raw: Buffer.concat(chunks).toString("utf8") });
      if (failNext > 0) { failNext--; res.writeHead(500); return res.end("oops"); }
      res.writeHead(200); res.end("ok");
    });
  });
  await new Promise((r) => receiver.listen(0, "127.0.0.1", r));
  const hookUrl = "http://127.0.0.1:" + receiver.address().port + "/hooks";
  t.after(() => { receiver.closeAllConnections(); receiver.close(); });

  // ---- fakes: Twilio REST, voice provider, clock ----
  const twilioCalls = [];
  let sidN = 0;
  const fetchImpl = async (url, opts = {}) => {
    if (String(url).startsWith("https://api.twilio.com")) {
      twilioCalls.push({ url: String(url), body: Object.fromEntries(new URLSearchParams(String(opts.body || ""))) });
      return new Response(JSON.stringify({ sid: "CA" + tag + "i" + (++sidN), status: "queued" }), { status: 201 });
    }
    return fetch(url, opts);   // the local webhook receiver
  };
  const twilio = createTwilio({ env: { TWILIO_ACCOUNT_SID: "ACtest", TWILIO_AUTH_TOKEN: "tok" }, fetchImpl });
  const ups = [];
  const openUpstream = async (provider) => {
    const ws = new EventEmitter();
    ws.readyState = 1; ws.provider = provider; ws.sent = [];
    ws.send = (d) => ws.sent.push(JSON.parse(d));
    ws.close = () => { if (ws.readyState === 3) return; ws.readyState = 3; ws.emit("close", 1000); };
    ws.event = (o) => ws.emit("message", Buffer.from(JSON.stringify(o)));
    ups.push(ws); return ws;
  };
  let offset = 0;
  const clock = () => new Date(Date.now() + offset);

  const store = createStore({ connectionString: DB });
  await store.pool.query("UPDATE platform.campaigns SET status = 'paused' WHERE status = 'active'");
  await store.pool.query("UPDATE platform.webhook_deliveries SET status = 'failed' WHERE status IN ('pending','delivering')");
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, openUpstream, fetchImpl, summarizeCall: null,
    carriers: createCarriers({ overrides: { twilio } }), now: clock, env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const port = svc.server.address().port;
  const base = "http://127.0.0.1:" + port;
  const { telephony, webhooks } = svc.platform;
  t.after(async () => { await svc.close(); await store.close(); });

  function browser() {
    let cookie = "";
    return async (method, url, body) => {
      const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      let data = null; try { data = await r.json(); } catch (_) {}
      return { status: r.status, data };
    };
  }
  const api = async (key, method, url, body, headers = {}) => {
    const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    let data = null; try { data = await r.json(); } catch (_) {}
    return { status: r.status, data };
  };
  async function hook(pathQ, params) {
    const sig = twilio.signature("tok", "https://phone.test" + pathQ, params);
    const r = await fetch(base + pathQ, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Twilio-Signature": sig }, body: new URLSearchParams(params).toString() });
    return { status: r.status, text: await r.text() };
  }
  const streamParams = (x) => Object.fromEntries([...x.matchAll(/<Parameter name="([^"]+)" value="([^"]+)"\/>/g)].map((m) => [m[1], m[2]]));
  async function openStream(params) {
    const ws = new WebSocket("ws://127.0.0.1:" + port + "/twilio/stream");
    await new Promise((r, j) => { ws.once("open", r); ws.once("error", j); });
    ws.send(JSON.stringify({ event: "start", streamSid: "MZ1", start: { streamSid: "MZ1", customParameters: params } }));
    return ws;
  }
  const verify = (secret, d) => "v1=" + crypto.createHmac("sha256", secret).update(d.headers["x-platform-timestamp"] + "." + d.raw).digest("hex") === d.headers["x-platform-signature"];

  // ---- schools, admins, agents, numbers ----
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Core " + tag, crm_school_id: "core-int-" + tag, timezone: "America/New_York", features: { phone_calls: true, crm_actions: true, outbound_campaigns: true, platform_api: true } });
  const O = await store.platform.createSchool({ name: "Other " + tag, crm_school_id: "other-int-" + tag, features: { phone_calls: true, crm_actions: true, platform_api: true } });
  const mk = async (sid, email) => { const u = await store.school.addMember(sid, { email, role: "school_admin" }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  await mk(S.id, `ia-${tag}@example.com`); await mk(O.id, `io-${tag}@example.com`);
  const sup = await store.platform.addSuperAdmin({ email: `isup-${tag}@example.com`, name: "Super" });
  await store.users.setPassword(sup.id, hashPassword(pw));
  const asA = browser(), asO = browser(), asSup = browser();
  await asA("POST", "/platform/api/auth/login", { email: `ia-${tag}@example.com`, password: pw });
  await asO("POST", "/platform/api/auth/login", { email: `io-${tag}@example.com`, password: pw });
  await asSup("POST", "/platform/api/auth/login", { email: `isup-${tag}@example.com`, password: pw });
  const P = `/platform/api/schools/${S.id}`, PO = `/platform/api/schools/${O.id}`;
  const sales = (await asA("POST", `${P}/agents`, { template: "sales", name: "Sales" })).data.agent;
  await asA("PATCH", `${P}/agents/${sales.id}`, { tools: { lookup: true, book: true, update: false, transfer: false, take_message: true }, greeting: "Thanks for calling {{school_name}}!", working_hours: null });
  const line = (await asA("POST", `${P}/phone-numbers`, { e164: num(1), label: "Main", agent_id: sales.id })).data.number;

  // CRM: sandbox mode + one known student. Webhook on all events.
  assert.equal((await asA("PUT", `${P}/integrations/crm`, { mode: "sandbox" })).status, 200);
  assert.equal((await asA("PUT", `${P}/integrations/crm`, { auth_secret_ref: "TWILIO_AUTH_TOKEN" })).status, 403, "schools can't point at platform secrets");
  assert.equal((await asA("POST", `${P}/integrations/crm/test`)).data.ok, true);
  await asA("POST", `${P}/integrations/crm/sandbox`, { name: "Ana Lopez", phone: "(555) 010-1234", email: "ana@example.com" });
  const wh = await asA("POST", `${P}/integrations/webhooks`, { url: hookUrl, events: ["call.started", "call.ended", "booking.created", "message.taken", "needs_attention"] });
  assert.equal(wh.status, 201);
  assert.match(wh.data.secret, /^whsec_/, "secret shown once on creation");
  const secret = wh.data.secret;
  assert.equal((await asA("GET", `${P}/integrations/webhooks/${wh.data.webhook.id}/secret`)).data.secret, secret, "stored encrypted, readable by the school admin");
  assert.equal((await asO("GET", `${P}/integrations/webhooks`)).status, 403, "other school can't see our webhooks");

  let callId, up, streamWs;
  await t.test("1. inbound caller found in the CRM, greeted by name", async () => {
    const r = await hook("/twilio/voice", { CallSid: "CAint" + tag, From: "+15550101234", To: num(1) });
    const p = streamParams(r.text);
    callId = p.call;
    const n0 = ups.length;
    streamWs = await openStream(p);
    up = await until(() => ups.length > n0 && ups[ups.length - 1]);
    const cfg = (await until(() => up.sent.find((m) => m.type === "session.update"))).session;
    assert.match(cfg.instructions, /already in the CRM: Ana Lopez \(student/);
    assert.match(cfg.instructions, /read the details back and get a clear yes/);
    const names = cfg.tools.map((x) => x.name);
    for (const n of ["find_student_or_lead", "check_availability", "book_lesson_or_class", "move_lesson", "cancel_lesson", "create_lead"]) assert.ok(names.includes(n), n);
    assert.ok(!names.includes("update_record"), "update permission is off");
    const hello = up.sent.find((m) => m.type === "response.create").response.instructions;
    assert.match(hello, /Thanks for calling Core [0-9a-f]+!/);
    assert.match(hello, /greet them by name, for example "Hi Ana!"/);
    const d = (await asA("GET", `${P}/calls/${callId}`)).data;
    assert.equal(d.call.caller_name, "Ana Lopez");
    assert.ok(d.actions.some((a) => a.kind === "crm" && a.name === "caller_lookup" && a.output.found === true));
    // call.started webhook is queued and delivered, signed.
    const started = await until(async () => { await webhooks.tick(); return received.find((x) => x.headers["x-platform-event"] === "call.started" && JSON.parse(x.raw).data.call.id === callId); });
    assert.ok(verify(secret, started), "signature checks out");
    assert.equal(JSON.parse(started.raw).data.call.caller.name, "Ana Lopez");
  });

  await t.test("2. booking needs a read-back and a yes; then writes to the CRM, logs, fires booking.created", async () => {
    const out = (cid) => until(() => { const m = up.sent.find((x) => x.type === "conversation.item.create" && x.item.call_id === cid); return m && JSON.parse(m.item.output); });
    up.event({ type: "response.function_call_arguments.done", call_id: "a1", name: "check_availability", arguments: JSON.stringify({ date: "2026-12-07" }) });
    const slots = (await out("a1")).slots;
    assert.ok(slots.length > 0);
    const slot = slots[0];
    const args = { person_id: (await asA("GET", `${P}/calls/${callId}`)).data.actions.find((a) => a.name === "caller_lookup").output.id, start: slot.start, location: slot.location, lesson_type: "road test prep" };

    up.event({ type: "response.function_call_arguments.done", call_id: "b1", name: "book_lesson_or_class", arguments: JSON.stringify({ ...args, confirmed: true }) });
    const first = await out("b1");
    assert.equal(first.status, "confirm_first", "even confirmed:true is refused before any read-back");
    assert.match(first.read_back, /Book road test prep on Monday, December 7 at 9 AM at Main office/);

    up.event({ type: "response.function_call_arguments.done", call_id: "b2", name: "book_lesson_or_class", arguments: JSON.stringify({ ...args, confirmed: true }) });
    assert.equal((await out("b2")).status, "not_confirmed", "no yes from the caller yet");
    up.event({ type: "response.function_call_arguments.done", call_id: "b2x", name: "book_lesson_or_class", arguments: JSON.stringify({ ...args, confirmed: false }) });
    await out("b2x");
    up.event({ type: "conversation.item.input_audio_transcription.completed", transcript: "No wait, actually." });
    up.event({ type: "response.function_call_arguments.done", call_id: "b3", name: "book_lesson_or_class", arguments: JSON.stringify({ ...args, confirmed: true }) });
    assert.equal((await out("b3")).status, "not_confirmed", "a no is not a yes");

    up.event({ type: "response.function_call_arguments.done", call_id: "b4", name: "book_lesson_or_class", arguments: JSON.stringify({ ...args, confirmed: false }) });
    await out("b4");
    up.event({ type: "conversation.item.input_audio_transcription.completed", transcript: "Yes, that's right." });
    up.event({ type: "response.function_call_arguments.done", call_id: "b5", name: "book_lesson_or_class", arguments: JSON.stringify({ ...args, confirmed: true }) });
    const booked = await out("b5");
    assert.equal(booked.ok, true);
    assert.equal(booked.lesson.start, slot.start);

    const sandbox = (await asA("GET", `${P}/integrations/crm/sandbox`)).data.records;
    assert.ok(sandbox.some((x) => x.type === "lesson" && x.start === slot.start && x.person_name === "Ana Lopez"), "the lesson is in the CRM");
    const acts = (await asA("GET", `${P}/calls/${callId}`)).data.actions.filter((a) => a.kind === "crm" && a.name === "book_lesson_or_class");
    assert.deepEqual(acts.map((a) => [a.output.step || (a.output.ok ? "booked" : "error"), a.ok]),
      [["read_back", true], ["blocked", false], ["read_back", true], ["blocked", false], ["read_back", true], ["booked", true]], "every attempt is logged");

    // Slot is now taken.
    up.event({ type: "response.function_call_arguments.done", call_id: "a2", name: "check_availability", arguments: JSON.stringify({ date: "2026-12-07", location: slot.location }) });
    assert.ok(!(await out("a2")).slots.some((s) => s.start === slot.start));

    const b = await until(async () => { await webhooks.tick(); return received.find((x) => x.headers["x-platform-event"] === "booking.created" && JSON.parse(x.raw).data.call_id === callId); });
    assert.ok(verify(secret, b));
    assert.equal(JSON.parse(b.raw).data.lesson.start, slot.start);
    streamWs.close();
    await until(async () => (await asA("GET", `${P}/calls/${callId}`)).data.call.ended_at);
  });

  await t.test("3. Platform API v1: scopes, isolation, outbound call, signed call.ended with retry", async () => {
    const mkKey = async (as, PP, scopes, name = "CRM") => (await as("POST", `${PP}/integrations/api-keys`, { name, scopes })).data;
    const full = await mkKey(asA, P, ["calls:read", "calls:write", "agents:read", "campaigns:write", "knowledge:write"]);
    assert.match(full.key, /^sk_live_[0-9A-Za-z]{40}$/);
    assert.equal(full.apiKey.key_prefix, full.key.slice(0, 14));
    const listed = (await asA("GET", `${P}/integrations/api-keys`)).data.keys;
    assert.ok(listed.every((k) => !("key_hash" in k) && !("key" in k)), "only the prefix is ever shown again");
    const readOnly = (await mkKey(asA, P, ["calls:read"])).key;
    const other = (await mkKey(asO, PO, ["calls:read", "calls:write", "agents:read"])).key;
    assert.equal((await asA("POST", `${P}/integrations/api-keys`, { name: "x", scopes: ["schools:write"] })).status, 403, "only platform admins create school-creating keys");

    assert.equal((await api(null, "GET", "/v1/calls")).status, 401);
    assert.equal((await api("sk_live_" + "x".repeat(40), "GET", "/v1/calls")).status, 401);
    assert.equal((await api(readOnly, "POST", "/v1/calls", { agent_id: sales.id, from_number_id: line.id, to: "+15557770001" })).status, 403, "calls:read can't start calls");
    assert.equal((await api(other, "POST", "/v1/calls", { agent_id: sales.id, from_number_id: line.id, to: "+15557770001" })).status, 400, "other school can't use our agent or number");
    assert.equal((await api(other, "GET", "/v1/calls/" + callId)).status, 404, "other school can't read our call");
    assert.ok(!(await api(other, "GET", "/v1/calls")).data.calls.some((c) => c.id === callId));
    assert.ok((await api(full.key, "GET", "/v1/agents")).data.agents.some((a) => a.id === sales.id));
    assert.ok(!(await api(other, "GET", "/v1/agents")).data.agents.some((a) => a.id === sales.id));
    assert.equal((await api(full.key, "POST", "/v1/schools", { name: "Nope" })).status, 403, "school keys can't create schools");

    // Platform key (super admin) creates a school.
    const platformKey = (await asSup("POST", `${P}/integrations/api-keys`, { name: "Platform", scopes: ["schools:write"] })).data;
    assert.equal(platformKey.apiKey.school_id, null);
    const ns = await api(platformKey.key, "POST", "/v1/schools", { name: "API School " + tag, crm_school_id: "api-" + tag });
    assert.equal(ns.status, 201);
    assert.equal((await api(platformKey.key, "POST", "/v1/schools", { name: "Dup", crm_school_id: "api-" + tag })).status, 409);

    // Start a call.
    const t0 = twilioCalls.length;
    const started = await api(full.key, "POST", "/v1/calls", { agent_id: sales.id, from_number_id: line.id, to: "+1 (555) 777-0001" });
    assert.equal(started.status, 201);
    assert.equal(twilioCalls[t0].body.To, "+15557770001");
    assert.equal(twilioCalls[t0].body.From, num(1));
    const c = started.data.call;
    assert.equal(c.status, "queued");

    // The call is answered and ends; the receiver fails once, then succeeds.
    const q = twilioCalls[t0].body.StatusCallback.replace("https://phone.test", "");
    await hook(twilioCalls[t0].body.Url.replace("https://phone.test", ""), { CallSid: "CA" + tag + "i" + sidN, AnsweredBy: "human" });
    await webhooks.tick();                           // flush earlier events (the inbound call's call.ended)
    failNext = 1;
    const before = received.length;
    await hook(q, { CallSid: "CA" + tag + "i" + sidN, CallStatus: "completed", CallDuration: "30" });
    await webhooks.tick();
    const first = await until(() => received.slice(before).find((x) => x.headers["x-platform-event"] === "call.ended" && JSON.parse(x.raw).data.call.id === c.id));
    const deliveryId = first.headers["x-platform-delivery"];
    let dels = (await asA("GET", `${P}/integrations/webhooks/${wh.data.webhook.id}/deliveries`)).data.deliveries;
    const d1 = dels.find((x) => x.id === deliveryId);
    assert.equal(d1.status, "pending"); assert.equal(d1.attempts, 1); assert.equal(d1.last_status, 500);
    assert.ok(new Date(d1.next_retry_at) - Date.now() > 25000, "back-off before the retry");

    await webhooks.tick();
    assert.equal(received.filter((x) => x.headers["x-platform-delivery"] === deliveryId).length, 1, "not retried early");
    offset = 31000;                                  // 31 seconds later
    await webhooks.tick();
    const retries = received.filter((x) => x.headers["x-platform-delivery"] === deliveryId);
    assert.equal(retries.length, 2, "retried once");
    assert.ok(verify(secret, retries[1]), "retry is signed with a fresh timestamp");
    assert.equal(retries[0].raw, retries[1].raw, "same body, same delivery id");
    const ended = JSON.parse(retries[1].raw);
    assert.equal(ended.event, "call.ended"); assert.equal(ended.data.call.id, c.id); assert.equal(ended.id, deliveryId);
    dels = (await asA("GET", `${P}/integrations/webhooks/${wh.data.webhook.id}/deliveries`)).data.deliveries;
    const d2 = dels.find((x) => x.id === deliveryId);
    assert.equal(d2.status, "succeeded"); assert.equal(d2.attempts, 2);
    assert.deepEqual(d2.attempt_log.map((a) => a.status), [500, 200]);
    offset = 0;

    const got = await api(full.key, "GET", "/v1/calls/" + c.id);
    assert.equal(got.status, 200); assert.equal(got.data.call.status, "completed");
    assert.equal((await api(full.key, "GET", "/v1/calls?date=" + new Date().toISOString().slice(0, 10) + "&agent_id=" + sales.id)).data.calls.length >= 2, true);

    // Send Test Event + revoke.
    const test = await asA("POST", `${P}/integrations/webhooks/${wh.data.webhook.id}/test`, { event: "booking.created" });
    assert.equal(test.data.ok, true);
    const tst = received.find((x) => x.headers["x-platform-delivery"] === test.data.delivery_id);
    assert.ok(verify(secret, tst)); assert.equal(JSON.parse(tst.raw).data.test, true);
    await asA("DELETE", `${P}/integrations/api-keys/${full.apiKey.id}`);
    assert.equal((await api(full.key, "GET", "/v1/calls")).status, 401, "revoked key stops working");

    // OpenAPI + Postman are served.
    const spec = await (await fetch(base + "/platform/api/openapi.json")).json();
    assert.equal(spec.openapi, "3.1.0"); assert.ok(spec.webhooks["call.ended"]); assert.ok(spec.paths["/v1/calls"].post);
    const pm = await (await fetch(base + "/platform/api/postman.json")).json();
    assert.ok(pm.item.some((g) => g.name === "Calls"));
  });
});
