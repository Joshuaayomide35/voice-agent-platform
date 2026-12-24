"use strict";
// Dialer auto-enroll campaigns, and the Conductor assistant (with a scripted fake model).
//   TEST_DATABASE_URL=postgres://... node --test test/platform-conductor.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
test("dialer auto-enroll and conductor", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cond-"));
  fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
  fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky. {{school_name}}");
  process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
  process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
  process.env.ENV_FILE = path.join(tmp, "none.env");
  process.env.ADMIN_COOKIE_SECURE = "0";
  process.env.LOG_LEVEL = "error";
  process.env.PLATFORM_ENCRYPTION_KEY = process.env.PLATFORM_ENCRYPTION_KEY || "cond-test-key";
  process.env.OPENAI_API_KEY = "sk-test-only";
  t.after(() => { delete process.env.OPENAI_API_KEY; });
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { hashPassword } = require("../src/admin");
  const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
  const tag = crypto.randomBytes(4).toString("hex");
  const store = createStore({ connectionString: DB });

  // The fake model: each request takes the next scripted answer (a function of the request).
  const script = []; const seen = [];
  const fetchImpl = async (url, opts = {}) => {
    if (String(url) === "https://api.openai.com/v1/chat/completions") {
      const body = JSON.parse(opts.body); seen.push(body);
      const next = script.shift();
      const message = next ? next(body) : { role: "assistant", content: "Done." };
      return new Response(JSON.stringify({ choices: [{ message }] }), { status: 200 });
    }
    return new Response("{}", { status: 200 });
  };
  const tc = (id, name, args) => ({ id, type: "function", function: { name, arguments: JSON.stringify(args) } });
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
  const sup = await store.platform.addSuperAdmin({ email: `csup-${tag}@example.com`, name: "Super" }); await store.users.setPassword(sup.id, hashPassword(pw));
  const asSuper = browser();
  assert.strictEqual((await asSuper("POST", "/platform/api/auth/login", { email: `csup-${tag}@example.com`, password: pw })).status, 200);
  const sch = await store.platform.createSchool({ name: "Lane " + tag, crm_school_id: "cond-" + tag, timezone: "America/Chicago", features: { phone_calls: true, outbound_campaigns: true, web_assistant: true, knowledge_upload: true } });
  const other = await store.platform.createSchool({ name: "Other " + tag, crm_school_id: "cond2-" + tag, timezone: "America/Chicago", features: { phone_calls: true } });
  const sid = sch.id;
  const mk = async (email, role) => {
    const u = await store.school.addMember(sid, { email, name: role === "school_admin" ? "Pat" : "Sam", role });
    await store.users.setPassword(u.id, hashPassword(pw));
    await store.pool.query("UPDATE platform.users SET status = 'active' WHERE id = $1", [u.id]);
    const b = browser(); assert.strictEqual((await b("POST", "/platform/api/auth/login", { email, password: pw })).status, 200); return b;
  };
  const asOwner = await mk(`ca-${tag}@example.com`, "school_admin");
  const asStaff = await mk(`cs-${tag}@example.com`, "school_staff");
  const tel = svc.platform.telephony.tel;
  const agent = (await asOwner("POST", `/platform/api/schools/${sid}/agents`, { name: "Front desk", template: "blank" })).data.agent;
  const num = await tel.numbers.create(sid, { e164: "+1555" + String(Date.now()).slice(-7), label: "Main", carrier: "twilio", credential_ref: "TWILIO", agent_id: agent.id });

  await t.test("dialer: auto-enroll campaign adds matching callers once", async () => {
    let r = await asOwner("POST", `/platform/api/schools/${sid}/campaigns`, { name: "Callbacks", kind: "auto", agent_id: agent.id, phone_number_id: num.id, enroll: { rules: { callback_requested: true, missed: true }, delay_minutes: 10 } });
    assert.strictEqual(r.status, 201, JSON.stringify(r.data));
    const camp = r.data.campaign;
    assert.strictEqual(camp.kind, "auto");
    assert.deepStrictEqual(camp.enroll.rules.callback_requested, true);
    assert.strictEqual(camp.enroll.delay_minutes, 10);
    // a bad delay is refused; kind can't change afterwards
    r = await asOwner("PATCH", `/platform/api/schools/${sid}/campaigns/${camp.id}`, { enroll: { rules: {}, delay_minutes: 99999 } });
    assert.strictEqual(r.status, 400);
    r = await asOwner("PATCH", `/platform/api/schools/${sid}/campaigns/${camp.id}`, { status: "active" });
    assert.strictEqual(r.status, 200, JSON.stringify(r.data));

    const finish = async (extra) => {
      const row = await tel.calls.create(sid, { agent_id: agent.id, agent_name: agent.name, channel: "phone", direction: "inbound", provider: "openai", status: "completed", from_number: "+15550001111", to_number: "+15550002222", ...extra });
      const call = await tel.calls.update(sid, row.id, { duration_sec: extra.duration_sec == null ? 120 : extra.duration_sec, callback_requested: !!extra.cb });
      return svc.platform.telephony.autoEnroll(call);
    };
    assert.strictEqual(await finish({ duration_sec: 120 }), 0);                       // nothing matches
    assert.strictEqual(await finish({ duration_sec: 120, cb: true }), 1);             // asked for a callback
    assert.strictEqual(await finish({ duration_sec: 5 }), 0);                         // same number again: once only
    assert.strictEqual(await finish({ duration_sec: 5, from_number: "+15550003333" }), 1);   // missed call, new number
    assert.strictEqual(await finish({ duration_sec: 5, from_number: "+15550004444", is_test: true }), 0);   // test calls never
    const { rows } = await store.pool.query("SELECT phone, variables, next_attempt_at FROM platform.campaign_contacts WHERE campaign_id = $1 ORDER BY phone", [camp.id]);
    assert.strictEqual(rows.length, 2);
    assert.strictEqual(rows[0].variables.reason, "asked for a callback");
    assert.ok(new Date(rows[0].next_attempt_at) > new Date(Date.now() + 8 * 60000), "waits the delay before calling");
    // an auto campaign with nobody due yet stays running
    const c = await tel.campaigns.get(sid, camp.id);
    assert.strictEqual(c.status, "active");
    // add one by hand / CRM
    r = await asOwner("POST", `/platform/api/schools/${sid}/campaigns/${camp.id}/enroll`, { phone: "+1 (555) 000-5555", name: "Ann", variables: { reason: "web lead" } });
    assert.strictEqual(r.status, 200, JSON.stringify(r.data)); assert.strictEqual(r.data.added, 1);
    r = await asOwner("POST", `/platform/api/schools/${sid}/campaigns/${camp.id}/enroll`, { phone: "+15550005555" });
    assert.strictEqual(r.data.duplicate, true);
    r = await asOwner("POST", `/platform/api/schools/${sid}/campaigns/${camp.id}/enroll`, { phone: "12" });
    assert.strictEqual(r.status, 400);
    // the dialer only takes people whose wait is over (Ann now; the callers in 10 minutes)
    const claimed = await tel.campaigns.claim(sid, camp.id, 10);
    assert.deepStrictEqual(claimed.map((x) => x.phone), ["+15550005555"]);
    r = await asStaff("POST", `/platform/api/schools/${sid}/campaigns/${camp.id}/enroll`, { phone: "+15550006666" });
    assert.strictEqual(r.status, 403);
  });

  await t.test("conductor: reads by itself, waits for Confirm before changing", async () => {
    let r = await asStaff("POST", "/platform/api/conductor/chats", {});
    assert.strictEqual(r.status, 403, "view-only staff can't use Conductor");
    r = await asOwner("POST", "/platform/api/conductor/chats", { school_id: other.id });
    assert.strictEqual(r.status, 403, "a school admin can't open a chat on another school");
    r = await asOwner("POST", "/platform/api/conductor/chats", {});
    assert.strictEqual(r.status, 201);
    const chat = r.data.chat;
    assert.strictEqual(chat.school_id, sid);

    script.push((b) => {
      assert.ok(b.tools.some((x) => x.function.name === "create_agent"));
      assert.ok(!b.tools.some((x) => x.function.name === "list_schools"), "school admins don't get platform-only tools");
      assert.ok(!b.tools.some((x) => /delete|remove/.test(x.function.name)), "no delete tools");
      return { role: "assistant", content: "", tool_calls: [tc("c1", "list_agents", {})] };
    });
    script.push((b) => {
      const toolMsg = b.messages.find((m) => m.role === "tool" && m.tool_call_id === "c1");
      assert.ok(toolMsg && toolMsg.content.includes("Front desk"), "the read ran through the API and came back");
      return { role: "assistant", content: "I'll make a sales agent.", tool_calls: [tc("c2", "create_agent", { name: "Sales line", greeting: "Hi, thanks for calling {{school_name}}!", instructions: "# Role\nYou sell driving lessons." })] };
    });
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/messages`, { text: "Build me a sales agent" });
    assert.strictEqual(r.status, 200, JSON.stringify(r.data));
    let v = r.data.chat;
    assert.strictEqual(v.title, "Build me a sales agent");
    assert.ok(v.items.some((i) => i.type === "step" && i.label === "Looked at agents" && i.ok));
    assert.strictEqual(v.pending.length, 1);
    assert.strictEqual(v.pending[0].tool, "create_agent");
    assert.ok(v.pending[0].details.some((d) => d.label === "Instructions"));
    let n = (await store.pool.query("SELECT count(*)::int AS n FROM platform.agents WHERE school_id = $1 AND name = 'Sales line'", [sid])).rows[0].n;
    assert.strictEqual(n, 0, "nothing changes before Confirm");

    script.push(() => ({ role: "assistant", content: "Created Sales line. Open Agents to test it." }));
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/decide`, { approve: true });
    assert.strictEqual(r.status, 200, JSON.stringify(r.data));
    v = r.data.chat;
    assert.strictEqual(v.pending, null);
    const step = v.items.find((i) => i.type === "step" && i.write);
    assert.ok(step.ok, JSON.stringify(step));
    assert.ok(/^\/agents\/[0-9a-f-]{36}$/.test(step.link));
    n = (await store.pool.query("SELECT count(*)::int AS n FROM platform.agents WHERE school_id = $1 AND name = 'Sales line'", [sid])).rows[0].n;
    assert.strictEqual(n, 1);
    const audit = (await store.pool.query("SELECT count(*)::int AS n FROM platform.audit_log WHERE school_id = $1 AND action = 'agent.created' AND after->>'name' = 'Sales line'", [sid])).rows[0].n;
    assert.strictEqual(audit, 1, "audited like a change in the app");

    // Cancel: nothing happens, the model is told.
    script.push(() => ({ role: "assistant", content: "", tool_calls: [tc("c3", "set_agent_status", { agent_id: agent.id, status: "paused" })] }));
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/messages`, { text: "pause the front desk" });
    assert.strictEqual(r.data.chat.pending[0].summary, "Pause the agent");
    script.push((b) => { assert.ok(b.messages.some((m) => m.role === "tool" && m.content.includes("Cancel"))); return { role: "assistant", content: "OK, left it on." }; });
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/decide`, { approve: false });
    assert.strictEqual((await store.agents.get(sid, agent.id)).status, "active");
    assert.ok(r.data.chat.items.some((i) => i.type === "step" && i.cancelled));

    // A tool can't reach another school, even if the model passes its id.
    script.push(() => ({ role: "assistant", content: "", tool_calls: [tc("c4", "list_agents", { school_id: other.id })] }));
    script.push((b) => { const m = b.messages.find((x) => x.tool_call_id === "c4"); assert.ok(!m.content.includes(other.id)); return { role: "assistant", content: "Here they are." }; });
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/messages`, { text: "list agents" });
    assert.strictEqual(r.status, 200);

    // Errors from the API come back to the model, not as a crash.
    script.push(() => ({ role: "assistant", content: "", tool_calls: [tc("c5", "update_agent", { agent_id: agent.id, provider: "nope" })] }));
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/messages`, { text: "switch provider" });
    script.push(() => ({ role: "assistant", content: "That didn't work." }));
    r = await asOwner("POST", `/platform/api/conductor/chats/${chat.id}/decide`, { approve: true });
    const failed = r.data.chat.items.filter((i) => i.type === "step" && i.write && !i.ok && !i.cancelled).pop();
    assert.ok(failed && /Provider/.test(failed.error), JSON.stringify(failed));

    // History is per user.
    assert.strictEqual((await asOwner("GET", "/platform/api/conductor/chats")).data.chats.length, 1);
    assert.strictEqual((await asSuper("GET", `/platform/api/conductor/chats/${chat.id}`)).status, 404);
    assert.strictEqual((await asOwner("DELETE", `/platform/api/conductor/chats/${chat.id}`)).status, 200);
  });

  await t.test("conductor: opened from an agent, edits its prompt without losing the rest", async () => {
    const long = "# Role\nYou answer the phone.\n\n# Rules\nBe formal.\n\n" + "Keep this line exactly.\n".repeat(1200);   // ~29k characters
    await asOwner("PATCH", `/platform/api/schools/${sid}/agents/${agent.id}`, { instructions: long, tools: { book: true, lookup: true } });
    const foreign = (await asSuper("POST", `/platform/api/schools/${other.id}/agents`, { name: "Not yours", template: "blank" })).data.agent;
    assert.strictEqual((await asOwner("POST", "/platform/api/conductor/chats", { agent_id: foreign.id })).status, 404, "not another school's agent");
    const cid = (await asOwner("POST", "/platform/api/conductor/chats", { agent_id: agent.id })).data.chat.id;
    const say = (text) => asOwner("POST", `/platform/api/conductor/chats/${cid}/messages`, { text });

    script.push((b) => {
      assert.ok(b.messages[0].content.includes(agent.id), "it knows which agent is open");
      return { role: "assistant", content: "", tool_calls: [tc("e1", "get_agent", { agent_id: agent.id })] };
    });
    script.push((b) => {
      assert.ok(!b.messages.find((m) => m.tool_call_id === "e1").content.includes("(cut)"), "the whole prompt is read");
      return { role: "assistant", content: "", tool_calls: [tc("e2", "update_agent", { agent_id: agent.id, instructions: "# Role\nShort." })] };
    });
    script.push((b) => {
      assert.ok(b.messages.find((m) => m.tool_call_id === "e2").content.includes("edit_agent_prompt"), "a long prompt can't be replaced whole");
      return { role: "assistant", content: "", tool_calls: [tc("e3", "edit_agent_prompt", { agent_id: agent.id, edits: [{ find: "Keep this line exactly.", replace: "x" }] })] };
    });
    script.push((b) => {
      assert.ok(b.messages.find((m) => m.tool_call_id === "e3").content.includes("1200 times"), "an unclear edit is refused");
      return { role: "assistant", content: "", tool_calls: [tc("e4", "edit_agent_prompt", { agent_id: agent.id, edits: [{ find: "Be formal.", replace: "Be warm and brief. $& $1" }] })] };
    });
    let r = await say("make it friendlier");
    assert.strictEqual(r.status, 200, JSON.stringify(r.data));
    assert.strictEqual(r.data.chat.pending.length, 1);
    assert.deepStrictEqual(r.data.chat.pending[0].details.map((d) => d.label), ["Change", "To"]);
    assert.ok(!r.data.chat.items.some((i) => i.write), "mistakes it corrected itself aren't shown");
    r = await asOwner("POST", `/platform/api/conductor/chats/${cid}/decide`, { approve: true });
    assert.strictEqual((await store.agents.get(sid, agent.id)).instructions, long.replace("Be formal.", () => "Be warm and brief. $& $1"));

    // one tool permission changes; the others stay
    script.push(() => ({ role: "assistant", content: "", tool_calls: [tc("e5", "update_agent", { agent_id: agent.id, tools: { book: false } })] }));
    r = await say("stop it booking");
    assert.strictEqual(r.data.chat.pending[0].details[0].value, "book off");
    await asOwner("POST", `/platform/api/conductor/chats/${cid}/decide`, { approve: true });
    const tools = (await store.agents.get(sid, agent.id)).tools;
    assert.strictEqual(tools.book, false); assert.strictEqual(tools.lookup, true);

    // a cut-off answer is retried, and a model failure doesn't leave the message half in the chat
    script.push(() => ({ role: "assistant", content: "", tool_calls: [{ id: "e6", type: "function", function: { name: "update_agent", arguments: '{"agent_id":"' } }] }));
    script.push((b) => { JSON.parse(b.messages.find((m) => (m.tool_calls || []).some((c) => c.id === "e6")).tool_calls[0].function.arguments); return { role: "assistant", content: "Smaller then." }; });
    assert.strictEqual((await say("rewrite it")).status, 200);
    script.push(() => { throw new Error("model down"); });
    assert.strictEqual((await say("hello?")).status, 502);
    const items = (await asOwner("GET", `/platform/api/conductor/chats/${cid}`)).data.chat.items;
    assert.ok(!items.some((i) => i.text === "hello?"));

    // a long chat never starts in the middle of a tool step
    for (let i = 0; i < 24; i++) { script.push(() => ({ role: "assistant", content: "", tool_calls: [tc(`l${i}a`, "list_agents", {}), tc(`l${i}b`, "list_templates", {})] })); script.push((b) => { assert.notStrictEqual(b.messages[1].role, "tool"); return { role: "assistant", content: "ok" }; }); assert.strictEqual((await say("again " + i)).status, 200); }
  });

  await t.test("conductor: platform admin works across schools and can create a dialer campaign", async () => {
    const r0 = await asSuper("POST", "/platform/api/conductor/chats", {});
    assert.strictEqual(r0.data.chat.school_id, null);
    const cid = r0.data.chat.id;
    script.push((b) => { assert.ok(b.tools.some((x) => x.function.name === "list_schools")); return { role: "assistant", content: "", tool_calls: [tc("s1", "list_schools", { q: "Lane " + tag })] }; });
    script.push((b) => { assert.ok(b.messages.find((x) => x.tool_call_id === "s1").content.includes(sid)); return { role: "assistant", content: "", tool_calls: [tc("s2", "create_campaign", { school_id: sid, name: "Missed calls", kind: "auto", agent_id: agent.id, phone_number_id: num.id, rules: { missed: true }, delay_minutes: 0, start: true })] }; });
    let r = await asSuper("POST", `/platform/api/conductor/chats/${cid}/messages`, { text: "set up missed-call callbacks for Lane" });
    assert.strictEqual(r.data.chat.pending[0].summary, 'Create the auto-enroll campaign "Missed calls" and start it');
    r = await asSuper("POST", `/platform/api/conductor/chats/${cid}/decide`, { approve: true });
    const step = r.data.chat.items.find((i) => i.write);
    assert.ok(step.ok, JSON.stringify(step));
    const { rows } = await store.pool.query("SELECT kind, status, enroll FROM platform.campaigns WHERE school_id = $1 AND name = 'Missed calls'", [sid]);
    assert.strictEqual(rows[0].kind, "auto"); assert.strictEqual(rows[0].status, "active"); assert.strictEqual(rows[0].enroll.rules.missed, true);
  });
});
