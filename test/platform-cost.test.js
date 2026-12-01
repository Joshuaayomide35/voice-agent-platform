"use strict";
// Agents table phone numbers, exact OpenAI credit per call (token usage ->
// USD), and browser web calls saved to Calls.
//   TEST_DATABASE_URL=postgres://... node --test test/platform-cost.test.js
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { Pool } = require("pg");

const DB = process.env.TEST_DATABASE_URL;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "platform-cost-"));
fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky.");
process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0";
process.env.LOG_LEVEL = process.env.LOG_LEVEL || "error";
process.env.TELEPHONY_PUBLIC_URL = "https://voice.example.test";
process.env.TELEPHONY_SECRET = "test-secret";

const pricing = require("../src/platform/openai-pricing");
const { finalizeCall, costOf } = require("../src/platform/telephony/finalize");

// One Realtime response.done usage object.
const USAGE = {
  total_tokens: 2300, input_tokens: 1800, output_tokens: 500,
  input_token_details: { text_tokens: 1200, audio_tokens: 600, cached_tokens: 1000, cached_tokens_details: { text_tokens: 900, audio_tokens: 100 } },
  output_token_details: { text_tokens: 100, audio_tokens: 400 },
};

test("(b) OpenAI token usage -> USD, mini and full", () => {
  const acc = pricing.addUsage(null, USAGE);
  assert.deepEqual([acc.input_tokens, acc.output_tokens, acc.cached_tokens], [1800, 500, 1000]);
  assert.deepEqual([acc.text_in, acc.cached_text_in, acc.audio_in, acc.cached_audio_in, acc.text_out, acc.audio_out], [300, 900, 500, 100, 100, 400]);
  // mini: 300*0.6 + 900*0.3 + 500*10 + 100*0.3 + 100*2.4 + 400*20 = 13720 per 1M
  assert.equal(pricing.costFromUsage(acc, "gpt-realtime-mini"), 0.01372);
  // full: 300*4 + 900*0.4 + 500*32 + 100*0.4 + 100*24 + 400*64 = 45600 per 1M
  assert.equal(pricing.costFromUsage(acc, "gpt-realtime-2.1"), 0.0456);
  // Two responses add up.
  pricing.addUsage(acc, USAGE);
  assert.equal(pricing.costFromUsage(acc, "gpt-realtime-mini"), 0.02744);
  // Fallback when no usage: duration x the model's rate.
  assert.equal(pricing.costFromDuration(120, "gpt-realtime-mini"), 0.054);
  // The exact credit replaces the per-minute AI estimate; web calls have no carrier leg.
  const phone = costOf({ seconds: 61, direction: "inbound", provider: "openai", openaiUsd: 0.0456 }, { carrierIn: 0.85, carrierOut: 1.4, openai: 6, grok: 5 });
  assert.equal(phone.detail.ai, 4.56); assert.equal(phone.detail.carrier, 1.7); assert.equal(phone.cents, 6.26); assert.equal(phone.detail.estimate, false);
  const web = costOf({ seconds: 61, direction: "inbound", provider: "openai", openaiUsd: 0.0456, web: true }, { carrierIn: 0.85, carrierOut: 1.4, openai: 6, grok: 5 });
  assert.equal(web.cents, 4.56); assert.equal(web.detail.carrier, 0);
  // Estimates are ranges.
  const est = pricing.estimatePerMinute({ model: "gpt-realtime-mini", promptTokens: 1500, carrierCentsPerMin: 0.85 });
  assert.ok(est.low.total < est.high.total && est.low.carrier === 0.0085);
  const lat = pricing.estimateLatency({ model: "gpt-realtime-mini", phone: true, knowledge: true });
  assert.ok(lat.low >= 420 && lat.high > lat.low);
});

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const tag = crypto.randomBytes(3).toString("hex");

test("platform: phone numbers on agents, per-call OpenAI credit, web calls in Calls", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { hashPassword } = require("../src/admin");
  const fetchImpl = async (url) => {
    if (String(url) === "https://api.openai.com/v1/realtime/client_secrets") return new Response(JSON.stringify({ value: "ek_x", expires_at: 1 }), { status: 200 });
    return new Response("{}", { status: 404 });
  };
  process.env.OPENAI_API_KEY = "sk-test";
  const summarizeCall = async (messages) => ({ summary: messages.length ? "Caller asked about lessons." : "", mood: "neutral", outcome: "other" });
  const store = createStore({ connectionString: DB });
  const pool = new Pool({ connectionString: DB });
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, fetchImpl, summarizeCall,
    env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { delete process.env.OPENAI_API_KEY; await svc.close(); await store.close(); await pool.end(); });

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
  const S = await store.platform.createSchool({ name: "Cost School " + tag, crm_school_id: "cost-" + tag, timezone: "UTC", features: { phone_calls: true } });
  const O = await store.platform.createSchool({ name: "Other Cost " + tag, crm_school_id: "costo-" + tag, timezone: "UTC", features: { phone_calls: true } });
  const admin = await store.school.addMember(S.id, { email: `cost-a-${tag}@example.com`, name: "Admin", role: "school_admin" });
  await store.users.setPassword(admin.id, hashPassword(pw));
  const other = await store.school.addMember(O.id, { email: `cost-o-${tag}@example.com`, name: "Other", role: "school_admin" });
  await store.users.setPassword(other.id, hashPassword(pw));
  const asA = browser(), asO = browser();
  await asA("POST", "/platform/api/auth/login", { email: admin.email, password: pw });
  await asO("POST", "/platform/api/auth/login", { email: other.email, password: pw });
  const AG = `/platform/api/schools/${S.id}/agents`;
  const agent = (await asA("POST", AG, { name: "Front desk", template: "blank", instructions: "You answer calls for {{school_name}}." })).data.agent;
  const spare = (await asA("POST", AG, { name: "Spare", template: "blank" })).data.agent;

  await t.test("(a) agents list returns connected phone numbers", async () => {
    const n = (k) => "+1650" + String(2000000 + ((parseInt(tag, 16) * 3 + k) % 7999999)).padStart(7, "0").slice(0, 7);
    for (const [e164, a] of [[n(1), agent.id], [n(2), agent.id], [n(3), null]]) {
      await pool.query("INSERT INTO platform.phone_numbers (id, school_id, e164, agent_id) VALUES ($1,$2,$3,$4)", [crypto.randomUUID(), S.id, e164, a]);
    }
    const list = (await asA("GET", AG)).data.agents;
    const fd = list.find((a) => a.id === agent.id);
    assert.deepEqual(fd.phone_numbers, [n(1), n(2)].sort());
    assert.deepEqual(list.find((a) => a.id === spare.id).phone_numbers, []);
    // Agent details strip: per-minute cost includes the phone leg, ranges are ordered.
    const d = (await asA("GET", `${AG}/${agent.id}/details`)).data;
    assert.ok(d.cost.phone && d.cost.low.carrier > 0 && d.cost.low.total <= d.cost.high.total);
    assert.ok(d.latency.low < d.latency.high && d.tokens.low < d.tokens.high);
    const d2 = (await asA("GET", `${AG}/${spare.id}/details`)).data;
    assert.equal(d2.cost.low.carrier, 0);
    assert.equal((await asO("GET", `/platform/api/schools/${S.id}/agents/${agent.id}/details`)).status, 403);
  });

  await t.test("(b) phone call finalize uses the exact OpenAI credit", async () => {
    const tel = svc.platform ? svc.platform.telephony.tel : null;
    assert.ok(tel, "telephony store");
    const row = await tel.calls.create(S.id, { agent_id: agent.id, agent_name: agent.name, channel: "phone", direction: "inbound", provider: "openai", status: "in_progress", from_number: "+15550001111", to_number: "+15550002222" });
    const started = new Date(Date.now() - 90000);
    const acc = pricing.addUsage(null, USAGE);
    await tel.calls.update(S.id, row.id, { answered_at: started.toISOString(), openai_cost_usd: pricing.costFromUsage(acc, "gpt-realtime-mini"), input_tokens: acc.input_tokens, output_tokens: acc.output_tokens, cached_tokens: acc.cached_tokens, avg_latency_ms: 640 });
    const done = await finalizeCall({ tel, schoolId: S.id, callId: row.id, endedAt: new Date(started.getTime() + 90000), rateTable: { carrierIn: 0.85, carrierOut: 1.4, openai: 6, grok: 5 } });
    assert.equal(done.duration_sec, 90);
    assert.equal(done.openai_cost_usd, 0.01372);
    assert.equal(done.cost_detail.ai, 1.372);       // cents
    assert.equal(done.cost_detail.carrier, 1.7);    // 2 started minutes
    assert.equal(done.cost_cents, 3.072);
    assert.equal(done.cost_detail.estimate, false);
  });

  await t.test("(c) web calls are saved with cost, tokens and summary, and listed in Calls", async () => {
    const start = (await asA("POST", `${AG}/${agent.id}/web-call`)).data;
    assert.equal(start.client_secret, "ek_x");
    const end = await asA("POST", `${AG}/${agent.id}/web-call/${start.call_id}/end`, {
      reason: "user_ended", seconds: 0,
      transcript: [{ role: "agent", content: "Hi, Front desk here." }, { role: "user", content: "Do you have lessons on Saturday?" }],
      usage: [USAGE, USAGE], latencies: [500, 700],
    });
    assert.equal(end.status, 200);
    assert.ok(end.data.call_id);
    assert.equal(end.data.call.openai_cost_usd, 0.02744);
    // A second end (page unload after the button) does not make a second row.
    const again = await asA("POST", `${AG}/${agent.id}/web-call/${start.call_id}/end`, { transcript: [] });
    assert.equal(again.data.call_id, end.data.call_id);

    const P = `/platform/api/schools/${S.id}`;
    const all = (await asA("GET", `${P}/calls`)).data.calls;
    const c = all.find((x) => x.id === end.data.call_id);
    assert.ok(c, "web call shows in Calls by default");
    assert.equal(c.channel, "web"); assert.equal(c.is_test, true);
    assert.equal(c.openai_cost_usd, 0.02744);
    assert.equal(c.cost_cents, 2.744, "web call: OpenAI credit only, no carrier");
    assert.deepEqual([c.input_tokens, c.output_tokens, c.cached_tokens, c.avg_latency_ms], [3600, 1000, 2000, 600]);
    assert.ok(all.some((x) => x.channel === "phone"), "phone calls listed too");
    assert.ok((await asA("GET", `${P}/calls?channel=web`)).data.calls.every((x) => x.channel === "web"));
    const one = (await asA("GET", `${P}/calls/${c.id}`)).data;
    const call = one.call || one;
    assert.equal(call.summary, "Caller asked about lessons.");
    assert.equal(call.status, "completed");
    assert.ok((one.messages || []).length === 2 || (call.messages || []).length === 2);

    // A silent call (nobody spoke, no usage) is still saved, priced by duration.
    const s2 = (await asA("POST", `${AG}/${agent.id}/web-call`)).data;
    const e2 = (await asA("POST", `${AG}/${agent.id}/web-call/${s2.call_id}/end`, { reason: "closed" })).data;
    assert.ok(e2.call_id);
    const silent = (await asA("GET", `${P}/calls`)).data.calls.find((x) => x.id === e2.call_id);
    assert.ok(silent && silent.channel === "web");
    assert.ok(silent.openai_cost_usd >= 0);
    // Another school can't see it.
    assert.equal((await asO("GET", `/platform/api/schools/${O.id}/calls/${c.id}`)).status, 404);
  });
});
