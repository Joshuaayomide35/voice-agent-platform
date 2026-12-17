"use strict";
// Call logs to the DSS CRM. One address for the whole platform (set by the platform admin);
// every finished call of every school is posted there, with the school's CRM school ID,
// so the CRM files it under the right school.
//
//   POST <url>   Content-Type: application/json
//   X-DSS-Event: call.log
//   X-DSS-Delivery: <uuid>          same on every retry: use it to skip duplicates
//   X-DSS-Timestamp: <unix seconds>
//   X-DSS-Signature: v1=<hex HMAC-SHA256(secret, timestamp + "." + raw body)>
// 2xx = delivered. Anything else, or no answer in 10 s, is retried: 30 s, 1 min, 2 min ... up to 6 h, 8 tries.
const crypto = require("crypto");
const log = require("../log");
const { backoffMs, MAX_ATTEMPTS } = require("./webhooks");

const KEY = "crm_call_logs";
const DEFAULTS = { enabled: false, url: "", include_transcript: true, include_test_calls: false, secret_enc: null, secret_hint: "" };
const sign = (secret, ts, body) => "v1=" + crypto.createHmac("sha256", secret).update(ts + "." + body).digest("hex");
const bad = (status, message) => Object.assign(new Error(message), { status, problems: [message] });
const ROLE = { user: "caller", agent: "agent", system: "system" };

function createCrmLogs({ pool, secrets, fetchImpl = globalThis.fetch, now = () => new Date() }) {
  const q = (sql, args) => pool.query(sql, args);

  async function settings() {
    const r = await q("SELECT value, updated_at FROM platform.platform_settings WHERE key = $1", [KEY]);
    return { ...DEFAULTS, ...(r.rows[0] ? r.rows[0].value : {}), updated_at: r.rows[0] ? r.rows[0].updated_at : null };
  }
  async function save(value, userId) {
    const { updated_at, ...v } = value; // eslint-disable-line no-unused-vars
    await q(`INSERT INTO platform.platform_settings (key, value, updated_by) VALUES ($1, $2, $3)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`, [KEY, JSON.stringify(v), userId || null]);
  }
  // What the admin app sees: never the secret itself.
  const view = (s) => ({ enabled: s.enabled, url: s.url, include_transcript: s.include_transcript, include_test_calls: s.include_test_calls,
    secret_set: !!s.secret_enc, secret_hint: s.secret_hint, updated_at: s.updated_at, ready: !!(s.enabled && s.url && s.secret_enc) });

  async function update(body, userId) {
    const s = await settings();
    if (body.url !== undefined) {
      const url = String(body.url || "").trim();
      if (url) {
        let u; try { u = new URL(url); } catch (_) { throw bad(400, "Enter a full web address, like https://crm.example.com/voice/call-logs."); }
        if (u.protocol !== "https:") throw bad(400, "The address must start with https://.");
        if (u.username || u.password) throw bad(400, "Don't put a login in the address. Use the signing secret instead.");
      }
      s.url = url;
    }
    for (const k of ["enabled", "include_transcript", "include_test_calls"]) if (body[k] !== undefined) s[k] = !!body[k];
    if (s.enabled && !s.url) throw bad(400, "Add the CRM address before turning call logs on.");
    let secret = null;
    if (s.enabled && !s.secret_enc) secret = newSecret(s);
    await save(s, userId);
    return { settings: view(s), secret };
  }
  function newSecret(s) {
    const secret = "whsec_" + crypto.randomBytes(24).toString("base64url");
    s.secret_enc = secrets.encrypt(secret);
    s.secret_hint = secret.slice(-4);
    return secret;
  }
  async function rotate(userId) {
    const s = await settings();
    const secret = newSecret(s);
    await save(s, userId);
    return { settings: view(s), secret };
  }

  // ---------- what goes to the CRM ----------
  async function payloadFor(callId, s, id) {
    const c = await q(`SELECT c.*, s.name AS school_name, s.crm_school_id, s.timezone FROM platform.calls c JOIN platform.schools s ON s.id = c.school_id WHERE c.id = $1`, [callId]);
    const call = c.rows[0];
    if (!call) return null;
    const out = {
      id, event: "call.log", version: 1, sent_at: now().toISOString(),
      school: { id: call.school_id, name: call.school_name, crm_school_id: call.crm_school_id || null, timezone: call.timezone },
      call: {
        id: call.id, channel: call.channel, direction: call.direction, from: call.from_number, to: call.to_number,
        caller_name: call.caller_name || null, agent_id: call.agent_id, agent_name: call.agent_name, provider: call.provider || null,
        status: call.status, end_reason: call.end_reason, outcome: call.outcome, summary: call.summary, mood: call.mood, mood_reason: call.mood_reason,
        needs_attention: call.needs_attention, callback_requested: call.callback_requested, after_hours: call.after_hours, is_test: call.is_test,
        started_at: call.created_at, answered_at: call.answered_at, ended_at: call.ended_at, duration_sec: call.duration_sec,
        minutes: Math.round((call.duration_sec / 60) * 100) / 100,
        cost: { total_usd: Number(call.cost_cents) / 100, ai_usd: Number((call.cost_detail || {}).ai || 0) / 100, phone_usd: Number((call.cost_detail || {}).carrier || 0) / 100 },
        extracted: call.extracted || null,
        campaign_id: call.campaign_id,
      },
    };
    const a = await q("SELECT kind, name, input, output, ok, at FROM platform.call_actions WHERE school_id = $1 AND call_id = $2 ORDER BY at LIMIT 100", [call.school_id, call.id]);
    out.actions = a.rows.map((x) => ({ kind: x.kind, name: x.name, ok: x.ok, at: x.at, input: x.input, output: x.output }));
    if (s.include_transcript) {
      const m = await q("SELECT role, agent_name, content, at FROM platform.call_messages WHERE school_id = $1 AND call_id = $2 ORDER BY seq LIMIT 2000", [call.school_id, call.id]);
      out.transcript = m.rows.map((x) => ({ speaker: ROLE[x.role] || x.role, agent_name: x.role === "agent" ? x.agent_name || call.agent_name : undefined, text: x.content, at: x.at }));
    }
    return out;
  }

  // After every finished call. Never throws: a CRM problem must not touch the call.
  async function queue(call) {
    try {
      if (!call || !call.id) return false;
      const s = await settings();
      if (!s.enabled || !s.url || !s.secret_enc) return false;
      if (call.is_test && !s.include_test_calls) return false;
      const id = crypto.randomUUID();
      const payload = await payloadFor(call.id, s, id);
      if (!payload) return false;
      const r = await q(`INSERT INTO platform.crm_log_deliveries (id, school_id, call_id, payload, next_retry_at) VALUES ($1,$2,$3,$4,$5)
        ON CONFLICT (call_id) WHERE call_id IS NOT NULL AND NOT is_test DO NOTHING`, [id, call.school_id, call.id, JSON.stringify(payload), now().toISOString()]);
      return r.rowCount > 0;
    } catch (e) { log.warn("crm_log_queue_failed", { code: e.code || e.name }); return false; }
  }

  async function attempt(d, s) {
    const at = now();
    let ok = false, code = null, error = null;
    // Production: the secret comes from Key Vault / the server settings; the encrypted copy is the preview fallback.
    const secret = process.env.CRM_LOG_SIGNING_SECRET || (s.secret_enc ? secrets.decrypt(s.secret_enc) : null);
    if (!s.url) error = "No CRM address set";
    else if (!secret) error = "Signing secret can't be read (check PLATFORM_ENCRYPTION_KEY)";
    else {
      const body = JSON.stringify(d.payload);
      const ts = String(Math.floor(at.getTime() / 1000));
      const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 10000);
      try {
        const r = await fetchImpl(s.url, { method: "POST", redirect: "error", signal: ctrl.signal, body, headers: {
          "Content-Type": "application/json", "User-Agent": "DSS-Voice-CallLogs/1.0",
          "X-DSS-Event": "call.log", "X-DSS-Delivery": d.id, "X-DSS-Timestamp": ts, "X-DSS-Signature": sign(secret, ts, body) } });
        code = r.status; ok = r.ok;
        if (!ok) error = "The CRM answered HTTP " + r.status;
        try { await r.text(); } catch (_) {}
      } catch (e) { error = e.name === "AbortError" ? "No answer within 10 seconds" : "Couldn't connect to the CRM address"; }
      finally { clearTimeout(timer); }
    }
    const attempts = d.attempts + 1;
    const final = ok ? "succeeded" : d.is_test || attempts >= MAX_ATTEMPTS ? "failed" : "pending";
    const next = ok || final === "failed" ? at : new Date(at.getTime() + backoffMs(attempts));
    await q(`UPDATE platform.crm_log_deliveries SET status = $2, attempts = $3, next_retry_at = $4, last_status = $5, last_error = $6,
      delivered_at = CASE WHEN $2 = 'succeeded' THEN $7::timestamptz ELSE delivered_at END WHERE id = $1`,
    [d.id, final, attempts, next.toISOString(), code, error, at.toISOString()]);
    return { ok, status: final, code, error, attempts };
  }

  async function tick(limit = 20) {
    const s = await settings();
    if (!s.enabled) return 0;   // turned off: waiting logs stay queued until it's back on
    const r = await q(`UPDATE platform.crm_log_deliveries SET status = 'delivering'
      WHERE id IN (SELECT id FROM platform.crm_log_deliveries WHERE status = 'pending' AND next_retry_at <= $1 ORDER BY next_retry_at LIMIT $2 FOR UPDATE SKIP LOCKED)
      RETURNING id, school_id, payload, attempts, is_test`, [now().toISOString(), limit]);
    for (const d of r.rows) await attempt(d, s);
    await q("UPDATE platform.crm_log_deliveries SET status = 'pending' WHERE status = 'delivering' AND next_retry_at < $1", [new Date(now().getTime() - 5 * 60000).toISOString()]);
    return r.rows.length;
  }

  // "Send test log": a made-up call, sent right away, shown in the list.
  async function sendTest(schoolId) {
    const s = await settings();
    if (!s.url || !s.secret_enc) throw bad(400, "Add the CRM address and save first.");
    const sch = (await q("SELECT id, name, crm_school_id, timezone FROM platform.schools WHERE ($1::uuid IS NULL OR id = $1) ORDER BY created_at LIMIT 1", [schoolId || null])).rows[0];
    if (!sch) throw bad(400, "Create a school first.");
    const id = crypto.randomUUID();
    const t = now();
    const payload = { id, event: "call.log", version: 1, test: true, sent_at: t.toISOString(),
      school: { id: sch.id, name: sch.name, crm_school_id: sch.crm_school_id || null, timezone: sch.timezone },
      call: { id: "00000000-0000-4000-8000-000000000001", channel: "phone", direction: "inbound", from: "+15550100001", to: "+15550100002", caller_name: "Test Caller",
        agent_name: "Sales & Support", provider: "openai", status: "completed", outcome: "booked", summary: "Test log: a new student asked about prices and booked a first lesson.",
        mood: "happy", needs_attention: false, callback_requested: false, after_hours: false, is_test: true, started_at: new Date(t - 95000).toISOString(), ended_at: t.toISOString(),
        duration_sec: 95, minutes: 1.58, cost: { total_usd: 0.071, ai_usd: 0.055, phone_usd: 0.016 }, extracted: { lesson_type: "First lesson" } },
      actions: [{ kind: "tool", name: "book_lesson_or_class", ok: true, at: t.toISOString(), input: { lesson_type: "First lesson" }, output: { ok: true } }],
      transcript: s.include_transcript ? [{ speaker: "agent", text: "Hi, thanks for calling. How can I help?", at: t.toISOString() }, { speaker: "caller", text: "I'd like to book my first lesson.", at: t.toISOString() }] : undefined };
    await q("INSERT INTO platform.crm_log_deliveries (id, school_id, is_test, payload, status) VALUES ($1,$2,true,$3,'delivering')", [id, sch.id, JSON.stringify(payload)]);
    return { delivery_id: id, ...(await attempt({ id, payload, attempts: 0, is_test: true }, s)) };
  }

  async function retry(id) {
    const r = await q("UPDATE platform.crm_log_deliveries SET status = 'pending', next_retry_at = $2 WHERE id = $1 AND status IN ('failed','pending') AND NOT is_test RETURNING id", [id, now().toISOString()]);
    return r.rowCount > 0;
  }

  // Send calls from before call logs were on (or that were missed), last N days. Skips ones already sent.
  async function backfill(days) {
    const s = await settings();
    if (!s.enabled || !s.url || !s.secret_enc) throw bad(400, "Turn call logs on first.");
    const d = Math.max(1, Math.min(30, Math.round(Number(days) || 1)));
    const r = await q(`SELECT c.id, c.school_id, c.is_test FROM platform.calls c
      WHERE c.ended_at IS NOT NULL AND c.created_at >= $1 AND ($2 OR NOT c.is_test)
        AND NOT EXISTS (SELECT 1 FROM platform.crm_log_deliveries x WHERE x.call_id = c.id AND NOT x.is_test) ORDER BY c.created_at LIMIT 5000`,
    [new Date(now().getTime() - d * 86400000).toISOString(), s.include_test_calls]);
    let n = 0;
    for (const c of r.rows) if (await queue(c)) n++;
    return n;
  }

  async function recent({ status, limit = 50 } = {}) {
    const r = await q(`SELECT d.id, d.school_id, s.name AS school_name, d.call_id, d.is_test, d.status, d.attempts, d.last_status, d.last_error,
        d.next_retry_at, d.delivered_at, d.created_at, d.payload->'call'->>'summary' AS summary, d.payload->'call'->>'from' AS caller
      FROM platform.crm_log_deliveries d JOIN platform.schools s ON s.id = d.school_id
      WHERE ($1::text IS NULL OR d.status = $1) ORDER BY d.created_at DESC LIMIT $2`, [status || null, Math.min(200, limit)]);
    const c = await q(`SELECT count(*) FILTER (WHERE status = 'succeeded' AND created_at > now() - interval '7 days')::int AS sent_7d,
      count(*) FILTER (WHERE status IN ('pending','delivering'))::int AS waiting, count(*) FILTER (WHERE status = 'failed' AND NOT is_test)::int AS failed FROM platform.crm_log_deliveries`);
    return { deliveries: r.rows, counts: c.rows[0] };
  }

  let timer = null;
  function start(everyMs = 5000) {
    if (timer) return;
    timer = setInterval(() => tick().catch((e) => log.warn("crm_log_worker_error", { code: e.code || e.name })), everyMs);
    timer.unref();
  }
  function stop() { clearInterval(timer); timer = null; }

  return { settings: async () => view(await settings()), update, rotate, queue, tick, sendTest, retry, backfill, recent, start, stop, payloadFor, sign };
}

module.exports = { createCrmLogs, sign };
