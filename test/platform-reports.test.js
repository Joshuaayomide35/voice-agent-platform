"use strict";
// Platform Phase 5: usage & cost roll-ups + CSV, the follow-ups queue with
// "mark as handled" (audited), email alerts (log fallback), Live Now, and
// analytics that never mix schools.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-reports.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-reports-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = process.env.LOG_LEVEL || "error";
process.env.TELEPHONY_SECRET = "test-secret";
delete process.env.RESEND_API_KEY; delete process.env.SENDGRID_API_KEY; delete process.env.SMTP_URL;

const { createService } = require("../src/server");
const { createStore } = require("../src/platform/store");
const { hashPassword } = require("../src/admin");
const { liveMood } = require("../src/platform/live-mood");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(3).toString("hex");
const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n, h = 15) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); d.setUTCHours(h, 0, 0, 0); return d; };

test("platform phase 5: reports", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const sent = [];
  const fetchImpl = async (url, opts = {}) => { sent.push({ url: String(url), body: opts.body }); return new Response("{}", { status: 200 }); };
  const store = createStore({ connectionString: DB });
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, fetchImpl, summarizeCall: null,
    env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  const P5 = svc.platform;
  t.after(async () => { await svc.close(); await store.close(); });

  function browser() {
    let cookie = "";
    return async function call(method, url, body) {
      const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      const text = await r.text();
      let data = null; try { data = JSON.parse(text); } catch (_) {}
      return { status: r.status, data, text, type: r.headers.get("content-type") || "" };
    };
  }

  // ---- two schools (UTC, so days are easy to check), people, agents ----
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Core " + tag, crm_school_id: "core5-" + tag, timezone: "UTC", features: { phone_calls: true } });
  const O = await store.platform.createSchool({ name: "Other " + tag, crm_school_id: "other5-" + tag, timezone: "UTC", features: { phone_calls: true } });
  const mk = async (sid, email, role) => { const u = sid ? await store.school.addMember(sid, { email, name: email.split("@")[0], role }) : await store.platform.addSuperAdmin({ email, name: "Platform Admin" }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  const admin = await mk(S.id, `r-admin-${tag}@example.com`, "school_admin");
  const staff = await mk(S.id, `r-staff-${tag}@example.com`, "school_staff");
  const oAdmin = await mk(O.id, `r-other-${tag}@example.com`, "school_admin");
  const sup = await mk(null, `r-super-${tag}@example.com`, "super_admin");
  const asA = browser(), asStaff = browser(), asO = browser(), asSup = browser();
  for (const [b, u] of [[asA, admin], [asStaff, staff], [asO, oAdmin], [asSup, sup]]) assert.equal((await b("POST", "/platform/api/auth/login", { email: u.email, password: pw })).status, 200);
  const sales = (await asA("POST", `/platform/api/schools/${S.id}/agents`, { template: "sales", name: "Sales" })).data.agent;
  const support = (await asA("POST", `/platform/api/schools/${S.id}/agents`, { template: "service", name: "Support" })).data.agent;
  const oAgent = (await asO("POST", `/platform/api/schools/${O.id}/agents`, { template: "sales", name: "Other sales" })).data.agent;

  // Calls written straight to the table (what finalize leaves behind).
  const q = (sql, p) => store.pool.query(sql, p);
  async function call(sid, agent, o) {
    const id = crypto.randomUUID();
    await q(`INSERT INTO platform.calls (id, school_id, agent_id, agent_name, channel, direction, provider, status, outcome, mood, needs_attention, callback_requested, duration_sec, answered_at, ended_at, created_at, is_test, from_number, end_reason)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14,$14,$15,$16,$17)`,
    [id, sid, agent.id, agent.name, o.channel || "phone", o.direction || "inbound", o.provider === undefined ? "grok" : o.provider, o.status || "completed", o.outcome || null, o.mood || null,
      !!o.attention, !!o.callback, o.sec || 0, o.at || daysAgo(1), !!o.test, o.from || "+15550001111", o.reason || "caller_hangup"]);
    return id;
  }

  await t.test("(a) usage: cost math, roll-up per day/agent, CSV, rates editable by platform admins only", async () => {
    // Day 2: grok inbound 61 s (2 phone minutes), openai outbound 30 s (1 minute), web chat 120 s (no phone part), a no-answer.
    const d2 = daysAgo(2);
    await call(S.id, sales, { sec: 61, at: d2, outcome: "booked" });
    await call(S.id, support, { sec: 30, at: d2, provider: "openai", direction: "outbound", outcome: "info_given" });
    await call(S.id, support, { sec: 120, at: d2, channel: "web", outcome: "info_given" });
    await call(S.id, sales, { sec: 0, at: d2, status: "no_answer", provider: null, direction: "outbound" });
    await call(O.id, oAgent, { sec: 600, at: d2 });

    // Rates: school admins can read, only platform admins change.
    assert.equal((await asA("PUT", `/platform/api/reports/rates?school=${S.id}`, { scope: "school", carrier_in: 1, carrier_out: 2, grok: 5, openai: 6 })).status, 403);
    assert.equal((await asSup("PUT", `/platform/api/reports/rates?school=${S.id}`, { scope: "school", carrier_in: -1, carrier_out: 2, grok: 5, openai: 6 })).status, 400);
    const put = await asSup("PUT", `/platform/api/reports/rates?school=${S.id}`, { scope: "school", carrier_in: 1, carrier_out: 2, grok: 5, openai: 6 });
    assert.equal(put.status, 200); assert.equal(put.data.rates.source, "school");
    const audit = await q("SELECT action FROM platform.audit_log WHERE school_id = $1 AND action = 'usage.rates_updated'", [S.id]);
    assert.equal(audit.rowCount, 1, "rate change audited");

    const day = iso(d2);
    const u = await asA("GET", `/platform/api/reports/usage?from=${day}&to=${day}&group=agent`);
    assert.equal(u.status, 200);
    // grok: 61s + 120s = 181 s -> 181/60*5 = 15.083 c; openai: 30/60*6 = 3 c; phone: 2*1 (in) + 1*2 (out) = 4 c
    assert.equal(u.data.totals.calls, 4);
    assert.equal(u.data.totals.carrier_minutes, 3);
    assert.equal(u.data.totals.ai_seconds, 211);
    assert.equal(u.data.totals.carrier_cents, 4);
    assert.equal(u.data.totals.ai_cents, 18.083);
    assert.equal(u.data.totals.total_cents, 22.083);
    assert.deepEqual(u.data.rows.map((r) => r.key).sort(), ["Sales", "Support"]);
    assert.ok(!JSON.stringify(u.data).includes("Other sales"), "other school's agent never appears");

    const web = await asA("GET", `/platform/api/reports/usage?from=${day}&to=${day}&channel=web`);
    assert.equal(web.data.totals.carrier_cents, 0, "web chats have no phone cost");

    // CSV: header, one line per day, a total.
    const csv = await asA("GET", `/platform/api/reports/usage?from=${day}&to=${day}&group=day&format=csv`);
    assert.match(csv.type, /text\/csv/);
    const lines = csv.text.trim().split("\r\n");
    assert.equal(lines[0], "date,calls,answered,ai_minutes,grok_minutes,openai_minutes,phone_minutes,ai_cost_usd,phone_cost_usd,total_cost_usd");
    assert.equal(lines[1], `${day},4,3,3.52,3.02,0.50,3,0.1808,0.0400,0.2208`);
    assert.match(lines[2], /^TOTAL,4,3,/);

    // A school admin asking for another school (or all) still gets their own.
    const sneaky = await asA("GET", `/platform/api/reports/usage?school=${O.id}&from=${day}&to=${day}`);
    assert.equal(sneaky.data.totals.calls, 4);
    assert.equal((await asA("GET", `/platform/api/reports/usage?group=school&from=${day}&to=${day}`)).status, 403);
    // Platform admin: every school, by school (the other school's day rolled up like call end does).
    await P5.usage.rollup(O.id, day, day);
    const all = await asSup("GET", `/platform/api/reports/usage?school=all&group=school&from=${day}&to=${day}`);
    assert.ok(all.data.rows.some((r) => r.key === "Other " + tag) && all.data.rows.some((r) => r.key === "Core " + tag));

    // Rate change recalculates what is already rolled up.
    await asSup("PUT", `/platform/api/reports/rates?school=${S.id}`, { scope: "school", carrier_in: 1, carrier_out: 2, grok: 10, openai: 6 });
    const u2 = await asA("GET", `/platform/api/reports/usage?from=${day}&to=${day}`);
    assert.equal(u2.data.totals.ai_cents, 33.167);
  });

  let flagged;
  await t.test("(b) follow-ups: queue, mark as handled with who/when in the audit log, email alert fallback", async () => {
    flagged = await call(S.id, sales, { sec: 90, callback: true, attention: true, outcome: "callback_requested", from: "+15557770000" });
    await call(O.id, oAgent, { sec: 40, attention: true });
    await q("INSERT INTO platform.call_actions (call_id, school_id, kind, name, input, output, ok) VALUES ($1,$2,'message','take_message',$3,'{}',true)",
      [flagged, S.id, JSON.stringify({ caller_name: "Ana Lopez", callback_number: "+15557770000", message: "Wants to move Friday's lesson", best_time: "after 5pm" })]);

    const open = await asA("GET", "/platform/api/reports/follow-ups");
    assert.equal(open.status, 200);
    const item = open.data.items.find((x) => x.id === flagged);
    assert.ok(item, "flagged call is in the queue");
    assert.equal(item.message.caller_name, "Ana Lopez");
    assert.ok(open.data.items.every((x) => x.school_id === S.id), "only this school's follow-ups");

    // Staff are view only; the other school can't touch it.
    assert.equal((await asStaff("POST", `/platform/api/reports/follow-ups/${flagged}/handled`, { handled: true })).status, 403);
    assert.equal((await asO("POST", `/platform/api/reports/follow-ups/${flagged}/handled`, { handled: true })).status, 403);

    const done = await asA("POST", `/platform/api/reports/follow-ups/${flagged}/handled`, { handled: true });
    assert.equal(done.status, 200); assert.ok(done.data.handled_at);
    const after = await asA("GET", "/platform/api/reports/follow-ups");
    assert.ok(!after.data.items.some((x) => x.id === flagged), "gone from the open queue");
    const handled = await asA("GET", "/platform/api/reports/follow-ups?state=handled");
    const h = handled.data.items.find((x) => x.id === flagged);
    assert.equal(h.handled_by_email, admin.email);
    const row = (await q("SELECT needs_attention, handled_by FROM platform.calls WHERE id = $1", [flagged])).rows[0];
    assert.equal(row.needs_attention, false); assert.equal(row.handled_by, admin.id);
    const a = (await q("SELECT user_email, action, target_id, at FROM platform.audit_log WHERE school_id = $1 AND action = 'call.handled' AND target_id = $2", [S.id, flagged])).rows;
    assert.equal(a.length, 1, "audit entry written");
    assert.equal(a[0].user_email, admin.email);
    assert.ok(a[0].at);
    // Re-open works too (and is audited).
    assert.equal((await asA("POST", `/platform/api/reports/follow-ups/${flagged}/handled`, { handled: false })).status, 200);
    assert.ok((await asA("GET", "/platform/api/reports/follow-ups")).data.items.some((x) => x.id === flagged));

    // Notifications: settings, bad address, alert goes to the log when no provider is set.
    const N = `/platform/api/schools/${S.id}/notifications`;
    assert.equal((await asA("PUT", N, { emails: "office@core.test, nope" })).status, 400);
    assert.equal((await asStaff("PUT", N, { emails: ["office@core.test"] })).status, 403);
    assert.equal((await asA("PUT", N, { emails: "office@core.test", on_callback: true, on_needs_attention: true })).status, 200);
    const g = await asA("GET", N);
    assert.deepEqual(g.data.settings.emails, ["office@core.test"]); assert.equal(g.data.provider, null);
    const c = (await q("SELECT c.*, false AS is_test FROM platform.calls c WHERE id = $1", [flagged])).rows[0];
    const res = await P5.notifier.callFlagged({ ...c, callback_requested: true });
    assert.equal(res.status, "logged");
    const log = (await asA("GET", N)).data.log;
    assert.equal(log[0].kind, "callback");
    assert.deepEqual(log[0].recipients, ["office@core.test"]);
    assert.match(log[0].subject, /Callback requested: Ana Lopez/);
    assert.match(log[0].body, /Wants to move Friday's lesson/);
    assert.equal((await asO("GET", N)).status, 403, "other school can't read our alert settings");

    // With Resend configured the same alert is sent.
    process.env.RESEND_API_KEY = "re_test";
    const r2 = await P5.notifier.callFlagged({ ...c, callback_requested: true });
    delete process.env.RESEND_API_KEY;
    assert.equal(r2.status, "sent"); assert.equal(r2.provider, "resend");
    const mail = sent.find((x) => x.url === "https://api.resend.com/emails");
    assert.deepEqual(JSON.parse(mail.body).to, ["office@core.test"]);
  });

  await t.test("(c) Live Now: phone calls and web chats, per school, transcript, takeover hook", async () => {
    assert.equal(liveMood([{ role: "user", content: "This is ridiculous, I want a manager" }]).mood, "frustrated");
    assert.equal(liveMood([{ role: "user", content: "Perfect, thanks!" }]).mood, "happy");
    const taken = [];
    const fakePhone = (sid, agent, school, lines) => ({
      call: { id: crypto.randomUUID(), school_id: sid, direction: "inbound", from_number: "+15551230000", agent_name: agent.name },
      school, agent, state: "live", transferring: false, provider: "grok", liveStarted: Date.now() - 42000, liveLog: lines,
      takeover: async (n, by) => { taken.push([n, by]); },
    });
    const p1 = fakePhone(S.id, sales, S, [{ role: "agent", content: "Thanks for calling!" }, { role: "user", content: "This is ridiculous, my lesson was cancelled twice." }]);
    const p2 = fakePhone(O.id, oAgent, O, [{ role: "user", content: "Hi" }]);
    P5.telephony.live.add(p1); P5.telephony.live.add(p2);
    const web = { id: "w" + tag, state: "live", startedAt: Date.now() - 5000, platformSchoolId: S.id, agentName: "Nicky", provider: "grok", identity: { firstName: "Mariya", schoolId: "core5-" + tag }, liveLog: [{ role: "user", content: "How do I add a student?" }] };
    P5.attachWebSessions(() => [web]);
    t.after(() => { P5.telephony.live.delete(p1); P5.telephony.live.delete(p2); P5.attachWebSessions(() => []); });

    const mine = await asA("GET", "/platform/api/reports/live");
    assert.equal(mine.status, 200);
    assert.deepEqual(mine.data.items.map((x) => x.channel).sort(), ["phone", "web"]);
    assert.ok(mine.data.items.every((x) => x.school_id === S.id), "only this school's live conversations");
    const ph = mine.data.items.find((x) => x.channel === "phone");
    assert.equal(ph.mood, "frustrated"); assert.equal(ph.attention, true); assert.equal(ph.agent_name, "Sales");
    assert.ok(Date.now() - Date.parse(ph.started_at) >= 41000, "start time drives the timer");
    assert.equal(mine.data.items.find((x) => x.channel === "web").caller, "Mariya");
    const theirs = await asO("GET", "/platform/api/reports/live");
    assert.deepEqual(theirs.data.items.map((x) => x.agent_name), ["Other sales"]);
    const every = await asSup("GET", "/platform/api/reports/live?school=all");
    assert.ok(every.data.items.length >= 3);

    // Transcript: own school only.
    const tr = await asA("GET", `/platform/api/reports/live/${ph.key}`);
    assert.equal(tr.data.transcript.length, 2);
    assert.equal((await asO("GET", `/platform/api/reports/live/${ph.key}`)).status, 403);
    assert.equal((await asA("GET", "/platform/api/reports/live/p_nope")).status, 404);
    // Takeover: phone only, needs a number, staff can't.
    assert.equal((await asA("POST", `/platform/api/reports/live/${ph.key}/takeover`, { number: "123" })).status, 400);
    assert.equal((await asStaff("POST", `/platform/api/reports/live/${ph.key}/takeover`, { number: "+15550009999" })).status, 403);
    assert.equal((await asA("POST", `/platform/api/reports/live/${ph.key}/takeover`, { number: "+1 555 000 9999" })).status, 202);
    assert.deepEqual(taken[0][0], "+15550009999");
    assert.equal((await asA("POST", `/platform/api/reports/live/w_${web.id}/takeover`, { number: "+15550009999" })).status, 501);
    assert.equal((await asA("POST", `/platform/api/reports/live/${ph.key}/listen`)).status, 501);

    // A web chat that ends is kept as a "web" call (counted in analytics and usage).
    const callId = await P5.webChatEnded(web, "user_ended");
    const saved = (await asA("GET", `/platform/api/schools/${S.id}/calls/${callId}`)).data;
    assert.equal(saved.call.channel, "web"); assert.equal(saved.call.caller_name, "Mariya");
    assert.deepEqual(saved.messages.map((m) => m.content), ["How do I add a student?"]);
  });

  await t.test("(d) analytics: KPIs with previous period, series, agents, never another school", async () => {
    // This period (last 7 days): seeded above. Previous 7 days: 2 calls.
    await call(S.id, sales, { sec: 300, at: daysAgo(9), outcome: "booked" });
    await call(S.id, sales, { sec: 0, at: daysAgo(10), status: "no_answer" });
    await call(S.id, sales, { sec: 50, at: daysAgo(1), test: true });   // test calls don't count
    const to = iso(new Date()), from = iso(daysAgo(6));
    const a = await asA("GET", `/platform/api/reports/analytics?from=${from}&to=${to}&school=${O.id}`);
    assert.equal(a.status, 200);
    assert.equal(a.data.school, S.id, "school users always get their own school");
    // 4 calls day 2, the callback call, the web chat just recorded = 6
    assert.equal(a.data.kpis.calls, 6);
    assert.equal(a.data.previous.calls, 2);
    assert.equal(a.data.kpis.bookings, 1);
    assert.equal(a.data.kpis.missed, 1);
    assert.equal(a.data.series.length, 7);
    assert.equal(a.data.series.reduce((s, p) => s + p.calls, 0), 6);
    assert.ok(a.data.agents.every((x) => ["Sales", "Support", "Nicky", ""].includes(x.agent_name) || x.agent_name === "Deleted agent"));
    assert.ok(!a.data.agents.some((x) => x.agent_name === "Other sales"));
    assert.equal(a.data.options.schools.length, 0, "school users don't get the school list");

    const ph = await asA("GET", `/platform/api/reports/analytics?from=${from}&to=${to}&channel=web`);
    assert.equal(ph.data.kpis.calls, 2);
    const ag = await asA("GET", `/platform/api/reports/analytics?from=${from}&to=${to}&agent=${support.id}`);
    assert.equal(ag.data.kpis.calls, 2);
    const wk = await asA("GET", `/platform/api/reports/analytics?from=${iso(daysAgo(29))}&to=${to}&bucket=week`);
    assert.ok(wk.data.series.length >= 5 && wk.data.series.length <= 6);

    const o = await asO("GET", `/platform/api/reports/analytics?from=${from}&to=${to}`);
    assert.equal(o.data.kpis.calls, 2, "other school sees only its own two calls");
    const all = await asSup("GET", `/platform/api/reports/analytics?from=${from}&to=${to}&school=all`);
    assert.ok(all.data.kpis.calls >= 8);
    assert.ok(all.data.options.schools.some((s) => s.id === O.id));
    const one = await asSup("GET", `/platform/api/reports/analytics?from=${from}&to=${to}&school=${O.id}`);
    assert.equal(one.data.kpis.calls, 2);
  });
});
