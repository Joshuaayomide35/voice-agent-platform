"use strict";
// Agent global settings (versioned), post-call extraction, memory, redaction,
// and Twilio number search / buy & attach with clear errors.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-settings.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-settings-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = process.env.LOG_LEVEL || "error";
process.env.TELEPHONY_PUBLIC_URL = "https://voice.example.test";
process.env.TELEPHONY_SECRET = "test-secret";

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { hashPassword } = require("../src/admin");
const { finalizeCall } = require("../src/platform/telephony/finalize");
const { redact, cleanSettings, vadFor } = require("../src/platform/agent-settings");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(3).toString("hex");

test("platform: agent settings, extraction, Twilio buy & attach", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const twilio = { calls: [], reply: null };
  const openai = [];
  const fetchImpl = async (url, opts = {}) => {
    const u = String(url);
    if (u.startsWith("https://api.twilio.com/")) {
      twilio.calls.push({ url: u, method: opts.method || "GET", body: opts.body ? Object.fromEntries(new URLSearchParams(String(opts.body))) : null });
      if (twilio.reply) { const r = twilio.reply(u, opts); if (r) return new Response(JSON.stringify(r.body), { status: r.status }); }
      if (/\/AvailablePhoneNumbers\/US\/TollFree\.json/.test(u)) return new Response(JSON.stringify({ available_phone_numbers: [{ phone_number: "+18885550101", friendly_name: "(888) 555-0101", capabilities: { SMS: true } }] }), { status: 200 });
      if (/\/AvailablePhoneNumbers\/US\/Local\.json/.test(u)) return new Response(JSON.stringify({ available_phone_numbers: [{ phone_number: "+16505550123", friendly_name: "(650) 555-0123", locality: "Palo Alto", region: "CA", capabilities: { SMS: true } }] }), { status: 200 });
      if (/\/IncomingPhoneNumbers\.json$/.test(u) && opts.method === "POST") return new Response(JSON.stringify({ sid: "PN" + tag, phone_number: twilio.calls.at(-1).body.PhoneNumber }), { status: 201 });
      if (/\/Accounts\/AC[^/]+\.json$/.test(u)) return new Response(JSON.stringify({ friendly_name: "Danubenet", status: "active", type: "Trial" }), { status: 200 });
      return new Response("{}", { status: 404 });
    }
    if (u === "https://api.openai.com/v1/realtime/client_secrets") { openai.push(JSON.parse(opts.body)); return new Response(JSON.stringify({ value: "ek_x", expires_at: 1 }), { status: 200 }); }
    return new Response("{}", { status: 404 });
  };
  process.env.TWILIO_ACCOUNT_SID = "AC" + "1".repeat(32);
  process.env.TWILIO_AUTH_TOKEN = "tok";
  process.env.OPENAI_API_KEY = "sk-test";
  const store = createStore({ connectionString: DB });
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, fetchImpl, summarizeCall: null,
    env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { delete process.env.TWILIO_ACCOUNT_SID; delete process.env.TWILIO_AUTH_TOKEN; delete process.env.OPENAI_API_KEY; await svc.close(); await store.close(); });

  function browser() {
    let cookie = "";
    return async function call(method, url, body) {
      const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch (_) {}
      return { status: r.status, data };
    };
  }
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Settings School " + tag, crm_school_id: "set-" + tag, timezone: "UTC", features: { phone_calls: true } });
  const admin = await store.school.addMember(S.id, { email: `set-a-${tag}@example.com`, name: "Admin", role: "school_admin" });
  await store.users.setPassword(admin.id, hashPassword(pw));
  const sup = await store.platform.addSuperAdmin({ email: `set-s-${tag}@example.com`, name: "Super" });
  await store.users.setPassword(sup.id, hashPassword(pw));
  const asA = browser(), asS = browser();
  await asA("POST", "/platform/api/auth/login", { email: admin.email, password: pw });
  await asS("POST", "/platform/api/auth/login", { email: sup.email, password: pw });
  const AG = `/platform/api/schools/${S.id}/agents`;

  let agent;
  await t.test("(a) global settings are versioned, validated, and reach the session", async () => {
    agent = (await asA("POST", AG, { template: "blank", mode: "flow", name: "Settings " + tag })).data.agent;
    assert.deepEqual(agent.settings, {});
    const settings = {
      transition_mode: "rigid",
      speech: { responsiveness: 1, interruption: 1, background: "office" },
      transcription: { keywords: "Danubenet, road test, learner's permit" },
      call: { silence_timeout_sec: 45, voicemail_detection: false },
      security: { pii_redaction: true, opt_out: true },
      extraction: [{ name: "Student Age", type: "number", description: "Age of the student" }, { name: "has_permit", type: "boolean" }],
      memory: { enabled: true, days: 60 },
      webhook: { url: "https://hooks.example.test/agent", events: ["call.ended", "nope"] },
    };
    const r = await asA("PATCH", `${AG}/${agent.id}`, { settings });
    assert.equal(r.status, 200); assert.equal(r.data.agent.version, 2);
    const s = r.data.agent.settings;
    assert.equal(s.transition_mode, "rigid");
    assert.deepEqual(s.transcription.keywords, ["Danubenet", "road test", "learner's permit"]);
    assert.deepEqual(s.extraction.map((f) => f.name), ["student_age", "has_permit"]);
    assert.deepEqual(s.webhook.events, ["call.ended"]);
    assert.equal((await asA("PATCH", `${AG}/${agent.id}`, { settings: s })).data.changed, false, "same settings, no new version");
    assert.equal((await asA("PATCH", `${AG}/${agent.id}`, { settings: { ...s, webhook: { url: "http://insecure.example.test" } } })).status, 400);
    assert.equal((await asA("PATCH", `${AG}/${agent.id}`, { settings: { ...s, extraction: [{ name: "a" }, { name: "A" }] } })).status, 400);

    // Rollback restores the older settings and never changes the agent type.
    const rb = await asA("POST", `${AG}/${agent.id}/versions/1/restore`);
    assert.deepEqual(rb.data.agent.settings, {}); assert.equal(rb.data.agent.mode, "flow");
    await asA("PATCH", `${AG}/${agent.id}`, { settings: s });
    const audit = await store.pool.query("SELECT count(*)::int AS n FROM platform.audit_log WHERE school_id = $1 AND action = 'agent.updated' AND target_id = $2", [S.id, agent.id]);
    assert.ok(audit.rows[0].n >= 2);

    // Web call session: sliders, boosted terms, rigid flow, opt-out rule.
    await asA("POST", `${AG}/${agent.id}/web-call`);
    const sess = openai.at(-1).session;
    assert.deepEqual(sess.audio.input.turn_detection, { type: "server_vad", threshold: 0.3, silence_duration_ms: 250, prefix_padding_ms: 300 });
    assert.match(sess.audio.input.transcription.prompt, /road test/);
    assert.match(sess.instructions, /Rigid mode/);
    assert.match(sess.instructions, /opt_out/);
    assert.equal(vadFor({ settings: {} }).silence_duration_ms, 625);
    // Agent webhook secret is stable per agent.
    const w1 = (await asA("GET", `${AG}/${agent.id}/webhook-secret`)).data.secret;
    assert.match(w1, /^whsec_[0-9a-f]{40}$/);
    assert.equal((await asA("GET", `${AG}/${agent.id}/webhook-secret`)).data.secret, w1);
  });

  await t.test("(b) post-call extraction, memory lookups and redaction", async () => {
    const tel = svc.platform.telephony.tel;
    const fields = cleanSettings({ extraction: [{ name: "student_age", type: "number" }, { name: "has_permit", type: "boolean" }, { name: "package", type: "enum", options: ["basic", "premium"] }] }).extraction;
    const c = await tel.calls.create(S.id, { direction: "inbound", from_number: "+15550001234", agent_id: agent.id, agent_name: agent.name, status: "in_progress" });
    await tel.calls.update(S.id, c.id, { answered_at: new Date(Date.now() - 60000) });
    await tel.calls.addMessage(S.id, c.id, { role: "user", content: "My son is 16 and has his permit, we want premium." });
    let gotFields = null;
    const done = await finalizeCall({ tel, schoolId: S.id, callId: c.id, summarizeCall: async (m, a, f) => { gotFields = f; return { summary: "Parent asked about premium lessons.", mood: "happy", outcome: "info_given", extracted: { student_age: 16, has_permit: true, package: "premium" } }; }, fields });
    assert.deepEqual(gotFields.map((f) => f.name), ["student_age", "has_permit", "package"]);
    assert.deepEqual(done.extracted, { student_age: 16, has_permit: true, package: "premium" });
    const mem = await tel.calls.recentFor(S.id, "+15550001234", { days: 30 });
    assert.equal(mem[0].summary, "Parent asked about premium lessons.");
    assert.equal((await tel.calls.recentFor(S.id, "+15550001234", { excludeId: c.id })).length, 0);
    assert.equal(redact("card 4111 1111 1111 1111 ok"), "card [card number] ok");
    assert.equal(redact("ssn 123-45-6789"), "ssn [id number]");
  });

  await t.test("(c) Twilio: search, buy & attach in one step, clear errors, connection test", async () => {
    const P = `/platform/api/schools/${S.id}/phone-numbers`;
    const tf = await asA("GET", `${P}/available?country=US&type=TollFree&area_code=650`);
    assert.equal(tf.status, 200);
    assert.equal(tf.data.numbers[0].e164, "+18885550101");
    assert.ok(twilio.calls.at(-1).url.includes("/AvailablePhoneNumbers/US/TollFree.json"));
    assert.ok(!twilio.calls.at(-1).url.includes("AreaCode"), "toll-free search ignores area code");
    const loc = await asA("GET", `${P}/available?country=US&type=Local&area_code=650`);
    assert.equal(loc.data.numbers[0].locality, "Palo Alto, CA");
    assert.ok(twilio.calls.at(-1).url.includes("AreaCode=650"));

    const mine = "+1650" + String(1000000 + (parseInt(tag, 16) % 8999999)).slice(0, 7);
    const bought = await asA("POST", `${P}/buy`, { e164: mine, agent_id: agent.id, label: "Main", confirm: true });
    assert.equal(bought.status, 201);
    assert.equal(bought.data.number.agent_id, agent.id, "attached to the agent");
    const buyCall = twilio.calls.find((c) => c.method === "POST" && c.url.endsWith("/IncomingPhoneNumbers.json"));
    assert.equal(buyCall.body.VoiceUrl, "https://voice.example.test/twilio/voice");
    assert.equal(buyCall.body.StatusCallback, "https://voice.example.test/twilio/status");
    const list = (await asA("GET", P)).data.numbers || (await asA("GET", P)).data;
    assert.ok(JSON.stringify(list).includes(mine));

    // Trial account / regulatory bundle errors come back as plain 400 messages.
    twilio.reply = (u, o) => (o.method === "POST" ? { status: 400, body: { code: 21404, message: "Trial accounts are allowed only one Twilio number." } } : null);
    const trial = await asA("POST", `${P}/buy`, { e164: "+16505550199", agent_id: agent.id, confirm: true });
    assert.equal(trial.status, 400); assert.match(trial.data.problems[0], /trial account/);
    twilio.reply = (u, o) => (o.method === "POST" ? { status: 400, body: { code: 21631, message: "Phone Number Requires an Address but the 'AddressSid' parameter was empty." } } : null);
    const reg = await asA("POST", `${P}/buy`, { e164: "+442071234567", confirm: true });
    assert.equal(reg.status, 400); assert.match(reg.data.problems[0], /regulatory bundle/);
    twilio.reply = null;

    // Platform Settings > Telephony: only platform admins; SID masked; live test.
    assert.equal((await asA("GET", "/platform/api/admin/telephony")).status, 403);
    const info = (await asS("GET", "/platform/api/admin/telephony")).data;
    assert.equal(info.configured, true);
    assert.equal(info.account_sid, "AC11••••••••1111");
    assert.ok(!JSON.stringify(info).includes("tok"));
    const tst = (await asS("POST", "/platform/api/admin/telephony/test")).data;
    assert.equal(tst.ok, true); assert.equal(tst.account.type, "Trial");
    twilio.reply = (u) => (/\/Accounts\/AC[^/]+\.json$/.test(u) ? { status: 401, body: { code: 20003, message: "Authenticate" } } : null);
    const bad = (await asS("POST", "/platform/api/admin/telephony/test")).data;
    assert.equal(bad.ok, false); assert.match(bad.problems[0], /rejected the Account SID/);
    twilio.reply = null;
  });
});
