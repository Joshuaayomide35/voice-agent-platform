"use strict";
// Platform Phase 1: login, roles, CRM single sign-on, and school isolation.
//   TEST_DATABASE_URL=postgres://nicky_app:PASS@127.0.0.1:5432/nicky_agent node --test test/platform.test.js
// Skipped when TEST_DATABASE_URL is not set.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-test-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [] }));
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = "error";

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { hashPassword } = require("../src/admin");
const { sign } = require("../scripts/dev-keys");

const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const privPem = keys.privateKey.export({ type: "pkcs8", format: "pem" });
const pubPem = keys.publicKey.export({ type: "spki", format: "pem" });
const ISS = "dss-test";
const now = () => Math.floor(Date.now() / 1000);
const tag = crypto.randomBytes(4).toString("hex"); // keeps test rows unique between runs

test("platform phase 1", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const store = createStore({ connectionString: DB });
  const svc = createService({ publicKeyPem: pubPem, history: null, purgeOnStart: false, platformStore: store, env: { jwtIssuer: ISS, databaseUrl: "" } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { await svc.close(); await store.close(); });

  // A tiny browser: keeps its own cookie, sends the app's write header.
  function browser() {
    let cookie = "";
    return async function call(method, url, body, headers = {}) {
      const r = await fetch(base + url, {
        method, redirect: "manual",
        headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const sc = r.headers.get("set-cookie");
      if (sc) cookie = sc.split(";")[0].endsWith("=") ? "" : sc.split(";")[0];
      let data = null; try { data = await r.json(); } catch (_) {}
      return { status: r.status, data };
    };
  }

  // ---- seed: two schools, their admins and a staff member, one super admin ----
  const A = await store.platform.createSchool({ name: "Alpha Driving " + tag, crm_school_id: "crm-a-" + tag });
  const B = await store.platform.createSchool({ name: "Bravo Driving " + tag, crm_school_id: "crm-b-" + tag });
  const pw = "correct-horse-battery";
  async function person(schoolId, email, role) {
    const u = schoolId ? await store.school.addMember(schoolId, { email, name: email.split("@")[0], role })
      : await store.platform.addSuperAdmin({ email, name: "Super" });
    await store.users.setPassword(u.id, hashPassword(pw));
    return u;
  }
  const adminA = await person(A.id, `admin-a-${tag}@example.com`, "school_admin");
  const staffA = await person(A.id, `staff-a-${tag}@example.com`, "school_staff");
  const adminB = await person(B.id, `admin-b-${tag}@example.com`, "school_admin");
  const superU = await person(null, `super-${tag}@example.com`, "super_admin");

  const asA = browser(), asStaff = browser(), asB = browser(), asSuper = browser(), anon = browser();

  await t.test("login works and wrong passwords are refused", async () => {
    assert.equal((await anon("POST", "/platform/api/auth/login", { email: adminA.email, password: "nope-nope-nope" })).status, 401);
    assert.equal((await asA("POST", "/platform/api/auth/login", { email: adminA.email, password: pw })).status, 200);
    assert.equal((await asStaff("POST", "/platform/api/auth/login", { email: staffA.email, password: pw })).status, 200);
    assert.equal((await asB("POST", "/platform/api/auth/login", { email: adminB.email, password: pw })).status, 200);
    assert.equal((await asSuper("POST", "/platform/api/auth/login", { email: superU.email.toUpperCase(), password: pw })).status, 200);
    const me = await asA("GET", "/platform/api/auth/me");
    assert.equal(me.data.schoolId, A.id);
    assert.equal(me.data.role, "school_admin");
    assert.equal((await anon("GET", "/platform/api/auth/me")).status, 401);
  });

  await t.test("school A cannot read or change anything of school B", async () => {
    const reads = ["", "/members", "/dashboard", "/audit"];
    for (const p of reads) assert.equal((await asA("GET", `/platform/api/schools/${B.id}${p}`)).status, 403, "read " + p);
    assert.equal((await asA("PATCH", `/platform/api/schools/${B.id}`, { name: "Hacked" })).status, 403);
    assert.equal((await asA("POST", `/platform/api/schools/${B.id}/members`, { email: `x-${tag}@example.com`, role: "school_admin" })).status, 403);
    assert.equal((await asA("PATCH", `/platform/api/schools/${B.id}/members/${adminB.id}`, { status: "disabled" })).status, 403);
    assert.equal((await asA("DELETE", `/platform/api/schools/${B.id}/members/${adminB.id}`)).status, 403);
    // Using its own school id in the path with B's user id: B's user is not found in A.
    assert.equal((await asA("PATCH", `/platform/api/schools/${A.id}/members/${adminB.id}`, { status: "disabled" })).status, 404);
    assert.equal((await asA("DELETE", `/platform/api/schools/${A.id}/members/${adminB.id}`)).status, 404);
    assert.equal((await asA("POST", `/platform/api/schools/${A.id}/members/${adminB.id}/reset-link`)).status, 404);
    // Platform-wide routes are for super admins only.
    assert.equal((await asA("GET", "/platform/api/admin/schools")).status, 403);
    assert.equal((await asA("POST", "/platform/api/admin/view-as", { schoolId: B.id })).status, 403);
    // Nothing changed in B.
    const b = await store.school.get(B.id);
    assert.ok(b.name.startsWith("Bravo"));
    assert.equal((await store.school.member(B.id, adminB.id)).status, "active");
    // A's own list never shows B's people.
    const list = await asA("GET", `/platform/api/schools/${A.id}/members`);
    assert.equal(list.status, 200);
    assert.ok(list.data.members.every((m) => m.school_id === A.id));
    assert.ok(!list.data.members.some((m) => m.id === adminB.id));
  });

  await t.test("staff are view only", async () => {
    assert.equal((await asStaff("GET", `/platform/api/schools/${A.id}/members`)).status, 200);
    assert.equal((await asStaff("PATCH", `/platform/api/schools/${A.id}`, { name: "Changed" })).status, 403);
    assert.equal((await asStaff("POST", `/platform/api/schools/${A.id}/members`, { email: `y-${tag}@example.com` })).status, 403);
  });

  await t.test("school admin manages own settings and team", async () => {
    const r = await asA("PATCH", `/platform/api/schools/${A.id}`, { name: "Alpha Driving School " + tag, timezone: "America/Chicago", working_hours: { mon: { open: "09:00", close: "17:00" } }, status: "paused", features: { phone_calls: true } });
    assert.equal(r.status, 200);
    assert.equal(r.data.school.timezone, "America/Chicago");
    assert.equal(r.data.school.status, "active", "school admins cannot pause their school");
    assert.equal(r.data.school.features.phone_calls, false, "school admins cannot switch features");
    assert.equal((await asA("PATCH", `/platform/api/schools/${A.id}`, { working_hours: { mon: { open: "18:00", close: "09:00" } } })).status, 400);
    const inv = await asA("POST", `/platform/api/schools/${A.id}/members`, { email: `new-${tag}@example.com`, name: "New Person", role: "school_staff" });
    assert.equal(inv.status, 201);
    assert.match(inv.data.invite.link, /\/app\/set-password#token=/);
    // The invite link sets a password and signs the person in, into school A.
    const newbie = browser();
    const token = inv.data.invite.link.split("#token=")[1];
    assert.equal((await newbie("POST", "/platform/api/auth/set-password", { token, password: "short" })).status, 400);
    assert.equal((await newbie("POST", "/platform/api/auth/set-password", { token, password: "a-long-new-password" })).status, 200);
    assert.equal((await newbie("GET", "/platform/api/auth/me")).data.schoolId, A.id);
    assert.equal((await anon("POST", "/platform/api/auth/set-password", { token, password: "a-long-new-password" })).status, 400, "links work once");
    // Cannot remove the last admin.
    assert.equal((await asA("PATCH", `/platform/api/schools/${A.id}/members/${adminA.id}`, { role: "school_staff" })).status, 400);
  });

  await t.test("writes need the app header", async () => {
    assert.equal((await asA("PATCH", `/platform/api/schools/${A.id}`, { name: "x" }, { "X-Platform": "0" })).status, 403);
    assert.equal((await asA("PATCH", `/platform/api/schools/${A.id}`, { name: "x" }, { Origin: "https://evil.example" })).status, 403);
  });

  await t.test("super admin: schools, features, pause, view as school, audit", async () => {
    const list = await asSuper("GET", "/platform/api/admin/schools?q=" + tag);
    assert.equal(list.status, 200);
    assert.equal(list.data.schools.length, 2);
    const created = await asSuper("POST", "/platform/api/admin/schools", { name: "Charlie " + tag, crm_school_id: "crm-c-" + tag, timezone: "Europe/Vienna", admin_email: `admin-c-${tag}@example.com`, admin_name: "Cara" });
    assert.equal(created.status, 201);
    assert.ok(created.data.invite.link);
    assert.equal((await asSuper("POST", "/platform/api/admin/schools", { name: "Dup", crm_school_id: "crm-c-" + tag })).status, 409);
    const f = await asSuper("PATCH", `/platform/api/admin/schools/${B.id}`, { features: { phone_calls: true } });
    assert.equal(f.data.school.features.phone_calls, true);
    assert.equal(f.data.school.features.web_assistant, true, "other switches keep their value");
    // View as school B, then exit.
    assert.equal((await asSuper("POST", "/platform/api/admin/view-as", { schoolId: B.id })).status, 200);
    const me = await asSuper("GET", "/platform/api/auth/me");
    assert.equal(me.data.actingSchoolId, B.id);
    assert.equal(me.data.school.id, B.id);
    assert.equal((await asSuper("DELETE", "/platform/api/admin/view-as")).status, 200);
    assert.equal((await asSuper("GET", "/platform/api/auth/me")).data.actingSchoolId, null);
    // Pausing B blocks its people from signing in, and signs out open sessions.
    assert.equal((await asSuper("PATCH", `/platform/api/admin/schools/${B.id}`, { status: "paused" })).status, 200);
    assert.equal((await browser()("POST", "/platform/api/auth/login", { email: adminB.email, password: pw })).status, 403);
    assert.equal((await asB("GET", "/platform/api/auth/me")).status, 401, "already signed-in people are signed out too");
    await asSuper("PATCH", `/platform/api/admin/schools/${B.id}`, { status: "active" });
    // Audit: platform log sees everything; school A's log only shows A.
    const audit = await asSuper("GET", `/platform/api/admin/audit?schoolId=${B.id}`);
    const actions = audit.data.entries.map((e) => e.action);
    assert.ok(actions.includes("school.paused") && actions.includes("admin.view_as_started"));
    const aLog = await asA("GET", `/platform/api/schools/${A.id}/audit`);
    assert.ok(aLog.data.entries.length > 0);
    assert.ok(aLog.data.entries.every((e) => e.school_id === A.id));
  });

  await t.test("CRM single sign-on with the RS256 token", async () => {
    const tok = (over = {}) => sign({ iss: ISS, aud: "chat-agent", sub: "crm-user-" + tag, schoolId: "crm-a-" + tag, firstName: "Maria", iat: now(), exp: now() + 300, ...over }, privPem);
    const crm = browser();
    const r = await crm("POST", "/platform/api/auth/sso", { token: tok({ platformRole: "staff" }) });
    assert.equal(r.status, 200);
    const me = await crm("GET", "/platform/api/auth/me");
    assert.equal(me.data.schoolId, A.id);
    assert.equal(me.data.role, "school_staff");
    // Same person again: same account, no duplicate.
    assert.equal((await browser()("POST", "/platform/api/auth/sso", { token: tok() })).status, 200);
    assert.equal((await store.school.members(A.id)).filter((m) => m.sso).length, 1);
    // Bad or foreign tokens are refused.
    const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
    assert.equal((await anon("POST", "/platform/api/auth/sso", { token: sign({ iss: ISS, aud: "chat-agent", sub: "x", schoolId: "crm-a-" + tag, exp: now() + 300 }, other) })).status, 401);
    assert.equal((await anon("POST", "/platform/api/auth/sso", { token: tok({ exp: now() - 600, iat: now() - 900 }) })).status, 401);
    assert.equal((await anon("POST", "/platform/api/auth/sso", { token: tok({ schoolId: "not-set-up" }) })).status, 403);
  });

  await t.test("logout ends the session", async () => {
    assert.equal((await asA("POST", "/platform/api/auth/logout")).status, 200);
    assert.equal((await asA("GET", "/platform/api/auth/me")).status, 401);
  });
});
