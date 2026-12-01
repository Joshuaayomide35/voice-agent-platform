"use strict";
// Signed webhooks with retries.
//
// emit(schoolId, event, data) queues one delivery per active webhook of that
// school subscribed to the event. The background worker (tick) sends them.
//
// Every request:
//   POST <url>   Content-Type: application/json
//   X-Platform-Event:     call.ended
//   X-Platform-Delivery:  <uuid>      same on every retry -> use it to de-duplicate
//   X-Platform-Timestamp: <unix seconds of this attempt>
//   X-Platform-Signature: v1=<hex HMAC-SHA256(secret, timestamp + "." + raw body)>
// 2xx = delivered. Anything else (or no answer in 10 s) is retried with
// exponential back-off: 30 s, 1 min, 2 min, 4 min ... up to 6 h, 8 attempts.
const crypto = require("crypto");
const log = require("../log");

const EVENTS = ["call.started", "call.ended", "booking.created", "message.taken", "needs_attention"];
const MAX_ATTEMPTS = 8;
const backoffMs = (attempt) => Math.min(6 * 3600000, 30000 * 2 ** Math.max(0, attempt - 1));
const sign = (secret, ts, body) => "v1=" + crypto.createHmac("sha256", secret).update(ts + "." + body).digest("hex");

const SAMPLES = {
  "call.started": { call: { id: "00000000-0000-4000-8000-000000000001", direction: "inbound", from: "+15550100001", to: "+15550100002", agent_id: null, agent_name: "Front Desk", status: "in_progress", started_at: "2026-12-01T10:00:00Z" } },
  "call.ended": { call: { id: "00000000-0000-4000-8000-000000000001", direction: "inbound", from: "+15550100001", to: "+15550100002", agent_name: "Front Desk", status: "completed", outcome: "booked", summary: "Test event: a student booked a road test prep lesson.", mood: "happy", duration_sec: 95, cost_cents: 7.1, needs_attention: false, ended_at: "2026-12-01T10:01:35Z" } },
  "booking.created": { call_id: "00000000-0000-4000-8000-000000000001", lesson: { lesson_id: "L-1001", person_id: "S-42", start: "2026-12-05T10:00", lesson_type: "road test prep", location: "Main office" } },
  "message.taken": { call_id: "00000000-0000-4000-8000-000000000001", message: { caller_name: "Ana Lopez", callback_number: "+15550100001", message: "Please call me about my certificate.", wants_callback: true } },
  "needs_attention": { call: { id: "00000000-0000-4000-8000-000000000001", outcome: "message_taken", summary: "Test event: caller asked for a callback.", callback_requested: true } },
};

function createWebhooks({ pool, secrets, fetchImpl = globalThis.fetch, now = () => new Date(), allowPrivate = process.env.CRM_ALLOW_PRIVATE_URLS === "1" }) {
  const q = (t, p) => pool.query(t, p);
  const HOOK = "id, school_id, url, description, events, secret_ref, active, created_at, updated_at";

  function checkUrl(url) {
    let u; try { u = new URL(url); } catch (_) { throw Object.assign(new Error("bad"), { status: 400, problems: ["The webhook URL is not valid."] }); }
    if (allowPrivate) return u.toString();
    if (u.protocol !== "https:" || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[)/i.test(u.hostname) || /\.(local|internal)$/i.test(u.hostname)) throw Object.assign(new Error("bad"), { status: 400, problems: ["Use a public https:// address for the webhook."] });
    return u.toString();
  }

  const hooks = {
    async list(schoolId) {
      const r = await q(`SELECT ${HOOK}, (SELECT json_build_object('status', d.status, 'at', coalesce(d.delivered_at, d.created_at), 'code', d.last_status) FROM platform.webhook_deliveries d WHERE d.school_id = w.school_id AND d.webhook_id = w.id ORDER BY d.created_at DESC LIMIT 1) AS last_delivery
        FROM platform.webhooks w WHERE school_id = $1 ORDER BY created_at`, [schoolId]);
      return r.rows;
    },
    async get(schoolId, id) {
      const r = await q(`SELECT ${HOOK} FROM platform.webhooks WHERE school_id = $1 AND id = $2`, [schoolId, id]);
      return r.rows[0] || null;
    },
    // secretRef given = platform admin picked a Key Vault name; otherwise a secret is generated and stored encrypted.
    async create(schoolId, { url, events, description, secretRef }) {
      const id = crypto.randomUUID();
      let ref = secretRef, secret = null;
      if (!ref) { secret = "whsec_" + crypto.randomBytes(24).toString("base64url"); ref = await secrets.set(schoolId, secrets.newName("WEBHOOK"), secret); }
      await q("INSERT INTO platform.webhooks (id, school_id, url, description, events, secret_ref) VALUES ($1,$2,$3,$4,$5,$6)", [id, schoolId, checkUrl(url), description || "", events, ref]);
      return { webhook: await hooks.get(schoolId, id), secret };
    },
    async update(schoolId, id, p) {
      const sets = [], vals = [schoolId, id];
      if (p.url !== undefined) { vals.push(checkUrl(p.url)); sets.push("url = $" + vals.length); }
      if (p.events !== undefined) { vals.push(p.events); sets.push("events = $" + vals.length); }
      if (p.description !== undefined) { vals.push(p.description); sets.push("description = $" + vals.length); }
      if (p.active !== undefined) { vals.push(!!p.active); sets.push("active = $" + vals.length); }
      if (sets.length) await q(`UPDATE platform.webhooks SET ${sets.join(", ")}, updated_at = now() WHERE school_id = $1 AND id = $2`, vals);
      return hooks.get(schoolId, id);
    },
    async remove(schoolId, id) {
      const h = await hooks.get(schoolId, id);
      if (!h) return 0;
      await q("DELETE FROM platform.webhooks WHERE school_id = $1 AND id = $2", [schoolId, id]);
      if (secrets.isSchoolName(h.secret_ref)) await secrets.remove(schoolId, h.secret_ref);
      return 1;
    },
    async secret(schoolId, id) {
      const h = await hooks.get(schoolId, id);
      return h ? secrets.get(h.secret_ref, schoolId) : null;
    },
    async rotate(schoolId, id) {
      const h = await hooks.get(schoolId, id);
      if (!h) return null;
      const secret = "whsec_" + crypto.randomBytes(24).toString("base64url");
      const ref = secrets.isSchoolName(h.secret_ref) ? h.secret_ref : secrets.newName("WEBHOOK");
      await secrets.set(schoolId, ref, secret);
      await q("UPDATE platform.webhooks SET secret_ref = $3, updated_at = now() WHERE school_id = $1 AND id = $2", [schoolId, id, ref]);
      return secret;
    },
    async deliveries(schoolId, webhookId, limit = 50) {
      const r = await q(`SELECT id, event, status, attempts, next_retry_at, last_status, last_error, attempt_log, is_test, created_at, delivered_at, payload
        FROM platform.webhook_deliveries WHERE school_id = $1 AND webhook_id = $2 ORDER BY created_at DESC LIMIT $3`, [schoolId, webhookId, limit]);
      return r.rows;
    },
    async retry(schoolId, deliveryId) {
      const r = await q("UPDATE platform.webhook_deliveries SET status = 'pending', next_retry_at = $3 WHERE school_id = $1 AND id = $2 AND status IN ('failed','pending') RETURNING id", [schoolId, deliveryId, now().toISOString()]);
      return r.rowCount > 0;
    },
  };

  function envelope(id, event, schoolId, crmSchoolId, data, at) {
    return { id, event, created_at: at.toISOString(), school_id: schoolId, crm_school_id: crmSchoolId || null, data };
  }

  // Queue an event for every subscribed webhook. Never throws (events must not break calls).
  async function emit(schoolId, event, data, { crmSchoolId } = {}) {
    try {
      const r = await q("SELECT w.id, s.crm_school_id FROM platform.webhooks w JOIN platform.schools s ON s.id = w.school_id WHERE w.school_id = $1 AND w.active AND ($2 = ANY (w.events) OR '*' = ANY (w.events))", [schoolId, event]);
      const at = now();
      for (const h of r.rows) {
        const id = crypto.randomUUID();
        await q("INSERT INTO platform.webhook_deliveries (id, webhook_id, school_id, event, payload, next_retry_at) VALUES ($1,$2,$3,$4,$5,$6)",
          [id, h.id, schoolId, event, JSON.stringify(envelope(id, event, schoolId, crmSchoolId || h.crm_school_id, data, at)), at.toISOString()]);
      }
      return r.rowCount;
    } catch (e) { log.warn("webhook_emit_failed", { event, code: e.code || e.name }); return 0; }
  }

  async function attempt(d) {
    const hook = await hooks.get(d.school_id, d.webhook_id);
    const at = now();
    const entry = { at: at.toISOString(), attempt: d.attempts + 1 };
    let ok = false, code = null, error = null;
    if (!hook) error = "webhook removed";
    else {
      const secret = await secrets.get(hook.secret_ref, d.school_id);
      if (!secret) error = "signing secret not found (" + hook.secret_ref + ")";
      else {
        const body = JSON.stringify(d.payload);
        const ts = String(Math.floor(at.getTime() / 1000));
        const t0 = Date.now();
        const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 10000);
        try {
          const r = await fetchImpl(hook.url, { method: "POST", redirect: "error", signal: ctrl.signal, body, headers: {
            "Content-Type": "application/json", "User-Agent": "VoiceAgentPlatform-Webhooks/1.0",
            "X-Platform-Event": d.event, "X-Platform-Delivery": d.id, "X-Platform-Timestamp": ts, "X-Platform-Signature": sign(secret, ts, body),
          } });
          code = r.status; ok = r.ok;
          if (!ok) error = "HTTP " + r.status;
          try { await r.text(); } catch (_) {}
        } catch (e) { error = e.name === "AbortError" ? "timed out after 10 s" : "could not connect"; }
        finally { clearTimeout(timer); entry.ms = Date.now() - t0; }
      }
    }
    entry.status = code; if (error) entry.error = error;
    const attempts = d.attempts + 1;
    const final = ok ? "succeeded" : attempts >= MAX_ATTEMPTS || !hook ? "failed" : "pending";
    const next = ok || final === "failed" ? at : new Date(at.getTime() + backoffMs(attempts));
    await q(`UPDATE platform.webhook_deliveries SET status = $3, attempts = $4, next_retry_at = $5, last_status = $6, last_error = $7,
      attempt_log = (attempt_log || $8::jsonb), delivered_at = CASE WHEN $3 = 'succeeded' THEN $9::timestamptz ELSE delivered_at END WHERE school_id = $1 AND id = $2`,
    [d.school_id, d.id, final, attempts, next.toISOString(), code, error, JSON.stringify([entry]), at.toISOString()]);
    return { ok, status: final, code, error, attempts };
  }

  // Worker step: claim due deliveries (SKIP LOCKED) and send them.
  async function tick(limit = 20) {
    const r = await q(`UPDATE platform.webhook_deliveries SET status = 'delivering'
      WHERE id IN (SELECT id FROM platform.webhook_deliveries WHERE status = 'pending' AND next_retry_at <= $1 ORDER BY next_retry_at LIMIT $2 FOR UPDATE SKIP LOCKED)
      RETURNING id, webhook_id, school_id, event, payload, attempts`, [now().toISOString(), limit]);
    let sent = 0;
    for (const d of r.rows) { await attempt(d); sent++; }
    // A server that died mid-send: try again.
    await q("UPDATE platform.webhook_deliveries SET status = 'pending' WHERE status = 'delivering' AND next_retry_at < $1", [new Date(now().getTime() - 5 * 60000).toISOString()]);
    return sent;
  }

  // "Send test event": queued like a real one, then sent right away.
  async function sendTest(schoolId, webhookId, event) {
    const hook = await hooks.get(schoolId, webhookId);
    if (!hook) return null;
    const ev = EVENTS.includes(event) ? event : (hook.events.find((e) => EVENTS.includes(e)) || "call.ended");
    const id = crypto.randomUUID();
    const s = await q("SELECT crm_school_id FROM platform.schools WHERE id = $1", [schoolId]);
    const payload = envelope(id, ev, schoolId, s.rows[0] && s.rows[0].crm_school_id, { test: true, ...SAMPLES[ev] }, now());
    await q("INSERT INTO platform.webhook_deliveries (id, webhook_id, school_id, event, payload, is_test, status) VALUES ($1,$2,$3,$4,$5,true,'delivering')", [id, webhookId, schoolId, ev, JSON.stringify(payload)]);
    const res = await attempt({ id, webhook_id: webhookId, school_id: schoolId, event: ev, payload, attempts: 0 });
    return { delivery_id: id, event: ev, ...res };
  }

  let timer = null;
  function start(everyMs = 5000) {
    if (timer) return;
    timer = setInterval(() => tick().catch((e) => log.warn("webhook_worker_error", { code: e.code || e.name })), everyMs);
    timer.unref();
  }
  function stop() { clearInterval(timer); timer = null; }

  return { hooks, emit, tick, sendTest, start, stop, sign, EVENTS, SAMPLES };
}

module.exports = { createWebhooks, sign, EVENTS, backoffMs, MAX_ATTEMPTS };
