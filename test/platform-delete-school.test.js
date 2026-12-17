"use strict";
// Delete a school for good: platform admin only, paused schools only, name typed back.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-delete-school.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
test("delete school", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "del-school-"));
  fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
  fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky. {{school_name}}");
  process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
  process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
  process.env.ENV_FILE = path.join(tmp, "none.env");
  process.env.ADMIN_COOKIE_SECURE = "0";
  process.env.LOG_LEVEL = "error";
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { hashPassword } = require("../src/admin");
  const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
  const tag = crypto.randomBytes(4).toString("hex");
  const store = createStore({ connectionString: DB });
  const mediaDir = path.join(tmp, "media");
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, env: { databaseUrl: "", platformMediaDir: mediaDir } });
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
  const Demo = await store.platform.createSchool({ name: "Demo " + tag, crm_school_id: "crm-demo-" + tag });
  const Keep = await store.platform.createSchool({ name: "Keep " + tag, crm_school_id: "crm-keep-" + tag });
  const mk = async (sid, email, role) => { const u = await store.school.addMember(sid, { email, role }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  await mk(Demo.id, `dd-${tag}@example.com`, "school_admin");
  await mk(Keep.id, `dk-${tag}@example.com`, "school_admin");
  const sup = await store.platform.addSuperAdmin({ email: `dsup-${tag}@example.com`, name: "Super" }); await store.users.setPassword(sup.id, hashPassword(pw));
  const asSuper = browser(), asSchool = browser();
  assert.strictEqual((await asSuper("POST", "/platform/api/auth/login", { email: `dsup-${tag}@example.com`, password: pw })).status, 200);
  assert.strictEqual((await asSchool("POST", "/platform/api/auth/login", { email: `dk-${tag}@example.com`, password: pw })).status, 200);
  await store.agents.create(Demo.id, { name: "Demo agent", type: "sales", instructions: "x" }, null);
  await store.agents.create(Keep.id, { name: "Keep agent", type: "sales", instructions: "x" }, null);
  fs.mkdirSync(path.join(mediaDir, Demo.id), { recursive: true }); fs.writeFileSync(path.join(mediaDir, Demo.id, "a.png"), "x");
  const U = `/platform/api/admin/schools/${Demo.id}`;

  assert.strictEqual((await asSchool("DELETE", U, { confirm_name: Demo.name })).status, 403, "a school admin can't delete schools");
  const active = await asSuper("DELETE", U, { confirm_name: Demo.name });
  assert.strictEqual(active.status, 409, "an active school must be paused first");
  assert.match(active.data.problems[0], /Pause the school/);
  assert.strictEqual((await asSuper("PATCH", U, { status: "paused" })).status, 200);
  assert.strictEqual((await asSuper("DELETE", U, { confirm_name: "demo " + tag })).status, 400, "the name must match exactly");
  assert.strictEqual((await asSuper("DELETE", U, {})).status, 400);
  const ok = await asSuper("DELETE", U, { confirm_name: Demo.name });
  assert.strictEqual(ok.status, 200, JSON.stringify(ok.data));
  assert.strictEqual(await store.school.get(Demo.id), null);
  const left = await store.pool.query("SELECT (SELECT count(*) FROM platform.agents WHERE school_id = $1)::int AS a, (SELECT count(*) FROM platform.users WHERE school_id = $1)::int AS u", [Demo.id]);
  assert.deepStrictEqual(left.rows[0], { a: 0, u: 0 }, "its agents and logins went with it");
  assert.ok(!fs.existsSync(path.join(mediaDir, Demo.id)), "its files are removed");
  assert.ok(await store.school.get(Keep.id), "other schools are untouched");
  assert.strictEqual((await store.agents.list(Keep.id)).length >= 1, true);
  const audit = await store.pool.query("SELECT count(*)::int AS n FROM platform.audit_log WHERE action = 'school.deleted' AND target_id = $1", [Demo.id]);
  assert.strictEqual(audit.rows[0].n, 1, "the deletion is in the audit log");
  assert.strictEqual((await asSuper("DELETE", U, { confirm_name: Demo.name })).status, 404);
});
