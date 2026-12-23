"use strict";
// Milestone 2: call logs to the DSS CRM, and prepaid minutes.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-m2.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
test("milestone 2: CRM call logs and prepaid minutes", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "m2-"));
  fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
  fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky. {{school_name}}");
  process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
  process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
  process.env.ENV_FILE = path.join(tmp, "none.env");
  process.env.ADMIN_COOKIE_SECURE = "0";
  process.env.LOG_LEVEL = "error";
  process.env.RESEND_API_KEY = "re_test_only";              // an email service is set up; sending is caught below
  process.env.PLATFORM_ENCRYPTION_KEY = process.env.PLATFORM_ENCRYPTION_KEY || "m2-test-key";
  t.after(() => { delete process.env.RESEND_API_KEY; });
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { hashPassword } = require("../src/admin");
  const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
  const tag = crypto.randomBytes(4).toString("hex");
  const store = createStore({ connectionString: DB });
  const mails = [];
  const TW_SID = "AC" + "1".repeat(32), TW_TOKEN = "a".repeat(32);
  const crmPosts = [];
  const aiCalls = [];
  process.env.OPENAI_API_KEY = "sk-test-only";
  t.after(() => { delete process.env.OPENAI_API_KEY; });
  let crmStatus = 200;
  const fetchImpl = async (url, opts = {}) => {
    if (String(url).includes("api.resend.com")) { mails.push(JSON.parse(opts.body)); return new Response('{"id":"x"}', { status: 200 }); }
    if (String(url).startsWith("https://crm.example.com/")) { crmPosts.push({ url: String(url), headers: opts.headers, body: opts.body }); return new Response("ok", { status: crmStatus }); }
    if (String(url).startsWith("https://api.twilio.com/2010-04-01/Accounts/AC")) {
      const ok = (opts.headers || {}).Authorization === "Basic " + Buffer.from(TW_SID + ":" + TW_TOKEN).toString("base64");
      return ok ? new Response(JSON.stringify({ friendly_name: "DSS Twilio", type: "Full", status: "active" }), { status: 200 }) : new Response(JSON.stringify({ code: 20003 }), { status: 401 });
    }
    if (String(url) === "https://api.openai.com/v1/chat/completions") { aiCalls.push(JSON.parse(opts.body)); return new Response(JSON.stringify({ choices: [{ message: { content: "A lesson costs $50." } }] }), { status: 200 }); }
    if (String(url) === "https://api.openai.com/v1/realtime/client_secrets") { aiCalls.push(JSON.parse(opts.body)); return new Response(JSON.stringify({ value: "ek_test", expires_at: 1 }), { status: 200 }); }
    return new Response("{}", { status: 200 });
  };
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, fetchImpl, summarizeCall: null, env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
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
  const pw = "correct-horse-battery";
  const sup = await store.platform.addSuperAdmin({ email: `fsup-${tag}@example.com`, name: "Super" }); await store.users.setPassword(sup.id, hashPassword(pw));
  const asSuper = browser();
  assert.strictEqual((await asSuper("POST", "/platform/api/auth/login", { email: `fsup-${tag}@example.com`, password: pw })).status, 200);


  const sch = await store.platform.createSchool({ name: "Lane " + tag, crm_school_id: "m2-" + tag, timezone: "America/Chicago", features: { phone_calls: true, web_assistant: true, website_agent: true, knowledge_upload: false } });
  const sid = sch.id;
  const adminPw = "school-admin-pass-1";
  const adm = await store.school.addMember(sid, { email: `m2a-${tag}@example.com`, name: "Pat", role: "school_admin" });
  await store.users.setPassword(adm.id, hashPassword(adminPw));
  await store.pool.query("UPDATE platform.users SET status = 'active' WHERE id = $1", [adm.id]);
  const asOwner = browser();
  assert.strictEqual((await asOwner("POST", "/platform/api/auth/login", { email: `m2a-${tag}@example.com`, password: adminPw })).status, 200);
  const tel = svc.platform.telephony.tel;
  const agent = (await asSuper("POST", `/platform/api/schools/${sid}/agents`, { name: "Front desk", template: "blank" })).data.agent;
  async function finishCall(seconds, extra = {}) {
    const row = await tel.calls.create(sid, { agent_id: agent.id, agent_name: agent.name, channel: "phone", direction: "inbound", provider: "openai", status: "in_progress", from_number: "+15550001111", to_number: "+15550002222", ...extra });
    const started = new Date(Date.now() - seconds * 1000);
    await tel.calls.update(sid, row.id, { answered_at: started.toISOString() });
    await tel.calls.addMessage(sid, row.id, { role: "agent", content: "Hi, Front desk here.", agent_name: agent.name });
    await tel.calls.addMessage(sid, row.id, { role: "user", content: "How much is a lesson?" });
    return svc.platform.telephony.finalize(await tel.calls.get(sid, row.id), { status: "completed", endReason: "caller_hung_up", endedAt: new Date(started.getTime() + seconds * 1000) });
  }
  const CL = "/platform/api/admin/crm-logs";

  // ---------- CRM call logs ----------
  assert.strictEqual((await asOwner("GET", CL)).status, 403, "school admins can't see the platform CRM settings");
  let r = await asSuper("PUT", CL, { url: "http://crm.example.com/x", enabled: true });
  assert.strictEqual(r.status, 400); assert.match(r.data.problems[0], /https/);
  r = await asSuper("PUT", CL, { enabled: true });
  assert.strictEqual(r.status, 400, "needs an address first");
  r = await asSuper("PUT", CL, { url: "https://crm.example.com/voice/call-logs", enabled: true, include_transcript: true });
  assert.strictEqual(r.status, 200, JSON.stringify(r.data));
  const secret = r.data.secret;
  assert.match(secret, /^whsec_/, "the signing secret is shown once");
  assert.strictEqual(r.data.settings.ready, true);
  const again = (await asSuper("GET", CL)).data;
  assert.ok(!JSON.stringify(again).includes(secret), "the secret is never shown again");
  assert.strictEqual(again.settings.secret_hint, secret.slice(-4));

  const test1 = await asSuper("POST", `${CL}/test`, {});
  assert.strictEqual(test1.status, 200); assert.strictEqual(test1.data.ok, true);
  const tp = crmPosts.pop();
  assert.strictEqual(tp.headers["X-DSS-Event"], "call.log");
  const { sign } = require("../src/platform/crm-logs");
  assert.strictEqual(tp.headers["X-DSS-Signature"], sign(secret, tp.headers["X-DSS-Timestamp"], tp.body), "signed with the secret");
  assert.strictEqual(JSON.parse(tp.body).test, true);

  const done = await finishCall(90);
  assert.ok(done);
  assert.strictEqual(await svc.platform.crmLogs.tick(), 1);
  const post = JSON.parse(crmPosts.pop().body);
  assert.strictEqual(post.event, "call.log");
  assert.strictEqual(post.school.crm_school_id, "m2-" + tag, "the CRM knows which school");
  assert.strictEqual(post.call.id, done.id);
  assert.strictEqual(post.call.duration_sec, 90);
  assert.ok(post.call.cost.total_usd > 0, "cost included");
  assert.deepStrictEqual(post.transcript.map((x) => x.speaker), ["agent", "caller"]);
  // the same call is never queued twice
  assert.strictEqual(await svc.platform.crmLogs.queue(done), false);

  // the CRM is down: retried, then shown as waiting; Retry works
  crmStatus = 500;
  const done2 = await finishCall(30);
  assert.strictEqual(await svc.platform.crmLogs.tick(), 1);
  let list = (await asSuper("GET", CL)).data;
  const failedOne = list.deliveries.find((d) => d.call_id === done2.id);
  assert.strictEqual(failedOne.status, "pending"); assert.match(failedOne.last_error, /HTTP 500/);
  crmStatus = 200;
  await asSuper("POST", `${CL}/deliveries/${failedOne.id}/retry`, {});
  assert.strictEqual(await svc.platform.crmLogs.tick(), 1);
  list = (await asSuper("GET", CL)).data;
  assert.strictEqual(list.deliveries.find((d) => d.call_id === done2.id).status, "succeeded");

  // test calls from the editor aren't sent unless asked
  const testCall = await finishCall(20, { is_test: true });
  assert.strictEqual(await svc.platform.crmLogs.queue(testCall), false);
  // switched off: nothing new is queued
  await asSuper("PUT", CL, { enabled: false });
  assert.strictEqual(await svc.platform.crmLogs.queue(await finishCall(10)), false);
  await asSuper("PUT", CL, { enabled: true });
  const bf = await asSuper("POST", `${CL}/backfill`, { days: 1 });
  assert.strictEqual(bf.data.queued, 1, "backfill sends the call missed while it was off");

  // ---------- prepaid minutes ----------
  const MN = `/platform/api/schools/${sid}/minutes`, AMN = `/platform/api/admin/schools/${sid}/minutes`;
  let mn = (await asOwner("GET", MN)).data;
  assert.strictEqual(mn.minutes.enabled, false, "off by default: no limit");
  assert.strictEqual((await asOwner("POST", `${AMN}/top-up`, { minutes: 100 })).status, 403, "schools can't add their own minutes");
  assert.strictEqual((await asSuper("PATCH", AMN, { enabled: true, low_alert: 1 })).status, 200);
  r = await asSuper("POST", `${AMN}/top-up`, { minutes: 3, note: "Starter pack" });
  assert.strictEqual(r.data.minutes.balance, 3);
  assert.strictEqual((await asSuper("POST", `${AMN}/top-up`, { minutes: "abc" })).status, 400);

  await finishCall(90);   // 1.5 minutes
  mn = (await asOwner("GET", MN)).data;
  assert.strictEqual(mn.minutes.balance, 1.5);
  assert.strictEqual(mn.entries[0].kind, "call"); assert.strictEqual(mn.entries[0].minutes, -1.5);
  assert.strictEqual(mn.entries[1].note, "Starter pack");
  assert.strictEqual(mn.used_this_month, 1.5);
  await finishCall(30, { is_test: true });   // test calls are free
  assert.strictEqual((await asOwner("GET", MN)).data.minutes.balance, 1.5);

  const lowMails = mails.length;
  await finishCall(60);   // 0.5 left: under the warning level of 1
  assert.ok(mails.slice(lowMails).some((m) => /running low/.test(m.subject)), "low balance email");
  await finishCall(60);   // -0.5: used up
  mn = (await asOwner("GET", MN)).data;
  assert.strictEqual(mn.minutes.balance, -0.5); assert.strictEqual(mn.minutes.empty, true);
  assert.ok(mails.some((m) => /No call minutes left/.test(m.subject)), "empty email");

  // used up: new calls stop
  const { routeInbound } = require("../src/platform/telephony/routing");
  const e164 = "+1650" + String(3000000 + (parseInt(tag, 16) % 6999999)).slice(0, 7);
  await store.pool.query("INSERT INTO platform.phone_numbers (id, school_id, e164, agent_id) VALUES ($1,$2,$3,$4)", [crypto.randomUUID(), sid, e164, agent.id]);
  const route = await routeInbound({ store, tel, to: e164 });
  assert.strictEqual(route.reason, "no_minutes");
  const sess = await svc.platform.runtime.forSession({ schoolId: "m2-" + tag, audience: "admin" }, {});
  assert.deepStrictEqual(sess, { error: "no_minutes" });
  // topped up: calls work again
  await asSuper("POST", `${AMN}/top-up`, { minutes: 10 });
  assert.strictEqual((await routeInbound({ store, tel, to: e164 })).ok, true);
  const audit = await store.pool.query("SELECT action FROM platform.audit_log WHERE school_id = $1 AND action LIKE 'minutes.%'", [sid]);
  assert.ok(audit.rows.length >= 3, "every change is in the audit log");
  // ---------- agent templates ----------
  const TP = "/platform/api/admin/agent-templates";
  assert.strictEqual((await asOwner("GET", TP)).status, 403, "schools can't manage templates");
  r = await asSuper("POST", TP, { name: "Road test reminders", description: "Calls students before the road test", instructions: "# Role\nYou remind students of {{school_name}} about their road test.", greeting: "Hi from {{school_name}}!", provider: "grok" });
  assert.strictEqual(r.status, 201, JSON.stringify(r.data));
  const tpl1 = r.data.template;
  assert.strictEqual((await asSuper("POST", TP, { name: "Empty" })).status, 400, "needs instructions");
  await asSuper("PATCH", `/platform/api/schools/${sid}/agents/${agent.id}`, { instructions: "You are the front desk of {{school_name}}.", transfer_number: "+15550009999" });
  r = await asSuper("POST", TP, { name: "Lane front desk", from_agent: { school_id: sid, agent_id: agent.id } });
  assert.strictEqual(r.status, 201, JSON.stringify(r.data));
  assert.strictEqual(r.data.template.body.transfer_number, undefined, "school-only settings aren't copied");
  list = (await asOwner("GET", "/platform/api/agent-templates")).data.templates;
  assert.ok(list.some((x) => x.key === tpl1.key && !x.built_in), "schools see the new template");
  assert.ok(list.some((x) => x.key === "sales" && x.built_in));
  r = await asOwner("POST", `/platform/api/schools/${sid}/agents`, { template: tpl1.key, name: "Reminders" });
  assert.strictEqual(r.status, 201, JSON.stringify(r.data));
  assert.strictEqual(r.data.agent.provider, "grok");
  assert.match(r.data.agent.instructions, /road test/);
  await asSuper("PATCH", `${TP}/${tpl1.id}`, { status: "hidden" });
  list = (await asOwner("GET", "/platform/api/agent-templates")).data.templates;
  assert.ok(!list.some((x) => x.key === tpl1.key), "hidden templates aren't offered");
  assert.strictEqual((await asOwner("POST", `/platform/api/schools/${sid}/agents`, { template: tpl1.key })).status, 400);
  assert.strictEqual((await asSuper("DELETE", `${TP}/${tpl1.id}`)).status, 200);

  // ---------- website agent ----------
  const WS = `/platform/api/schools/${sid}/website`;
  let ws = (await asOwner("GET", WS)).data;
  assert.match(ws.widget.public_key, /^wk_/);
  assert.match(ws.script_url, /\/w\/widget\.js$/);
  assert.strictEqual((await asOwner("PUT", WS, { enabled: true })).status, 400, "needs an agent first");
  assert.strictEqual((await asOwner("PUT", WS, { allowed_origins: ["not a site at all"] })).status, 400);
  r = await asOwner("PUT", WS, { enabled: true, agent_id: agent.id, allowed_origins: ["www.lane-driving.com", "https://lane-driving.com/prices"] });
  assert.strictEqual(r.status, 200, JSON.stringify(r.data));
  assert.deepStrictEqual(r.data.widget.allowed_origins, ["https://www.lane-driving.com", "https://lane-driving.com"]);
  const key = r.data.widget.public_key;
  const wpub = (pth, body, origin = "https://www.lane-driving.com") => fetch(base + "/w/api" + pth, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", Origin: origin }, body: body ? JSON.stringify(body) : undefined })
    .then(async (x) => ({ status: x.status, data: await x.json().catch(() => null), cors: x.headers.get("access-control-allow-origin") }));
  const js = await fetch(base + "/w/widget.js");
  assert.strictEqual(js.status, 200); assert.match(await js.text(), /DSS Voice website agent/);
  let c = await wpub("/config?key=" + key);
  assert.strictEqual(c.status, 200); assert.strictEqual(c.data.chat, true); assert.strictEqual(c.cors, "https://www.lane-driving.com");
  assert.strictEqual((await wpub("/config?key=" + key, null, "https://copycat.example.com")).status, 403, "other websites are refused");
  assert.strictEqual((await wpub("/config?key=wk_nope")).status, 404);
  c = await wpub("/chat", { key, message: "How much is a lesson?" });
  assert.strictEqual(c.status, 200, JSON.stringify(c.data));
  assert.strictEqual(c.data.reply, "A lesson costs $50.");
  assert.match(aiCalls[aiCalls.length - 1].messages[0].content, /website/);
  const chatId = c.data.chat_id;
  const before = (await store.pool.query("SELECT count(*)::int n FROM platform.calls WHERE school_id = $1 AND channel = 'web' AND NOT is_test", [sid])).rows[0].n;
  await wpub("/chat/end", { key, chat_id: chatId });
  const after = (await store.pool.query("SELECT count(*)::int n FROM platform.calls WHERE school_id = $1 AND channel = 'web' AND NOT is_test", [sid])).rows[0].n;
  assert.strictEqual(after, before + 1, "the chat is saved in Calls");
  c = await wpub("/voice", { key });
  assert.strictEqual(c.status, 200, JSON.stringify(c.data));
  assert.strictEqual(c.data.client_secret, "ek_test");
  assert.match(aiCalls[aiCalls.length - 1].session.instructions, /visitor on the school's website/);
  const minsBefore = (await asOwner("GET", MN)).data.minutes.balance;
  const ve = await wpub(`/voice/${c.data.call_id}/end`, { key, seconds: 3, transcript: [{ role: "user", content: "Hi" }] });
  assert.strictEqual(ve.status, 200);
  const vc = (await store.pool.query("SELECT is_test, caller_name, duration_sec FROM platform.calls WHERE id = $1", [ve.data.call_id])).rows[0];
  assert.strictEqual(vc.is_test, false, "a website call is a real call");
  assert.strictEqual(vc.caller_name, "Website visitor");
  assert.ok((await asOwner("GET", MN)).data.minutes.balance < minsBefore, "website voice uses minutes");
  // the Website agent switch off: nothing works
  await asSuper("PATCH", `/platform/api/admin/schools/${sid}`, { features: { website_agent: false } });
  assert.strictEqual((await wpub("/config?key=" + key)).status, 403);
  assert.strictEqual((await asOwner("PUT", WS, { title: "x" })).status, 403);
  await asSuper("PATCH", `/platform/api/admin/schools/${sid}`, { features: { website_agent: true } });

  // ---------- setup guide ----------
  const SG = `/platform/api/schools/${sid}/setup-guide`;
  const g = (await asOwner("GET", SG)).data;
  const step = (k) => g.steps.find((x) => x.key === k);
  assert.strictEqual(step("agent").done, true);
  assert.strictEqual(step("test").done, true, "test calls were made above");
  assert.strictEqual(step("website").done, true);
  assert.strictEqual(step("knowledge"), undefined, "uploads are off for this school, so the step isn't shown");
  assert.strictEqual(g.total, g.steps.length);
  r = await asOwner("POST", `${SG}/chat`, { messages: [{ role: "user", content: "What should I do next?" }] });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.data.reply, "A lesson costs $50.");
  const sys = aiCalls[aiCalls.length - 1].messages[0].content;
  assert.match(sys, /setup progress/); assert.match(sys, /Website Agent/);
  r = await asOwner("POST", `${SG}/voice`);
  assert.strictEqual(r.status, 200); assert.strictEqual(r.data.client_secret, "ek_test");
  // ---------- Twilio account connected from Platform > Telephony ----------
  const TEL = "/platform/api/admin/telephony";
  assert.strictEqual((await asOwner("POST", `${TEL}/connect`, { account_sid: TW_SID, auth_token: TW_TOKEN })).status, 403, "schools can't change Twilio");
  assert.strictEqual((await asSuper("POST", `${TEL}/connect`, { account_sid: "nope", auth_token: TW_TOKEN })).status, 400);
  const wrong = await asSuper("POST", `${TEL}/connect`, { account_sid: TW_SID, auth_token: "b".repeat(32) });
  assert.strictEqual(wrong.status, 400); assert.match(wrong.data.problems[0], /didn't accept/);
  r = await asSuper("POST", `${TEL}/connect`, { account_sid: TW_SID, auth_token: TW_TOKEN });
  assert.strictEqual(r.status, 200, JSON.stringify(r.data)); assert.strictEqual(r.data.account.friendly_name, "DSS Twilio");
  let tel1 = (await asSuper("GET", TEL)).data;
  assert.strictEqual(tel1.connected_here, true); assert.strictEqual(tel1.configured, true);
  assert.ok(!JSON.stringify(tel1).includes(TW_TOKEN), "the token is never sent back");
  const savedRow = (await store.pool.query("SELECT value FROM platform.platform_settings WHERE key = 'twilio_account'")).rows[0].value;
  assert.ok(!JSON.stringify(savedRow).includes(TW_TOKEN), "the token is stored encrypted");
  assert.strictEqual(svc.platform.telephony.carriers.get("twilio").configured("TWILIO"), true, "calls and numbers use it straight away");
  assert.strictEqual((await asSuper("POST", `${TEL}/disconnect`)).status, 200);
  tel1 = (await asSuper("GET", TEL)).data;
  assert.strictEqual(tel1.connected_here, false);
  assert.strictEqual(tel1.configured, false, "one account only: disconnected means not connected");
  assert.strictEqual(svc.platform.telephony.carriers.get("twilio").configured("TWILIO"), false);
  assert.strictEqual((await asSuper("POST", `${TEL}/connect`, { account_sid: TW_SID, auth_token: TW_TOKEN })).status, 200, "and it connects again");
  assert.strictEqual(svc.platform.telephony.carriers.get("twilio").configured("TWILIO"), true);
});
