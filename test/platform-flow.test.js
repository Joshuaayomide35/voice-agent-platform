"use strict";
// Conversational flow agents, strict per-agent knowledge, and live OpenAI web calls.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-flow.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-flow-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = process.env.LOG_LEVEL || "error";

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { hashPassword } = require("../src/admin");
const { compileFlow, cleanFlow } = require("../src/platform/flow");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(3).toString("hex");

test("platform: conversational flow, agent knowledge, web calls", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  // Fake OpenAI: records client_secrets requests; the reply can be switched per test.
  const openai = { requests: [], reply: () => ({ status: 200, body: { value: "ek_test_" + crypto.randomBytes(4).toString("hex"), expires_at: 1900000000 } }) };
  const fetchImpl = async (url, opts = {}) => {
    if (String(url) === "https://api.openai.com/v1/realtime/client_secrets") {
      openai.requests.push({ headers: opts.headers, body: JSON.parse(opts.body) });
      const r = openai.reply();
      return new Response(JSON.stringify(r.body), { status: r.status, headers: { "Content-Type": "application/json" } });
    }
    return new Response("{}", { status: 404 });
  };
  const store = createStore({ connectionString: DB });
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, fetchImpl, summarizeCall: null,
    env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { delete process.env.OPENAI_API_KEY; await svc.close(); await store.close(); });

  function browser() {
    let cookie = "";
    return async function call(method, url, body) {
      const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      const text = await r.text();
      let data = null; try { data = JSON.parse(text); } catch (_) {}
      return { status: r.status, data };
    };
  }
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Flow School " + tag, crm_school_id: "flow-" + tag, timezone: "UTC" });
  const O = await store.platform.createSchool({ name: "Other Flow " + tag, crm_school_id: "flowo-" + tag, timezone: "UTC" });
  const mk = async (sid, email) => { const u = await store.school.addMember(sid, { email, name: "Admin", role: "school_admin" }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  const admin = await mk(S.id, `flow-a-${tag}@example.com`);
  const other = await mk(O.id, `flow-o-${tag}@example.com`);
  const asA = browser(), asO = browser();
  assert.equal((await asA("POST", "/platform/api/auth/login", { email: admin.email, password: pw })).status, 200);
  assert.equal((await asO("POST", "/platform/api/auth/login", { email: other.email, password: pw })).status, 200);
  const AG = `/platform/api/schools/${S.id}/agents`;

  let single, flowAgent;
  await t.test("(a) single prompt and conversational flow agents save and load", async () => {
    single = (await asA("POST", AG, { template: "custom", name: "Single " + tag, mode: "single_prompt", instructions: "# Role\nAnswer driving questions for {{school_name}}." })).data.agent;
    assert.equal(single.mode, "single_prompt");
    assert.equal(single.flow, null);

    const created = await asA("POST", AG, { template: "custom", name: "Flow " + tag, mode: "flow" });
    assert.equal(created.status, 201);
    flowAgent = created.data.agent;
    assert.equal(flowAgent.mode, "flow");
    assert.ok(flowAgent.flow.nodes.length >= 2, "starts from a small flow");
    assert.equal(flowAgent.flow.start, "welcome");

    // Edit: add a node with a transition; version goes up, reload returns the same flow.
    const flow = flowAgent.flow;
    flow.global_prompt = "You are {{agent_name}} for {{school_name}}. Be brief.";
    flow.nodes.push({ id: "book", type: "extract_variable", name: "Collect details", x: 700, y: 80, prompt: "Get their details.", kb_ids: [], transitions: [{ id: "tb", condition: "Details collected", to: "goodbye" }],
      data: { variables: [{ name: "student_name", description: "Full name" }, { name: "phone", description: "" }] } });
    flow.nodes[0].transitions.push({ id: "t9", condition: "The caller wants to book a lesson", to: "book" });
    const saved = await asA("PATCH", `${AG}/${flowAgent.id}`, { flow });
    assert.equal(saved.status, 200); assert.equal(saved.data.changed, true);
    assert.equal(saved.data.agent.version, 2);
    const again = await asA("PATCH", `${AG}/${flowAgent.id}`, { flow: saved.data.agent.flow });
    assert.equal(again.data.changed, false, "saving the same flow is not a new version");
    const loaded = (await asA("GET", `${AG}/${flowAgent.id}`)).data.agent;
    assert.equal(loaded.flow.nodes.find((n) => n.id === "book").data.variables[0].name, "student_name");
    flowAgent = loaded;

    // Bad flows are refused with a plain message.
    const broken = JSON.parse(JSON.stringify(flow)); broken.nodes[0].transitions.push({ id: "tx", condition: "x", to: "nowhere" });
    const r1 = await asA("PATCH", `${AG}/${flowAgent.id}`, { flow: broken });
    assert.equal(r1.status, 400); assert.match(r1.data.problems[0], /doesn't exist/);
    const r2 = await asA("PATCH", `${AG}/${flowAgent.id}`, { flow: { ...flow, nodes: [...flow.nodes, { id: "z", type: "teleport", name: "Z" }] } });
    assert.equal(r2.status, 400);

    // From scratch: nothing pre-written, no template.
    const blankS = (await asA("POST", AG, { template: "blank", mode: "single_prompt", name: "Scratch " + tag })).data.agent;
    assert.equal(blankS.instructions, ""); assert.equal(blankS.greeting, ""); assert.equal(blankS.type, "custom");
    const blankF = (await asA("POST", AG, { template: "blank", mode: "flow", name: "Scratch flow " + tag })).data.agent;
    assert.equal(blankF.flow.global_prompt, ""); assert.deepEqual(blankF.flow.nodes.map((n) => n.type), ["conversation"]);
    assert.equal((await asA("GET", `${AG}/${blankF.id}/versions`)).data.versions[0].note, "Created from scratch");

    // The type is chosen once, at creation: switching is refused, sending the same type is fine.
    const sw = await asA("PATCH", `${AG}/${flowAgent.id}`, { mode: "single_prompt" });
    assert.equal(sw.status, 400); assert.match(sw.data.problems[0], /can't be changed/);
    assert.equal((await asA("PATCH", `${AG}/${single.id}`, { mode: "flow" })).status, 400);
    const back = (await asA("PATCH", `${AG}/${flowAgent.id}`, { mode: "flow" })).data.agent;
    assert.equal(back.mode, "flow"); assert.ok(back.flow.nodes.some((n) => n.id === "book"));

    // The compiled prompt walks the steps and transitions.
    const text = compileFlow(cleanFlow(back.flow));
    assert.match(text, /# Global instructions/);
    assert.match(text, /## Step: Welcome \(start here\)/);
    assert.match(text, /If The caller wants to book a lesson → go to "Collect details"/i);
    assert.match(text, /student_name \(Full name\)/);
    // Version history snapshot carries the flow (rollback restores it).
    const v2 = (await asA("GET", `${AG}/${flowAgent.id}/versions/2`)).data.version;
    assert.ok(v2.snapshot.flow.nodes.some((n) => n.id === "book"));
  });

  let docA, docB, docShared, privB, agentA, agentB;
  await t.test("(b) strict knowledge: agent A's web call only finds agent A's guides", async () => {
    const KB = `/platform/api/schools/${S.id}/knowledge/docs`;
    agentA = (await asA("POST", AG, { template: "custom", name: "Agent A " + tag })).data.agent;
    agentB = (await asA("POST", AG, { template: "custom", name: "Agent B " + tag })).data.agent;
    docA = (await asA("POST", KB, { name: "parking.md", content: "# Parking rules\nStudents park in the blue lot behind the office. Parking is free." })).data.doc;
    docB = (await asA("POST", KB, { name: "refunds.md", content: "# Refund policy\nRefunds are possible within 14 days. Lesson refunds go to the original card." })).data.doc;
    docShared = (await asA("POST", KB, { name: "hours.md", content: "# Office hours\nThe office opens at 9 and closes at 5." })).data.doc;
    privB = (await asA("POST", KB, { agentId: agentB.id, name: "secret.md", content: "# Agent B pricing\nPremium refund guarantee package costs 999 dollars." })).data.doc;
    assert.ok(docA && docB && privB);

    // A attaches parking only, strict on; B attaches refunds.
    const pa = await asA("PATCH", `${AG}/${agentA.id}`, { knowledge: { mode: "selected", strict: true, ids: [docA.id] } });
    assert.equal(pa.status, 200);
    assert.deepEqual(pa.data.agent.knowledge, { ids: [docA.id], mode: "selected", strict: true });
    await asA("PATCH", `${AG}/${agentB.id}`, { knowledge: { mode: "selected", strict: false, ids: [docB.id] } });

    // A can't attach B's private guide, or another school's guide.
    const steal = await asA("PATCH", `${AG}/${agentA.id}`, { knowledge: { mode: "selected", strict: true, ids: [docA.id, privB.id] } });
    assert.equal(steal.status, 400);
    const oDoc = (await asO("POST", `/platform/api/schools/${O.id}/knowledge/docs`, { name: "o.md", content: "# Other school\nNothing." })).data.doc;
    assert.equal((await asA("PATCH", `${AG}/${agentA.id}`, { knowledge: { mode: "selected", ids: [oDoc.id] } })).status, 400);
    // ... and not through a flow step either.
    const fl = JSON.parse(JSON.stringify(flowAgent.flow)); fl.nodes[0].kb_ids = [privB.id];
    assert.equal((await asA("PATCH", `${AG}/${flowAgent.id}`, { flow: fl })).status, 400);

    // The editor's list: A sees its own + shared, never B's private guide.
    const opts = (await asA("GET", `${AG}/${agentA.id}/knowledge`)).data.docs;
    assert.ok(opts.some((d) => d.id === docA.id && d.scope === "school_shared"));
    assert.ok(!opts.some((d) => d.id === privB.id));

    process.env.OPENAI_API_KEY = "sk-test";
    const callA = (await asA("POST", `${AG}/${agentA.id}/web-call`)).data;
    assert.deepEqual(callA.knowledge.map((d) => d.id), [docA.id], "A's session holds only A's guide");
    const callB = (await asA("POST", `${AG}/${agentB.id}/web-call`)).data;
    assert.deepEqual(callB.knowledge.map((d) => d.id).sort(), [docB.id, privB.id].sort());

    const tool = (agent, call, query) => asA("POST", `${AG}/${agent.id}/web-call/${call.call_id}/tool`, { name: "search_agent_knowledge", arguments: JSON.stringify({ query }) });
    const a1 = (await tool(agentA, callA, "where do students park")).data;
    assert.equal(a1.output.found, true);
    assert.deepEqual(a1.hits.map((h) => h.id), [docA.id]);
    const a2 = (await tool(agentA, callA, "refund policy premium package price")).data;
    assert.equal(a2.output.found, false, "A never finds B's refund guides");
    assert.ok(!JSON.stringify(a2).includes("999"));
    const b1 = (await tool(agentB, callB, "refund policy")).data;
    assert.ok(b1.hits.some((h) => h.id === docB.id));
    assert.ok(!JSON.stringify(b1).includes("blue lot"));

    // A's call id can't be used through B's URL or from another school.
    assert.equal((await tool(agentB, callA, "parking")).status, 404);
    assert.equal((await asO("POST", `/platform/api/schools/${O.id}/agents/${agentA.id}/web-call/${callA.call_id}/tool`, { name: "search_agent_knowledge", arguments: "{\"query\":\"parking\"}" })).status, 404);

    // The queried guides are listed, and the test call lands in Calls with them.
    const info = (await asA("GET", `${AG}/${agentA.id}/web-call/${callA.call_id}`)).data;
    assert.equal(info.queries.length, 2);
    const end = (await asA("POST", `${AG}/${agentA.id}/web-call/${callA.call_id}/end`, { transcript: [{ role: "user", content: "Where do I park?" }, { role: "agent", content: "In the blue lot." }] })).data;
    assert.ok(end.call_id);
    const saved = (await asA("GET", `/platform/api/schools/${S.id}/calls/${end.call_id}`)).data;
    assert.equal(saved.call.channel, "web"); assert.equal(saved.call.is_test, true);
    assert.equal(saved.messages.length, 2);
    assert.ok(saved.actions.some((x) => x.name === "search_agent_knowledge"));

    // The phone/chat runtime gets the same scoped set.
    const rows = await store.kb.forAgent(S.id, agentA.id, { mode: "selected", ids: [docA.id, privB.id] });
    assert.deepEqual(rows.map((r) => r.id), [docA.id], "forAgent drops guides the agent may not read");
  });

  await t.test("(c) web call setup sends the agent's prompt, voice and attached knowledge to OpenAI", async () => {
    openai.requests.length = 0;
    // Flow agent, guide attached to a step, strict on, OpenAI voice and speed.
    const fl = JSON.parse(JSON.stringify(flowAgent.flow)); fl.nodes[0].kb_ids = [docShared.id];
    await asA("PATCH", `${AG}/${flowAgent.id}`, { flow: fl, openai_voice: "cedar", speed: 1.1, greeting: "Hi, this is {{school_name}}!", knowledge: { mode: "selected", strict: true, ids: [] } });
    const r = await asA("POST", `${AG}/${flowAgent.id}/web-call`);
    assert.equal(r.status, 201);
    assert.match(r.data.client_secret, /^ek_test_/);
    assert.equal(r.data.greeting, `Hi, this is Flow School ${tag}!`);
    assert.deepEqual(r.data.knowledge.map((d) => d.id), [docShared.id]);
    const req = openai.requests[0];
    assert.equal(req.headers.Authorization, "Bearer sk-test", "the real key is only used server-side");
    assert.ok(!JSON.stringify(r.data).includes("sk-test"), "the browser never sees the key");
    const s = req.body.session;
    assert.equal(s.type, "realtime");
    assert.equal(s.audio.output.voice, "cedar");
    assert.equal(s.audio.output.speed, 1.1);
    assert.match(s.instructions, /You are Flow .* for Flow School/);              // {{agent_name}} and {{school_name}} filled
    assert.match(s.instructions, /## Step: Welcome \(start here\)/);
    assert.match(s.instructions, /Knowledge for this step: "Office hours"/);
    assert.match(s.instructions, /## Knowledge rules/);                           // strict mode
    assert.ok(!/Parking rules|Refund policy/.test(s.instructions), "no other agent's guides in the prompt");
    assert.deepEqual(s.tools.map((x) => x.name).sort(), ["end_call", "search_agent_knowledge"]);

    // Single prompt agent: its instructions go in as-is.
    await asA("PATCH", `${AG}/${single.id}`, { knowledge: { mode: "selected", strict: false, ids: [docShared.id] } });
    await asA("POST", `${AG}/${single.id}/web-call`);
    assert.match(openai.requests[1].body.session.instructions, /Answer driving questions for Flow School/);
    assert.ok(!/## Knowledge rules/.test(openai.requests[1].body.session.instructions));

    // Unsaved draft: the call uses it (not saved), with the same knowledge checks.
    const n0 = openai.requests.length;
    const dr = await asA("POST", `${AG}/${single.id}/web-call`, { draft: { instructions: "DRAFT PROMPT for {{school_name}}", knowledge: { mode: "selected", ids: [docA.id] } } });
    assert.equal(dr.status, 201); assert.equal(dr.data.draft, true);
    assert.match(openai.requests[n0].body.session.instructions, /DRAFT PROMPT for Flow School/);
    assert.deepEqual(dr.data.knowledge.map((d) => d.id), [docA.id]);
    assert.match((await asA("GET", `${AG}/${single.id}`)).data.agent.instructions, /Answer driving questions/, "draft is not saved");
    const bad = await asA("POST", `${AG}/${single.id}/web-call`, { draft: { knowledge: { mode: "selected", ids: [privB.id] } } });
    assert.equal(bad.status, 400, "a draft can't attach another agent's private guide");

    // Errors: quota, refused key, no key.
    openai.reply = () => ({ status: 429, body: { error: { code: "insufficient_quota", message: "You exceeded your current quota" } } });
    const q = await asA("POST", `${AG}/${single.id}/web-call`);
    assert.equal(q.status, 402); assert.match(q.data.problems[0], /no credit/);
    openai.reply = () => ({ status: 401, body: { error: { message: "Incorrect API key provided" } } });
    const k = await asA("POST", `${AG}/${single.id}/web-call`);
    assert.equal(k.status, 502); assert.match(k.data.problems[0], /refused/);
    delete process.env.OPENAI_API_KEY;
    const none = await asA("POST", `${AG}/${single.id}/web-call`);
    assert.equal(none.status, 503); assert.match(none.data.problems[0], /OPENAI_API_KEY/);
  });
});
