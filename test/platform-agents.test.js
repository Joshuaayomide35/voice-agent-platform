"use strict";
// Platform Phase 2: agents, versions/roll back, knowledge scoping, migration.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-agents.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-agents-"));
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
const { migrateKb } = require("../src/platform/migrate");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(4).toString("hex");

test("platform phase 2", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const store = createStore({ connectionString: DB });
  const mediaDir = path.join(tmp, "media");
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, env: { databaseUrl: "", platformMediaDir: mediaDir } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { await svc.close(); await store.close(); });
  const runtime = svc.platform.runtime;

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
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Alpha " + tag, crm_school_id: "crm-alpha-" + tag });
  const O = await store.platform.createSchool({ name: "Other " + tag, crm_school_id: "crm-other-" + tag });
  const mk = async (sid, email, role) => { const u = await store.school.addMember(sid, { email, role }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  const admin = await mk(S.id, `a-${tag}@example.com`, "school_admin");
  await mk(S.id, `s-${tag}@example.com`, "school_staff");
  await mk(O.id, `o-${tag}@example.com`, "school_admin");
  const asA = browser(), asStaff = browser(), asO = browser();
  await asA("POST", "/platform/api/auth/login", { email: admin.email, password: pw });
  await asStaff("POST", "/platform/api/auth/login", { email: `s-${tag}@example.com`, password: pw });
  await asO("POST", "/platform/api/auth/login", { email: `o-${tag}@example.com`, password: pw });
  const P = `/platform/api/schools/${S.id}`;

  let sales, service;
  await t.test("agents: Nicky is there, templates create agents, staff can't edit", async () => {
    const list = await asA("GET", `${P}/agents`);
    assert.equal(list.status, 200);
    const nicky = list.data.agents.find((a) => a.type === "in_app_assistant");
    assert.ok(nicky, "Nicky in-app assistant is created for the school");
    assert.match(nicky.instructions, /You are Nicky/);
    assert.equal((await asA("DELETE", `${P}/agents/${nicky.id}`)).status, 400, "Nicky can't be deleted");
    const tpl = await asA("GET", "/platform/api/agent-templates");
    assert.deepEqual(tpl.data.templates.map((x) => x.key), ["sales", "service", "onboarding", "reminders", "all_in_one"]);
    sales = (await asA("POST", `${P}/agents`, { template: "sales" })).data.agent;
    service = (await asA("POST", `${P}/agents`, { template: "service", name: "Support" })).data.agent;
    assert.equal(sales.type, "sales"); assert.equal(service.name, "Support"); assert.equal(sales.version, 1);
    const onb = (await asA("POST", `${P}/agents`, { template: "onboarding" })).data.agent;
    assert.ok(onb.instructions.length > 1000, "onboarding template uses Nicky's training prompt");
    assert.equal((await asStaff("PATCH", `${P}/agents/${sales.id}`, { greeting: "x" })).status, 403);
    assert.equal((await asStaff("GET", `${P}/agents/${sales.id}`)).status, 200);
    assert.equal((await asA("PATCH", `${P}/agents/${sales.id}`, { speed: 3 })).status, 400);
    assert.equal((await asA("PATCH", `${P}/agents/${sales.id}`, { openai_voice: "nope" })).status, 400);
  });

  await t.test("other schools can't see or touch these agents", async () => {
    assert.equal((await asO("GET", `${P}/agents`)).status, 403);
    assert.equal((await asO("GET", `/platform/api/schools/${O.id}/agents/${sales.id}`)).status, 404);
    assert.equal((await asO("PATCH", `/platform/api/schools/${O.id}/agents/${sales.id}`, { name: "x" })).status, 404);
    assert.equal((await asO("GET", `/platform/api/schools/${O.id}/knowledge?agent=${sales.id}`)).status, 404);
    assert.equal((await asO("POST", `/platform/api/schools/${O.id}/agents/${sales.id}/test-token`)).status, 404);
  });

  await t.test("roll back restores an earlier version cleanly", async () => {
    const v1 = (await asA("GET", `${P}/agents/${sales.id}`)).data.agent;
    const r2 = await asA("PATCH", `${P}/agents/${sales.id}`, { greeting: "Version two greeting", note: "warmer" });
    assert.equal(r2.data.agent.version, 2);
    const r3 = await asA("PATCH", `${P}/agents/${sales.id}`, { instructions: "Totally new instructions", provider: "openai", tools: { book: false } });
    assert.equal(r3.data.agent.version, 3);
    const same = await asA("PATCH", `${P}/agents/${sales.id}`, { instructions: "Totally new instructions" });
    assert.equal(same.data.changed, false, "saving without changes makes no new version");
    const back = await asA("POST", `${P}/agents/${sales.id}/versions/1/restore`);
    assert.equal(back.status, 200);
    const a = back.data.agent;
    assert.equal(a.version, 4);
    for (const k of ["greeting", "instructions", "provider", "voice", "name", "language", "max_minutes"]) assert.deepEqual(a[k], v1[k], k);
    assert.deepEqual(a.tools, v1.tools);
    const vs = back.data.versions;
    assert.deepEqual(vs.map((v) => v.version), [4, 3, 2, 1], "older versions are kept");
    assert.equal(vs[0].note, "Rolled back to v1");
    const v2 = await asA("GET", `${P}/agents/${sales.id}/versions/2`);
    assert.equal(v2.data.version.snapshot.greeting, "Version two greeting");
    assert.equal((await asA("POST", `${P}/agents/${sales.id}/versions/99/restore`)).status, 404);
    // Pause doesn't create a version.
    await asA("POST", `${P}/agents/${sales.id}/status`, { status: "paused" });
    assert.equal((await asA("GET", `${P}/agents/${sales.id}`)).data.agent.version, 4);
    await asA("POST", `${P}/agents/${sales.id}/status`, { status: "active" });
    const copy = await asA("POST", `${P}/agents/${sales.id}/copy`);
    assert.equal(copy.data.agent.name, "Copy of " + a.name);
    assert.equal(copy.data.agent.greeting, a.greeting);
  });

  await t.test("agent A cannot answer from agent B's private knowledge", async () => {
    const word = "zebra" + tag;
    const mk2 = (body) => asA("POST", `${P}/knowledge/docs`, body);
    assert.equal((await mk2({ agentId: service.id, title: "Refund rules", content: `Refunds are handled by the ${word} procedure.` })).status, 201);
    assert.equal((await mk2({ title: "Office address", content: `We are at 12 Maple Street, the lighthouse${tag} building.` })).status, 201); // school-wide
    await store.kb.createGlobal({ folder: "Global", name: `global-${tag}.md`, content: `# Global guide\n\nThe rainbow${tag} rule applies to every school.` }, null);
    await store.kb.create(O.id, { name: `other-${tag}.md`, content: `# Other school\n\nOnly the comet${tag} school knows this.` }, null);

    const kbSales = await runtime.kbFor(S.id, sales.id);
    const kbService = await runtime.kbFor(S.id, service.id);
    const found = (kb, q) => kb.search(q).results.length > 0;
    assert.equal(found(kbService, word), true, "Support finds its own private guide");
    assert.equal(found(kbSales, word), false, "Sales can't see Support's private guide");
    assert.equal(found(kbSales, "lighthouse" + tag) && found(kbService, "lighthouse" + tag), true, "both see school-wide guides");
    assert.equal(found(kbSales, "rainbow" + tag), true, "global guides are shared");
    assert.equal(found(kbSales, "comet" + tag), false, "another school's guides are never visible");

    // A real "Test agent" chat uses the same scoping.
    const tok = (await asA("POST", `${P}/agents/${sales.id}/test-token`)).data.token;
    const identity = svc.testTokens.verify(tok);
    assert.equal(identity.agentId, sales.id);
    const s = await runtime.forSession(identity, { greeting: "x", placeholders: {} });
    assert.equal(s.agent.id, sales.id);
    assert.equal(s.kb.search(word).results.length, 0);
    assert.match(s.settings.greeting, /Alpha/);
    // CRM chats use the school's in-app assistant.
    const crm = await runtime.forSession({ schoolId: "crm-alpha-" + tag, sub: "u1" }, { placeholders: {} });
    assert.equal(crm.agent.type, "in_app_assistant");
    assert.equal(await runtime.forSession({ schoolId: "not-on-platform", sub: "u1" }, {}), null, "schools not on the platform keep old Nicky");
    // Listing is scoped too.
    const listSales = await asA("GET", `${P}/knowledge?agent=${sales.id}`);
    assert.equal(listSales.data.docs.length, 0);
    const listService = await asA("GET", `${P}/knowledge?agent=${service.id}`);
    assert.equal(listService.data.docs.length, 1);
  });

  await t.test("uploads: Word/markdown become guides, pictures are served", async () => {
    const md = Buffer.from("# Parking\n\nPark behind the office.");
    const up = await asA("POST", `${P}/knowledge/upload?name=parking.md&folder=Locations`, md);
    assert.equal(up.status, 201); assert.equal(up.data.kind, "guide"); assert.equal(up.data.doc.folder, "Locations");
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
    const pic = await asA("POST", `${P}/knowledge/upload?name=Office%20Map.png&agent=${sales.id}`, png);
    assert.equal(pic.data.kind, "media");
    const r = await fetch(base + pic.data.media.url);
    assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "image/png");
    assert.equal((await fetch(base + pic.data.media.url.replace(/[^/]+$/, "other.png"))).status, 404);
    assert.equal((await asStaff("POST", `${P}/knowledge/upload?name=x.md`, md)).status, 403);
  });

  await t.test("migration moves file guides and media into global knowledge", async () => {
    const kbDir = path.join(tmp, "kb");
    fs.mkdirSync(path.join(kbDir, "Account Management"), { recursive: true });
    fs.mkdirSync(path.join(kbDir, "img", "Locations"), { recursive: true });
    fs.writeFileSync(path.join(kbDir, "img", "Locations", `map-${tag}.png`), Buffer.from("89504e47", "hex"));
    fs.writeFileSync(path.join(kbDir, "Account Management", `locations-${tag}.md`), `# Locations ${tag}\n\n![Map](/kb-media/Locations/map-${tag}.png)\n`);
    const r1 = await migrateKb({ store, kbDir, mediaDir });
    assert.equal(r1.guides, 1); assert.equal(r1.media, 1);
    const r2 = await migrateKb({ store, kbDir, mediaDir });
    assert.equal(r2.guides, 0, "running again imports nothing twice");
    const doc = (await store.kb.listGlobal()).find((d) => d.name === `locations-${tag}.md`);
    const full = await store.kb.getGlobal(doc.id);
    const url = /\/kb-files\/[0-9a-f-]{36}\/map-[0-9a-f]+\.png/.exec(full.content)[0];
    assert.equal((await fetch(base + url)).status, 200);
    const kb = await runtime.kbFor(S.id, sales.id);
    const hit = kb.search("locations " + tag);
    assert.ok(hit.cards.some((c) => c.url === url), "the picture card points to the migrated file");
  });
});
