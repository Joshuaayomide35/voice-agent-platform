"use strict";
// Prepaid minutes per school (Milestone 2).
//   Off (default): no limit, as before.
//   On: every finished call that isn't a test uses its length from the balance, by the second.
//       At zero or below, new calls stop: phone calls hear a short message, outbound calls
//       and web sessions are refused. A call that is already running finishes.
// The platform admin adds minutes; each change is a ledger row, so the balance can be traced.
const crypto = require("crypto");
const log = require("../log");

const bad = (status, message) => Object.assign(new Error(message), { status, problems: [message] });
const round2 = (x) => Math.round(Number(x) * 100) / 100;

function createMinutes({ pool, notifier = null, now = () => new Date() }) {
  const q = (sql, args) => pool.query(sql, args);

  const view = (s) => ({ enabled: !!s.minutes_enabled, balance: round2(s.minutes_balance || 0), low_alert: Number(s.minutes_low_alert || 0),
    low: !!s.minutes_enabled && Number(s.minutes_balance) <= Number(s.minutes_low_alert || 0), empty: !!s.minutes_enabled && Number(s.minutes_balance) <= 0 });

  async function status(schoolId) {
    const r = await q("SELECT minutes_enabled, minutes_balance, minutes_low_alert FROM platform.schools WHERE id = $1", [schoolId]);
    return r.rows[0] ? view(r.rows[0]) : null;
  }

  // Can this school start a new (non-test) call? Takes a school row (with the minute columns) or an id.
  async function canStart(school) {
    const s = school && school.minutes_enabled !== undefined ? school : (await q("SELECT minutes_enabled, minutes_balance FROM platform.schools WHERE id = $1", [school && school.id ? school.id : school])).rows[0];
    if (!s || !s.minutes_enabled) return { ok: true };
    return Number(s.minutes_balance) > 0 ? { ok: true, balance: round2(s.minutes_balance) } : { ok: false, reason: "no_minutes" };
  }
  async function requireMinutes(school) {
    const r = await canStart(school);
    if (!r.ok) throw bad(402, "This school has no call minutes left. The platform admin can add more in Schools.");
  }

  async function change(schoolId, { kind, minutes, note = "", callId = null, userId = null }) {
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      const cur = (await c.query("SELECT minutes_enabled, minutes_balance, minutes_low_alert FROM platform.schools WHERE id = $1 FOR UPDATE", [schoolId])).rows[0];
      if (!cur) { await c.query("ROLLBACK"); return null; }
      const after = round2(Number(cur.minutes_balance) + Number(minutes));
      const id = crypto.randomUUID();
      const ins = await c.query(`INSERT INTO platform.minute_ledger (id, school_id, kind, minutes, balance_after, call_id, note, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        ON CONFLICT (call_id) WHERE kind = 'call' AND call_id IS NOT NULL DO NOTHING RETURNING id`, [id, schoolId, kind, round2(minutes), after, callId, String(note || "").slice(0, 300), userId]);
      if (!ins.rowCount) { await c.query("ROLLBACK"); return null; }   // this call was already counted
      await c.query("UPDATE platform.schools SET minutes_balance = $2 WHERE id = $1", [schoolId, after]);
      await c.query("COMMIT");
      return { before: Number(cur.minutes_balance), after, enabled: cur.minutes_enabled, low_alert: Number(cur.minutes_low_alert) };
    } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
  }

  // After every finished call. Never throws.
  async function charge(call) {
    try {
      if (!call || call.is_test || !(call.duration_sec > 0)) return null;
      const s = (await q("SELECT minutes_enabled FROM platform.schools WHERE id = $1", [call.school_id])).rows[0];
      if (!s || !s.minutes_enabled) return null;
      const used = round2(call.duration_sec / 60);
      const r = await change(call.school_id, { kind: "call", minutes: -used, callId: call.id, note: `${call.channel === "web" ? "Web" : "Phone"} call, ${call.agent_name || "agent"}` });
      if (r && notifier) {
        if (r.before > 0 && r.after <= 0) await notifier.minutesLow(call.school_id, r.after, { empty: true });
        else if (r.before > r.low_alert && r.after <= r.low_alert) await notifier.minutesLow(call.school_id, r.after);
      }
      return r;
    } catch (e) { log.warn("minutes_charge_failed", { code: e.code || e.name }); return null; }
  }

  // Platform admin: add minutes (or take some off with a negative number, as a correction).
  async function topUp(schoolId, body, userId) {
    const minutes = Number(body.minutes);
    if (!Number.isFinite(minutes) || minutes === 0 || Math.abs(minutes) > 1000000) throw bad(400, "Enter the number of minutes to add, like 500. Use a minus number to take minutes off.");
    const note = String(body.note || "").trim().slice(0, 300);
    const r = await change(schoolId, { kind: minutes > 0 ? "top_up" : "correction", minutes: round2(minutes), note, userId });
    if (!r) throw bad(404, "School not found.");
    return status(schoolId);
  }
  async function configure(schoolId, body) {
    const sets = [], vals = [schoolId];
    if (body.enabled !== undefined) { vals.push(!!body.enabled); sets.push(`minutes_enabled = $${vals.length}`); }
    if (body.low_alert !== undefined) {
      const n = Math.round(Number(body.low_alert));
      if (!(n >= 0 && n <= 100000)) throw bad(400, "The warning level must be 0 to 100000 minutes.");
      vals.push(n); sets.push(`minutes_low_alert = $${vals.length}`);
    }
    if (sets.length) await q(`UPDATE platform.schools SET ${sets.join(", ")} WHERE id = $1`, vals);
    return status(schoolId);
  }
  async function ledger(schoolId, limit = 50) {
    const r = await q(`SELECT l.id, l.kind, l.minutes::float AS minutes, l.balance_after::float AS balance_after, l.call_id, l.note, l.created_at, u.name AS by_name
      FROM platform.minute_ledger l LEFT JOIN platform.users u ON u.id = l.created_by WHERE l.school_id = $1 ORDER BY l.created_at DESC LIMIT $2`, [schoolId, Math.min(200, limit)]);
    const used = await q(`SELECT coalesce(-sum(minutes) FILTER (WHERE kind = 'call' AND created_at >= date_trunc('month', $2::timestamptz)), 0)::float AS this_month
      FROM platform.minute_ledger WHERE school_id = $1`, [schoolId, now().toISOString()]);
    return { entries: r.rows, used_this_month: round2(used.rows[0].this_month) };
  }

  return { status, canStart, requireMinutes, charge, topUp, configure, ledger };
}

module.exports = { createMinutes };
