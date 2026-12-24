"use strict";
// Phone numbers, calls (+ transcript and actions), campaigns and contacts.
//
// Tenancy: every function takes schoolId FIRST and filters on it. The only
// exceptions are the entry points that FIND the school: numberByE164 (an
// inbound call to a number), callById/callBySid (carrier webhooks, which we
// verify by signature) and the campaign worker's claim (which then works per
// campaign with its school_id).
const crypto = require("crypto");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === "string" && UUID.test(v);
const must = (id) => { if (!isUuid(id)) throw Object.assign(new Error("school_id_required"), { status: 400 }); return id; };
const J = (v) => JSON.stringify(v == null ? {} : v);

const NUMBER_COLS = "n.id, n.school_id, n.e164, n.label, n.carrier, n.carrier_sid, n.credential_ref, n.audio_path, n.agent_id, n.status, n.source, n.forward_from, n.caller_id_e164, n.caller_id_status, n.sip_uri, n.created_at, n.updated_at";
const CALL_COLS = "c.id, c.school_id, c.agent_id, c.agent_name, c.phone_number_id, c.campaign_id, c.contact_id, c.channel, c.direction, c.from_number, c.to_number, c.carrier, c.carrier_call_sid, c.provider, c.status, c.end_reason, c.outcome, c.summary, c.mood, c.mood_reason, c.needs_attention, c.callback_requested, c.after_hours, c.is_test, c.answered_at, c.ended_at, c.duration_sec, c.cost_cents::float AS cost_cents, c.cost_detail, c.caller_name, c.handled_at, c.handled_by, c.extracted, c.openai_cost_usd::float AS openai_cost_usd, c.input_tokens, c.output_tokens, c.cached_tokens, c.avg_latency_ms, c.usage_detail, c.created_at";
const CAMPAIGN_COLS = "id, school_id, name, kind, enroll, agent_id, phone_number_id, status, schedule, quiet_hours, max_attempts, retry_minutes, retry_on, voicemail_action, max_concurrent, created_at, updated_at";

function telephonyStore(q, pool) {
  const numbers = {
    async list(schoolId) {
      const r = await q(`SELECT ${NUMBER_COLS}, a.name AS agent_name FROM platform.phone_numbers n LEFT JOIN platform.agents a ON a.id = n.agent_id AND a.school_id = n.school_id WHERE n.school_id = $1 ORDER BY n.created_at`, [must(schoolId)]);
      return r.rows;
    },
    async get(schoolId, id) {
      if (!isUuid(id)) return null;
      const r = await q(`SELECT ${NUMBER_COLS} FROM platform.phone_numbers n WHERE n.school_id = $1 AND n.id = $2`, [must(schoolId), id]);
      return r.rows[0] || null;
    },
    // Entry point for inbound calls: the number decides the school.
    async byE164(e164) {
      const r = await q(`SELECT ${NUMBER_COLS} FROM platform.phone_numbers n WHERE n.e164 = $1`, [String(e164 || "")]);
      return r.rows[0] || null;
    },
    async create(schoolId, n) {
      const r = await q(`INSERT INTO platform.phone_numbers (id, school_id, e164, label, carrier, carrier_sid, credential_ref, audio_path, agent_id, status)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [crypto.randomUUID(), must(schoolId), n.e164, n.label || "", n.carrier || "twilio", n.carrier_sid || null, n.credential_ref || "TWILIO", n.audio_path || "relay", n.agent_id || null, n.status || "active"]);
      return numbers.get(schoolId, r.rows[0].id);
    },
    async update(schoolId, id, patch) {
      const keys = ["label", "agent_id", "status", "credential_ref", "audio_path", "carrier_sid", "source", "forward_from", "caller_id_e164", "caller_id_status", "sip_uri"].filter((k) => patch[k] !== undefined);
      if (!keys.length) return numbers.get(schoolId, id);
      await q(`UPDATE platform.phone_numbers SET ${keys.map((k, i) => `${k} = $${i + 3}`).join(", ")}, updated_at = now() WHERE school_id = $1 AND id = $2`, [must(schoolId), id, ...keys.map((k) => patch[k])]);
      return numbers.get(schoolId, id);
    },
    async remove(schoolId, id) { return (await q("DELETE FROM platform.phone_numbers WHERE school_id = $1 AND id = $2", [must(schoolId), id])).rowCount; },
  };

  const calls = {
    async create(schoolId, c) {
      const id = c.id || crypto.randomUUID();
      await q(`INSERT INTO platform.calls (id, school_id, agent_id, agent_name, phone_number_id, campaign_id, contact_id, channel, direction, from_number, to_number, carrier, carrier_call_sid, provider, status, after_hours, is_test, created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [id, must(schoolId), c.agent_id || null, c.agent_name || "", c.phone_number_id || null, c.campaign_id || null, c.contact_id || null, c.channel || "phone", c.direction,
        c.from_number || "", c.to_number || "", c.carrier || null, c.carrier_call_sid || null, c.provider || null, c.status || "queued", !!c.after_hours, !!c.is_test, c.created_by || null]);
      return calls.get(schoolId, id);
    },
    async get(schoolId, id) {
      if (!isUuid(id)) return null;
      const r = await q(`SELECT ${CALL_COLS} FROM platform.calls c WHERE c.school_id = $1 AND c.id = $2`, [must(schoolId), id]);
      return r.rows[0] || null;
    },
    // Carrier webhooks: found by our id (signed URL) or the carrier's call id.
    async byId(id) {
      if (!isUuid(id)) return null;
      const r = await q(`SELECT ${CALL_COLS} FROM platform.calls c WHERE c.id = $1`, [id]);
      return r.rows[0] || null;
    },
    async bySid(carrier, sid) {
      if (!sid) return null;
      const r = await q(`SELECT ${CALL_COLS} FROM platform.calls c WHERE c.carrier = $1 AND c.carrier_call_sid = $2`, [carrier, sid]);
      return r.rows[0] || null;
    },
    async update(schoolId, id, patch) {
      const keys = Object.keys(patch).filter((k) => patch[k] !== undefined && /^(agent_id|agent_name|carrier_call_sid|provider|status|end_reason|outcome|summary|mood|mood_reason|needs_attention|callback_requested|after_hours|answered_at|ended_at|duration_sec|cost_cents|cost_detail|caller_name|handled_at|handled_by|extracted|openai_cost_usd|input_tokens|output_tokens|cached_tokens|avg_latency_ms|usage_detail)$/.test(k));
      if (!keys.length) return calls.get(schoolId, id);
      const vals = keys.map((k) => (k === "cost_detail" || k === "extracted" || k === "usage_detail" ? J(patch[k]) : patch[k]));
      await q(`UPDATE platform.calls SET ${keys.map((k, i) => `${k} = $${i + 3}`).join(", ")} WHERE school_id = $1 AND id = $2`, [must(schoolId), id, ...vals]);
      return calls.get(schoolId, id);
    },
    // filters: { agentId, direction, channel, attention, campaignId, q, before, limit, offset }
    async list(schoolId, f = {}) {
      const where = ["c.school_id = $1"], vals = [must(schoolId)];
      const add = (sql, v) => { vals.push(v); where.push(sql.replace("?", "$" + vals.length)); };
      if (isUuid(f.agentId)) add("c.agent_id = ?", f.agentId);
      if (isUuid(f.campaignId)) add("c.campaign_id = ?", f.campaignId);
      if (["inbound", "outbound"].includes(f.direction)) add("c.direction = ?", f.direction);
      if (["phone", "web"].includes(f.channel)) add("c.channel = ?", f.channel);
      if (f.attention) where.push("c.needs_attention");
      if (f.followups) where.push("(c.needs_attention OR c.callback_requested) AND c.handled_at IS NULL");
      if (f.q) add("(c.from_number ILIKE ? OR c.to_number ILIKE $" + vals.length + " OR c.summary ILIKE $" + vals.length + ")", "%" + String(f.q).replace(/[%_\\]/g, "") + "%");
      if (f.outcome) add("c.outcome = ?", String(f.outcome));
      if (f.from) add("c.created_at >= ?", f.from);
      if (f.to) add("c.created_at < ?", f.to);
      const limit = Math.min(200, Math.max(1, Number(f.limit) || 50)), offset = Math.max(0, Number(f.offset) || 0);
      const [rows, total] = await Promise.all([
        q(`SELECT ${CALL_COLS} FROM platform.calls c WHERE ${where.join(" AND ")} ORDER BY c.created_at DESC LIMIT ${limit} OFFSET ${offset}`, vals),
        q(`SELECT count(*)::int AS n FROM platform.calls c WHERE ${where.join(" AND ")}`, vals),
      ]);
      return { calls: rows.rows, total: total.rows[0].n };
    },
    async addMessage(schoolId, callId, m) {
      const content = String(m.content || "").trim().slice(0, 8000);
      if (!content) return;
      await q(`INSERT INTO platform.call_messages (call_id, school_id, seq, role, agent_name, content, at) VALUES ($1,$2,
        (SELECT coalesce(max(seq), 0) + 1 FROM platform.call_messages WHERE school_id = $2 AND call_id = $1), $3, $4, $5, coalesce($6, now()))`,
      [callId, must(schoolId), m.role, m.agent_name || null, content, m.at || null]);
    },
    async messages(schoolId, callId) {
      const r = await q("SELECT seq, role, agent_name, content, at FROM platform.call_messages WHERE school_id = $1 AND call_id = $2 ORDER BY seq", [must(schoolId), callId]);
      return r.rows;
    },
    // Post-call memory: this caller's last calls with the school (newest first).
    async recentFor(schoolId, number, { days = 30, excludeId = null, limit = 3 } = {}) {
      if (!number) return [];
      const r = await q(`SELECT id, created_at, direction, summary, outcome, extracted FROM platform.calls
        WHERE school_id = $1 AND (from_number = $2 OR to_number = $2) AND id IS DISTINCT FROM $3 AND NOT is_test AND summary IS NOT NULL AND summary <> ''
          AND created_at > now() - ($4::int * interval '1 day') ORDER BY created_at DESC LIMIT $5`, [must(schoolId), number, excludeId, days, limit]);
      return r.rows;
    },
    async addAction(schoolId, callId, a) {
      await q("INSERT INTO platform.call_actions (call_id, school_id, kind, name, input, output, ok) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [callId, must(schoolId), a.kind, a.name || "", J(a.input), J(a.output), a.ok !== false]);
    },
    async actions(schoolId, callId) {
      const r = await q("SELECT id, kind, name, input, output, ok, at FROM platform.call_actions WHERE school_id = $1 AND call_id = $2 ORDER BY at, id", [must(schoolId), callId]);
      return r.rows;
    },
    async stats(schoolId, days = 30) {
      const r = await q(`SELECT count(*)::int AS calls, coalesce(sum(duration_sec),0)::int AS seconds, coalesce(sum(cost_cents),0)::float AS cost_cents,
        count(*) FILTER (WHERE needs_attention)::int AS attention FROM platform.calls WHERE school_id = $1 AND created_at > now() - ($2 || ' days')::interval`, [must(schoolId), String(days)]);
      return r.rows[0];
    },
  };

  const campaigns = {
    async list(schoolId) {
      const r = await q(`SELECT ${CAMPAIGN_COLS.split(", ").map((c) => "k." + c).join(", ")}, a.name AS agent_name, n.e164 AS from_number,
          count(cc.id)::int AS contacts,
          count(cc.id) FILTER (WHERE cc.status = 'done')::int AS done,
          count(cc.id) FILTER (WHERE cc.status = 'failed')::int AS failed,
          count(cc.id) FILTER (WHERE cc.status IN ('pending','retry','calling'))::int AS remaining
        FROM platform.campaigns k
        LEFT JOIN platform.agents a ON a.id = k.agent_id AND a.school_id = k.school_id
        LEFT JOIN platform.phone_numbers n ON n.id = k.phone_number_id AND n.school_id = k.school_id
        LEFT JOIN platform.campaign_contacts cc ON cc.campaign_id = k.id AND cc.school_id = k.school_id
        WHERE k.school_id = $1 GROUP BY k.id, a.name, n.e164 ORDER BY k.created_at DESC`, [must(schoolId)]);
      return r.rows;
    },
    async get(schoolId, id) {
      if (!isUuid(id)) return null;
      const r = await q(`SELECT ${CAMPAIGN_COLS} FROM platform.campaigns WHERE school_id = $1 AND id = $2`, [must(schoolId), id]);
      return r.rows[0] || null;
    },
    async create(schoolId, c, user) {
      const id = crypto.randomUUID();
      await q(`INSERT INTO platform.campaigns (id, school_id, name, agent_id, phone_number_id, status, schedule, quiet_hours, max_attempts, retry_minutes, retry_on, voicemail_action, max_concurrent, created_by, kind, enroll)
        VALUES ($1,$2,$3,$4,$5,'draft',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [id, must(schoolId), c.name, c.agent_id || null, c.phone_number_id || null, J(c.schedule), J(c.quiet_hours), c.max_attempts || 3, c.retry_minutes || 60,
        JSON.stringify(c.retry_on || ["no_answer", "busy", "failed", "voicemail"]), c.voicemail_action || "hangup", c.max_concurrent || 2, user ? user.id : null, c.kind === "auto" ? "auto" : "standard", J(c.enroll)]);
      return campaigns.get(schoolId, id);
    },
    async update(schoolId, id, patch) {
      const keys = ["name", "agent_id", "phone_number_id", "status", "schedule", "quiet_hours", "max_attempts", "retry_minutes", "retry_on", "voicemail_action", "max_concurrent", "enroll"].filter((k) => patch[k] !== undefined);
      if (!keys.length) return campaigns.get(schoolId, id);
      const vals = keys.map((k) => (["schedule", "quiet_hours", "retry_on", "enroll"].includes(k) ? JSON.stringify(patch[k]) : patch[k]));
      await q(`UPDATE platform.campaigns SET ${keys.map((k, i) => `${k} = $${i + 3}`).join(", ")}, updated_at = now() WHERE school_id = $1 AND id = $2`, [must(schoolId), id, ...vals]);
      return campaigns.get(schoolId, id);
    },
    async remove(schoolId, id) { return (await q("DELETE FROM platform.campaigns WHERE school_id = $1 AND id = $2", [must(schoolId), id])).rowCount; },
    // contacts: [{ phone, name, variables }] -> { added, skipped }
    // contacts: [{ phone, name, variables, at? }]: at = when to call (default now)
    async addContacts(schoolId, campaignId, contacts) {
      let added = 0;
      for (let i = 0; i < contacts.length; i += 500) {
        const chunk = contacts.slice(i, i + 500);
        const vals = [], rows = [];
        chunk.forEach((c, j) => { const b = j * 7; rows.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7})`); vals.push(crypto.randomUUID(), campaignId, must(schoolId), c.phone, c.name || "", J(c.variables), c.at ? new Date(c.at).toISOString() : new Date().toISOString()); });
        const r = await q(`INSERT INTO platform.campaign_contacts (id, campaign_id, school_id, phone, name, variables, next_attempt_at) VALUES ${rows.join(",")} ON CONFLICT (campaign_id, phone) DO NOTHING`, vals);
        added += r.rowCount;
      }
      return { added, skipped: contacts.length - added };
    },
    async contacts(schoolId, campaignId, { status, limit = 100, offset = 0 } = {}) {
      const vals = [must(schoolId), campaignId];
      let extra = "";
      if (["pending", "calling", "retry", "done", "failed"].includes(status)) { vals.push(status); extra = " AND status = $3"; }
      const r = await q(`SELECT id, phone, name, variables, status, last_result, attempts, next_attempt_at, last_call_id, updated_at FROM platform.campaign_contacts
        WHERE school_id = $1 AND campaign_id = $2${extra} ORDER BY updated_at DESC, phone LIMIT ${Math.min(500, Number(limit) || 100)} OFFSET ${Math.max(0, Number(offset) || 0)}`, vals);
      const c = await q(`SELECT status, count(*)::int AS n FROM platform.campaign_contacts WHERE school_id = $1 AND campaign_id = $2 GROUP BY status`, [schoolId, campaignId]);
      const counts = { pending: 0, calling: 0, retry: 0, done: 0, failed: 0 };
      for (const x of c.rows) counts[x.status] = x.n;
      return { contacts: r.rows, counts };
    },
    async contact(schoolId, id) {
      if (!isUuid(id)) return null;
      const r = await q("SELECT * FROM platform.campaign_contacts WHERE school_id = $1 AND id = $2", [must(schoolId), id]);
      return r.rows[0] || null;
    },
    async setContact(schoolId, id, patch) {
      const keys = ["status", "last_result", "next_attempt_at", "last_call_id", "locked_at"].filter((k) => patch[k] !== undefined);
      await q(`UPDATE platform.campaign_contacts SET ${keys.map((k, i) => `${k} = $${i + 3}`).join(", ")}, updated_at = now() WHERE school_id = $1 AND id = $2`, [must(schoolId), id, ...keys.map((k) => patch[k])]);
    },
    // ---- worker ----
    async active() {
      const r = await q(`SELECT ${CAMPAIGN_COLS} FROM platform.campaigns WHERE status = 'active' ORDER BY updated_at LIMIT 500`);
      return r.rows;
    },
    // Claims up to `n` due contacts of one campaign (job queue: SKIP LOCKED).
    async claim(schoolId, campaignId, n, at = new Date()) {
      if (n <= 0) return [];
      const r = await q(`UPDATE platform.campaign_contacts SET status = 'calling', attempts = attempts + 1, locked_at = now(), updated_at = now()
        WHERE id IN (SELECT id FROM platform.campaign_contacts WHERE school_id = $1 AND campaign_id = $2 AND ((status = 'pending' AND next_attempt_at <= greatest($4::timestamptz, now())) OR (status = 'retry' AND next_attempt_at <= $4))
                     ORDER BY next_attempt_at, id LIMIT $3 FOR UPDATE SKIP LOCKED)
        RETURNING *`, [must(schoolId), campaignId, n, new Date(at).toISOString()]);
      return r.rows;
    },
    async calling(schoolId, campaignId) {
      const r = await q("SELECT count(*)::int AS n FROM platform.campaign_contacts WHERE school_id = $1 AND campaign_id = $2 AND status = 'calling'", [must(schoolId), campaignId]);
      return r.rows[0].n;
    },
    // A call whose result never came back (server restart, lost webhook): try again later.
    async releaseStale(minutes = 15) {
      const r = await q(`UPDATE platform.campaign_contacts SET status = 'retry', last_result = 'lost', next_attempt_at = now(), locked_at = NULL, updated_at = now()
        WHERE status = 'calling' AND locked_at < now() - ($1 || ' minutes')::interval`, [String(minutes)]);
      return r.rowCount;
    },
    async finishIfDone(schoolId, campaignId) {
      const r = await q(`UPDATE platform.campaigns SET status = 'completed', updated_at = now() WHERE school_id = $1 AND id = $2 AND status = 'active' AND kind = 'standard'
        AND NOT EXISTS (SELECT 1 FROM platform.campaign_contacts WHERE school_id = $1 AND campaign_id = $2 AND status IN ('pending','retry','calling'))
        AND EXISTS (SELECT 1 FROM platform.campaign_contacts WHERE school_id = $1 AND campaign_id = $2)`, [must(schoolId), campaignId]);
      return r.rowCount > 0;
    },
  };

  return { numbers, calls, campaigns };
}

module.exports = { telephonyStore, isUuid };
