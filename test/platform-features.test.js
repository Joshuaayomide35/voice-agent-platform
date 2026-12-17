"use strict";
// School switches really switch things off, and new school admins get their invite by email.
//   node --test test/platform-features.test.js                                (email wording only)
//   TEST_DATABASE_URL=postgres://... node --test test/platform-features.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { accountEmail } = require("../src/platform/notify");

test("invite and reset emails: clear wording, link in the email, never in the log", () => {
  const link = "https://admin.example.com/app/set-password#token=SECRET123";
  const inv = accountEmail({ kind: "invite", link, name: "Mariya", schoolName: "Core Driving School", expiresInHours: 72 });
  assert.strictEqual(inv.subject, "You're invited to Core Driving School on DSS Voice");
  assert.match(inv.text, /Hi Mariya,/);
  assert.match(inv.text, /SECRET123/);
  assert.match(inv.html, /SECRET123/);
  assert.match(inv.html, /#005696/);
  assert.match(inv.text, /72 hours/);
  assert.ok(!/SECRET123/.test(inv.logText), "the log copy never holds the link");
  const reset = accountEmail({ kind: "reset", link, expiresInHours: 2 });
  assert.strictEqual(reset.subject, "Reset your DSS Voice password");
  assert.match(reset.text, /2 hours/);
  assert.ok(!/<script/i.test(accountEmail({ kind: "invite", link, name: "<script>x</script>" }).html), "names are escaped in the HTML");
});

const DB = process.env.TEST_DATABASE_URL;
test("school switches and invite email", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "features-"));
  fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
  fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky. {{school_name}}");
  process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
  process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
  process.env.ENV_FILE = path.join(tmp, "none.env");
  process.env.ADMIN_COOKIE_SECURE = "0";
  process.env.LOG_LEVEL = "error";
  process.env.RESEND_API_KEY = "re_test_only";              // an email service is set up; sending is caught below
  t.after(() => { delete process.env.RESEND_API_KEY; });
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { hashPassword } = require("../src/admin");
  const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
  const tag = crypto.randomBytes(4).toString("hex");
  const store = createStore({ connectionString: DB });
  const mails = [];
  const fetchImpl = async (url, opts = {}) => {
    if (String(url).includes("api.resend.com")) { mails.push(JSON.parse(opts.body)); return new Response('{"id":"x"}', { status: 200 }); }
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

  // ---- create a school with its first admin: the invite goes out by email ----
  const created = await asSuper("POST", "/platform/api/admin/schools", {
    name: "Lane " + tag, crm_school_id: "lane-" + tag, timezone: "America/Chicago",
    features: { web_assistant: true, knowledge_upload: false, phone_calls: false, outbound_campaigns: false, crm_actions: false, platform_api: false },
    admin_email: `owner-${tag}@example.com`, admin_name: "Pat Owner",
  });
  assert.strictEqual(created.status, 201, JSON.stringify(created.data));
  assert.strictEqual(created.data.invite.emailed, true, "the invite was emailed");
  const mail = mails.find((m) => m.to.includes(`owner-${tag}@example.com`));
  assert.ok(mail, "an email went to the new admin");
  assert.strictEqual(mail.subject, `You're invited to Lane ${tag} on DSS Voice`);
  assert.match(mail.html, /set-password#token=/);
  const token = /#token=([A-Za-z0-9_-]+)/.exec(mail.text)[1];
  const logged = await store.pool.query("SELECT kind, status, body FROM platform.notification_log WHERE school_id = $1 AND kind = 'invite'", [created.data.school.id]);
  assert.strictEqual(logged.rows[0].status, "sent");
  assert.ok(!logged.rows[0].body.includes(token), "the log doesn't keep the link");

  // ---- the admin sets a password from the email and signs in to their school only ----
  const asOwner = browser();
  const setPw = await asOwner("POST", "/platform/api/auth/set-password", { token, password: "a-new-strong-pass-1" });
  assert.ok([200, 201].includes(setPw.status), JSON.stringify(setPw.data));
  const me = await asOwner("GET", "/platform/api/auth/me");
  if (me.status !== 200) assert.strictEqual((await asOwner("POST", "/platform/api/auth/login", { email: `owner-${tag}@example.com`, password: "a-new-strong-pass-1" })).status, 200);
  const me2 = await asOwner("GET", "/platform/api/auth/me");
  assert.strictEqual(me2.data.role, "school_admin");
  assert.strictEqual(me2.data.schoolId, created.data.school.id);
  assert.strictEqual(me2.data.school.features.phone_calls, false, "the app gets the switches to hide what's off");

  // ---- switched off: refused with a plain reason ----
  const sid = created.data.school.id, P = `/platform/api/schools/${sid}`;
  const kb = await asOwner("POST", `${P}/knowledge/docs`, { title: "FAQ", content: "# FAQ" });
  assert.strictEqual(kb.status, 403); assert.match(kb.data.problems[0], /Knowledge base uploads is turned off/);
  assert.strictEqual((await asOwner("GET", `${P}/knowledge`)).status, 200, "reading still works");
  const num = await asOwner("POST", `${P}/phone-numbers`, { e164: "+15551230000", source: "byo" });
  assert.strictEqual(num.status, 403); assert.match(num.data.problems[0], /Phone calls are turned off/);
  const crmGet = await asOwner("GET", `${P}/integrations/crm`);
  assert.strictEqual(crmGet.status, 403); assert.match(crmGet.data.problems[0], /CRM actions are turned off/);
  assert.strictEqual((await asOwner("POST", `${P}/integrations/api-keys`, { name: "k", scopes: ["agents:read"] })).status, 403);
  assert.strictEqual((await asOwner("GET", `${P}/integrations/webhooks`)).status, 403);
  const camp = await asOwner("POST", `${P}/campaigns`, { name: "c" });
  assert.strictEqual(camp.status, 403);

  // ---- the platform admin can still do it all in that school, switches off or not ----
  assert.strictEqual((await asSuper("POST", `${P}/knowledge/docs`, { title: "Prices", content: "# Prices" })).status, 201, "platform admin adds knowledge");
  assert.strictEqual((await asSuper("GET", `${P}/integrations/crm`)).status, 200, "platform admin opens the CRM connection");
  assert.strictEqual((await asSuper("POST", `${P}/integrations/api-keys`, { name: "Ops", scopes: ["agents:read"] })).status, 201, "platform admin makes a key");
  const supNum = await asSuper("POST", `${P}/phone-numbers`, { e164: "+15551230000", source: "byo" });
  assert.notStrictEqual(supNum.status, 403, "platform admin isn't blocked by the phone switch: " + JSON.stringify(supNum.data));

  // ---- a number the platform admin set up: the school sees it but can't change it ----
  if (supNum.status === 201) {
    const seen = await asOwner("GET", `${P}/phone-numbers`);
    assert.strictEqual(seen.status, 200);
    assert.ok(seen.data.numbers.some((x) => x.e164 === "+15551230000"), "school admin sees the number");
    assert.strictEqual((await asOwner("PATCH", `${P}/phone-numbers/${supNum.data.number.id}`, { label: "Mine" })).status, 403, "but can't change it");
  }

  // ---- the platform admin turns them on: allowed ----
  assert.strictEqual((await asSuper("PATCH", `/platform/api/admin/schools/${sid}`, { features: { knowledge_upload: true, platform_api: true } })).status, 200);
  const kb2 = await asOwner("POST", `${P}/knowledge/docs`, { title: "FAQ", content: "# FAQ\n\nOpen 9 to 5." });
  assert.ok([200, 201].includes(kb2.status), JSON.stringify(kb2.data));
  const key = await asOwner("POST", `${P}/integrations/api-keys`, { name: "Zapier", scopes: ["agents:read"] });
  assert.strictEqual(key.status, 201, JSON.stringify(key.data));
  const raw = key.data.key || key.data.raw || key.data.secret || (key.data.apiKey && key.data.apiKey.key);
  assert.ok(raw, "got the new key: " + JSON.stringify(Object.keys(key.data)));
  const callApi = () => fetch(base + "/v1/agents", { headers: { Authorization: "Bearer " + raw } }).then((r) => r.status);
  assert.notStrictEqual(await callApi(), 403, "the school's API key works while the API is on");
  // ---- and off again: the key stops working ----
  assert.strictEqual((await asSuper("PATCH", `/platform/api/admin/schools/${sid}`, { features: { platform_api: false } })).status, 200);
  assert.strictEqual(await callApi(), 403, "the key is refused once the API is switched off");

  // ---- built-in assistants off: the CRM's Nicky won't start for this school ----
  assert.strictEqual((await asSuper("PATCH", `/platform/api/admin/schools/${sid}`, { features: { web_assistant: false } })).status, 200);
  const r = await svc.platform.runtime.forSession({ schoolId: "lane-" + tag, audience: "admin" }, {});
  assert.deepStrictEqual(r, { error: "assistant_off" });
});
