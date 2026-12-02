"use strict";
// Nicky for students: the student assistant agent, student tokens and prompt,
// and the sample student portal (book, move, cancel).
//   TEST_DATABASE_URL=postgres://... node --test test/platform-student.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-student-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = process.env.LOG_LEVEL || "error";
process.env.STUDENT_PORTAL_DEMO = "1";

const { createVerifier, createTestTokens } = require("../src/jwt");
const instructions = require("../src/instructions");

const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const pub = keys.publicKey.export({ type: "spki", format: "pem" });
const signCrm = (claims) => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = enc({ alg: "RS256", typ: "JWT" }) + "." + enc(claims);
  return head + "." + crypto.sign("RSA-SHA256", Buffer.from(head), keys.privateKey).toString("base64url");
};

test("student tokens: own audience, ids kept apart from admins", () => {
  const verify = createVerifier({ publicKeyPem: pub, issuer: "crm", audience: "chat-agent" });
  const now = Math.floor(Date.now() / 1000);
  const base = { iss: "crm", aud: "chat-agent", sub: "42", schoolId: "s1", iat: now, exp: now + 300 };
  const admin = verify(signCrm(base));
  const student = verify(signCrm({ ...base, portal: "student", firstName: "Ava" }));
  assert.equal(admin.audience, "admin"); assert.equal(admin.sub, "42");
  assert.equal(student.audience, "student"); assert.equal(student.sub, "student:42"); assert.equal(student.firstName, "Ava");
  const tt = createTestTokens("chat-agent");
  const t = tt.verify(tt.issue("x", 5, { agentId: "a", platformSchoolId: "p", portal: "student", firstName: "Liam" }));
  assert.equal(t.audience, "student"); assert.equal(t.agentId, "a"); assert.equal(t.firstName, "Liam");
});

test("student prompt: student wording, no admin tools or training", () => {
  const settings = { agentName: "Nicky", placeholders: { school_name: "Core" }, saveHistory: true, historyMaxChars: 2000, maxPageContextChars: 2000 };
  const out = instructions.build({ promptTemplate: "Help {{school_name}} students.", settings, identity: { audience: "student", firstName: "Ava" }, page: { id: "lessons", title: "My lessons", brief: "Upcoming: Mon 09:00" },
    history: { turns: [{ role: "user", content: "hi" }] }, profile: { notes: "x" }, actions: [{ name: "book_lesson", label: "Book", description: "Books a lesson in the CRM.", fields: [] }], control: true });
  assert.match(out, /Help Core students\./);
  assert.match(out, /scan_page to read them/);
  assert.match(out, /THE STUDENT IS NOW ON THIS PORTAL PAGE/);
  assert.match(out, /Student: hi/);
  assert.doesNotMatch(out, /\badmin/i);
  assert.doesNotMatch(out, /fill_form|get_page_help|WHAT YOU KNOW ABOUT/);
  const adminOut = instructions.build({ promptTemplate: "x", settings, identity: {}, actions: [], control: true });
  assert.match(adminOut, /get_page_help/); assert.match(adminOut, /fill_form/);
});

test("platform: student assistant agent and the sample student portal", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { createRuntime } = require("../src/platform/runtime");
  const { hashPassword } = require("../src/admin");
  const store = createStore({ connectionString: DB });
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { await svc.close(); await store.close(); });
  const tag = crypto.randomBytes(3).toString("hex");
  const jar = () => { let cookie = ""; return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
    const text = await r.text(); let data = text; try { data = JSON.parse(text); } catch (_) {}
    return { status: r.status, data };
  }; };

  const S = await store.platform.createSchool({ name: "Student School " + tag, crm_school_id: "stu-" + tag, timezone: "UTC", features: {} });
  const admin = await store.school.addMember(S.id, { email: `stu-a-${tag}@example.com`, name: "Admin", role: "school_admin" });
  await store.users.setPassword(admin.id, hashPassword("correct-horse-battery"));
  const asA = jar();
  await asA("POST", "/platform/api/auth/login", { email: admin.email, password: "correct-horse-battery" });

  await t.test("every school gets one student assistant; it can't be deleted or retyped", async () => {
    const list = (await asA("GET", `/platform/api/schools/${S.id}/agents`)).data.agents;
    const st = list.filter((a) => a.type === "student_assistant");
    assert.equal(st.length, 1);
    assert.equal((await asA("GET", `/platform/api/schools/${S.id}/agents`)).data.agents.filter((a) => a.type === "student_assistant").length, 1);
    assert.equal((await asA("DELETE", `/platform/api/schools/${S.id}/agents/${st[0].id}`)).status, 400);
    assert.equal((await asA("POST", `/platform/api/schools/${S.id}/agents`, { name: "X", type: "student_assistant" })).status, 400);
    // A CRM token for the student portal gets the student assistant; the admin token gets Nicky in the CRM.
    const rt = createRuntime({ store });
    const forStudent = await rt.forSession({ schoolId: "stu-" + tag, sub: "student:1", audience: "student" }, { placeholders: {} });
    const forAdmin = await rt.forSession({ schoolId: "stu-" + tag, sub: "1", audience: "admin" }, { placeholders: {} });
    assert.equal(forStudent.agent.type, "student_assistant");
    assert.equal(forAdmin.agent.type, "in_app_assistant");
    assert.ok(forStudent.kb, "student agent always uses the school's own guides");
    assert.equal(forStudent.settings.pageControl, false);
    assert.equal(forStudent.settings.crmActions, true);
  });

  await t.test("sample portal: login, lessons, book, move, cancel, Nicky token", async () => {
    const asS = jar();
    assert.equal((await asS("GET", "/student-portal")).status, 200);
    assert.equal((await asS("GET", "/student-portal/api/me")).status, 401);
    assert.equal((await asS("POST", "/student-portal/api/login", { student: "ava", password: "nope" })).status, 401);
    assert.equal((await asS("POST", "/student-portal/api/login", { student: "ava", password: "student-demo-1" })).status, 200);
    const me = (await asS("GET", "/student-portal/api/me")).data;
    assert.equal(me.student.first, "Ava");
    assert.ok(me.upcoming.length >= 1 && me.slots.length > 0 && me.hoursDone > 0);
    const slot = me.slots[0];
    const b = (await asS("POST", "/student-portal/api/book", { date: slot.date, time: slot.time, lesson_type: "Road test prep" })).data;
    assert.ok(b.ok, b.error); assert.match(b.lesson.type, /Road test prep/);
    assert.equal((await asS("POST", "/student-portal/api/book", { date: slot.date, time: slot.time })).data.ok, false, "slot is taken now");
    const next = (await asS("GET", "/student-portal/api/me")).data;
    const move = next.slots[0];
    const m = (await asS("POST", "/student-portal/api/reschedule", { date: slot.date, time: slot.time, new_date: move.date, new_time: move.time })).data;
    assert.ok(m.ok, m.error);
    const c = (await asS("POST", "/student-portal/api/cancel", { date: move.date, time: move.time })).data;
    assert.ok(c.ok, c.error);
    // Another tester has their own copy of the sample data.
    const other = jar();
    await other("POST", "/student-portal/api/login", { student: "ava", password: "student-demo-1" });
    assert.equal((await other("GET", "/student-portal/api/me")).data.past.filter((l) => l.status === "Cancelled").length, 0);
    // Cross-site writes are refused.
    const r = await fetch(base + "/student-portal/api/login", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" });
    assert.equal(r.status, 403);
    // The Nicky token is a student token for this school's student assistant.
    const tok = (await asS("GET", "/student-portal/api/token")).data;
    const claims = JSON.parse(Buffer.from(String(tok).split(".")[1], "base64url").toString());
    assert.equal(claims.portal, "student"); assert.equal(claims.firstName, "Ava");
    const sa = await store.agents.get(claims.platformSchoolId, claims.agentId);
    assert.equal(sa.type, "student_assistant");
  });
});
