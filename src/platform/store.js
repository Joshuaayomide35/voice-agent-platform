"use strict";
// Data access for the platform (schema "platform").
//
// Tenancy rule: every function that reads or writes a school's data takes the
// school id as its FIRST argument and puts it in the WHERE clause. There is no
// function that reads school data without it. Super-admin-only functions
// (all schools, super admin team) are grouped under `platform`.
const crypto = require("crypto");
const log = require("../log");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === "string" && UUID.test(v);
function mustSchool(schoolId) {
  if (!isUuid(schoolId)) throw Object.assign(new Error("school_id_required"), { status: 400 });
  return schoolId;
}
const sha256 = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

const FEATURES = {
  web_assistant: true,      // Nicky inside the CRM
  phone_calls: false,
  outbound_campaigns: false,
  crm_actions: false,
  platform_api: false,
  knowledge_upload: true,
  website_agent: true,      // the chat and voice agent on the school's own website (Milestone 2)
};
const features = (f) => ({ ...FEATURES, ...(f && typeof f === "object" ? f : {}) });

const SCHOOL_COLS = "id, name, crm_school_id, status, timezone, working_hours, features, minutes_enabled, minutes_balance, minutes_low_alert, created_at, updated_at";
const USER_COLS = "id, school_id, email, name, role, status, last_login_at, created_at, (sso_subject IS NOT NULL) AS sso";
const schoolRow = (r) => r && { ...r, features: features(r.features) };

function createStore({ connectionString, pool, poolMax = 10 }) {
  if (!pool) {
    if (!connectionString) return null;
    const { Pool } = require("pg");
    pool = new Pool({ ...require("../pg-options").pgOptions(connectionString), max: poolMax, idleTimeoutMillis: 30000, statement_timeout: 5000, application_name: "platform" });
    pool.on("error", (e) => log.warn("platform_db_pool_error", { code: e && e.code }));
  }
  const q = (text, params) => pool.query(text, params);

  async function audit({ schoolId = null, user = null, action, targetType = null, targetId = null, before = null, after = null, ip = null }) {
    try {
      await q(`INSERT INTO platform.audit_log (school_id, user_id, user_email, action, target_type, target_id, before, after, ip)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [schoolId, user ? user.id : null, user ? user.email : null, action, targetType, targetId == null ? null : String(targetId),
          before == null ? null : JSON.stringify(before), after == null ? null : JSON.stringify(after), ip]);
    } catch (e) { log.warn("audit_write_failed", { code: e.code || e.name }); }
  }

  // ---------- users (by id / email: used by login before any school is known) ----------
  const users = {
    async byEmail(email) {
      const r = await q(`SELECT ${USER_COLS}, password_hash FROM platform.users WHERE lower(email) = lower($1)`, [String(email || "")]);
      return r.rows[0] || null;
    },
    async byId(id) {
      if (!isUuid(id)) return null;
      const r = await q(`SELECT ${USER_COLS} FROM platform.users WHERE id = $1`, [id]);
      return r.rows[0] || null;
    },
    async bySso(issuer, subject) {
      const r = await q(`SELECT ${USER_COLS} FROM platform.users WHERE sso_issuer = $1 AND sso_subject = $2`, [issuer, subject]);
      return r.rows[0] || null;
    },
    async touchLogin(id) { await q("UPDATE platform.users SET last_login_at = now() WHERE id = $1", [id]); },
    async setPassword(id, hash) {
      await q("UPDATE platform.users SET password_hash = $2, status = CASE WHEN status = 'invited' THEN 'active' ELSE status END, updated_at = now() WHERE id = $1", [id, hash]);
    },
  };

  // ---------- sessions ----------
  const sessions = {
    async create({ userId, schoolId, hours, ip }) {
      const raw = crypto.randomBytes(32).toString("base64url");
      await q(`INSERT INTO platform.sessions (id_hash, user_id, school_id, expires_at, ip) VALUES ($1,$2,$3, now() + make_interval(hours => $4), $5)`,
        [sha256(raw), userId, schoolId || null, hours, ip || null]);
      return raw;
    },
    async get(raw) {
      if (!raw) return null;
      const r = await q(`SELECT s.id_hash, s.acting_school_id, s.expires_at,
                                u.id, u.school_id, u.email, u.name, u.role, u.status, u.last_login_at, u.created_at, (u.sso_subject IS NOT NULL) AS sso,
                                sc.status AS school_status
                         FROM platform.sessions s JOIN platform.users u ON u.id = s.user_id
                         LEFT JOIN platform.schools sc ON sc.id = u.school_id
                         WHERE s.id_hash = $1 AND s.expires_at > now()`, [sha256(raw)]);
      return r.rows[0] || null;
    },
    async setActing(raw, schoolId) {
      await q("UPDATE platform.sessions SET acting_school_id = $2 WHERE id_hash = $1", [sha256(raw), schoolId]);
    },
    async destroy(raw) { if (raw) await q("DELETE FROM platform.sessions WHERE id_hash = $1", [sha256(raw)]); },
    async destroyForUser(userId) { await q("DELETE FROM platform.sessions WHERE user_id = $1", [userId]); },
    async purge() { await q("DELETE FROM platform.sessions WHERE expires_at < now()"); },
  };

  // ---------- invite / reset links ----------
  const tokens = {
    async create(user, purpose, hours) {
      const raw = crypto.randomBytes(32).toString("base64url");
      await q("UPDATE platform.password_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL", [user.id]);
      await q(`INSERT INTO platform.password_tokens (token_hash, user_id, school_id, purpose, expires_at) VALUES ($1,$2,$3,$4, now() + make_interval(hours => $5))`,
        [sha256(raw), user.id, user.school_id || null, purpose, hours]);
      return raw;
    },
    // Marks the token used and returns the user, or null.
    async consume(raw) {
      const r = await q(`UPDATE platform.password_tokens SET used_at = now()
                         WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING user_id, purpose`, [sha256(raw)]);
      return r.rows[0] || null;
    },
  };

  // ---------- one school's data: always scoped by schoolId ----------
  const school = {
    async get(schoolId) {
      const r = await q(`SELECT ${SCHOOL_COLS} FROM platform.schools WHERE id = $1`, [mustSchool(schoolId)]);
      return schoolRow(r.rows[0]) || null;
    },
    async update(schoolId, patch) {
      const sets = [], vals = [mustSchool(schoolId)];
      for (const [k, v] of Object.entries(patch)) {
        if (!["name", "crm_school_id", "status", "timezone", "working_hours", "features"].includes(k)) continue;
        vals.push(k === "working_hours" || k === "features" ? JSON.stringify(v) : v);
        sets.push(`${k} = $${vals.length}`);
      }
      if (!sets.length) return school.get(schoolId);
      const r = await q(`UPDATE platform.schools SET ${sets.join(", ")}, updated_at = now() WHERE id = $1 RETURNING ${SCHOOL_COLS}`, vals);
      return schoolRow(r.rows[0]) || null;
    },
    async members(schoolId) {
      const r = await q(`SELECT ${USER_COLS} FROM platform.users WHERE school_id = $1 ORDER BY lower(name), lower(email)`, [mustSchool(schoolId)]);
      return r.rows;
    },
    async member(schoolId, userId) {
      if (!isUuid(userId)) return null;
      const r = await q(`SELECT ${USER_COLS} FROM platform.users WHERE school_id = $1 AND id = $2`, [mustSchool(schoolId), userId]);
      return r.rows[0] || null;
    },
    async addMember(schoolId, { email, name, role, ssoIssuer = null, ssoSubject = null, status = "invited" }) {
      const r = await q(`INSERT INTO platform.users (id, school_id, email, name, role, status, sso_issuer, sso_subject)
                         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${USER_COLS}`,
        [crypto.randomUUID(), mustSchool(schoolId), email, name || "", role, status, ssoIssuer, ssoSubject]);
      return r.rows[0];
    },
    async updateMember(schoolId, userId, patch) {
      const sets = [], vals = [mustSchool(schoolId), userId];
      for (const k of ["name", "role", "status"]) if (patch[k] !== undefined) { vals.push(patch[k]); sets.push(`${k} = $${vals.length}`); }
      if (!sets.length) return school.member(schoolId, userId);
      const r = await q(`UPDATE platform.users SET ${sets.join(", ")}, updated_at = now() WHERE school_id = $1 AND id = $2 RETURNING ${USER_COLS}`, vals);
      return r.rows[0] || null;
    },
    async removeMember(schoolId, userId) {
      const r = await q("DELETE FROM platform.users WHERE school_id = $1 AND id = $2", [mustSchool(schoolId), userId]);
      return r.rowCount;
    },
    async adminCount(schoolId) {
      const r = await q("SELECT count(*)::int AS n FROM platform.users WHERE school_id = $1 AND role = 'school_admin' AND status <> 'disabled'", [mustSchool(schoolId)]);
      return r.rows[0].n;
    },
    async audit(schoolId, { limit = 50, before = null } = {}) {
      const r = await q(`SELECT id, school_id, user_email, action, target_type, target_id, before, after, at FROM platform.audit_log
                         WHERE school_id = $1 AND ($2::bigint IS NULL OR id < $2) ORDER BY id DESC LIMIT $3`,
        [mustSchool(schoolId), before, Math.min(200, limit)]);
      return r.rows;
    },
    // Dashboard numbers. Nicky chats are stored under the CRM's school id.
    async stats(schoolId) {
      const s = await school.get(schoolId);
      const m = await q(`SELECT count(*) FILTER (WHERE status = 'active')::int AS active, count(*) FILTER (WHERE status = 'invited')::int AS invited
                         FROM platform.users WHERE school_id = $1`, [mustSchool(schoolId)]);
      let chats = { today: 0, week: 0, attention: 0, minutes_week: 0 };
      if (s && s.crm_school_id) {
        try {
          const c = await q(`SELECT count(*) FILTER (WHERE started_at >= date_trunc('day', now()))::int AS today,
                                    count(*) FILTER (WHERE started_at >= now() - interval '7 days')::int AS week,
                                    count(*) FILTER (WHERE needs_attention AND reviewed_at IS NULL)::int AS attention,
                                    coalesce(round(sum(seconds) FILTER (WHERE started_at >= now() - interval '7 days') / 60.0), 0)::int AS minutes_week
                             FROM nicky.conversations WHERE school_id = $1`, [s.crm_school_id]);
          chats = c.rows[0];
        } catch (_) { /* Nicky tables not reachable: show zeros */ }
      }
      return { members: m.rows[0], chats };
    },
  };

  // ---------- super admin only: across schools ----------
  const platform = {
    async schools({ q: search = "" } = {}) {
      const r = await q(`SELECT ${SCHOOL_COLS.split(", ").map((c) => "s." + c).join(", ")},
                                (SELECT count(*)::int FROM platform.users u WHERE u.school_id = s.id) AS members
                         FROM platform.schools s
                         WHERE $1 = '' OR s.name ILIKE '%' || $1 || '%' OR s.crm_school_id ILIKE '%' || $1 || '%'
                         ORDER BY lower(s.name) LIMIT 500`, [String(search).slice(0, 100)]);
      return r.rows.map(schoolRow);
    },
    // Delete a school for good: every platform row that belongs to it goes with it (ON DELETE
    // CASCADE), its Nicky history (keyed by the CRM school id) too. The audit log keeps its
    // entries with the school id cleared. Returns the deleted school, or null.
    async deleteSchool(id) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const r = await c.query(`SELECT ${SCHOOL_COLS} FROM platform.schools WHERE id = $1 FOR UPDATE`, [id]);
        if (!r.rows[0]) { await c.query("ROLLBACK"); return null; }
        const crm = r.rows[0].crm_school_id;
        if (crm) {
          for (const t of ["nicky.messages", "nicky.conversations", "nicky.usage_daily", "nicky.user_profiles"]) {
            const exists = await c.query("SELECT to_regclass($1) AS t", [t]);
            if (exists.rows[0].t) await c.query(`DELETE FROM ${t} WHERE school_id = $1`, [crm]);
          }
        }
        await c.query("DELETE FROM platform.schools WHERE id = $1", [id]);
        await c.query("COMMIT");
        return schoolRow(r.rows[0]);
      } catch (e) { await c.query("ROLLBACK").catch(() => {}); throw e; } finally { c.release(); }
    },
    async createSchool({ name, crm_school_id = null, timezone, features: f, working_hours }) {
      const r = await q(`INSERT INTO platform.schools (id, name, crm_school_id, timezone, features, working_hours)
                         VALUES ($1,$2,$3,coalesce($4,'America/New_York'),$5,$6) RETURNING ${SCHOOL_COLS}`,
        [crypto.randomUUID(), name, crm_school_id || null, timezone || null, JSON.stringify(features(f)), JSON.stringify(working_hours || {})]);
      return schoolRow(r.rows[0]);
    },
    async schoolByCrmId(crmId) {
      const r = await q(`SELECT ${SCHOOL_COLS} FROM platform.schools WHERE crm_school_id = $1`, [String(crmId)]);
      return schoolRow(r.rows[0]) || null;
    },
    async team() {
      const r = await q(`SELECT ${USER_COLS} FROM platform.users WHERE school_id IS NULL ORDER BY lower(email)`);
      return r.rows;
    },
    async addSuperAdmin({ email, name }) {
      const r = await q(`INSERT INTO platform.users (id, school_id, email, name, role, status) VALUES ($1, NULL, $2, $3, 'super_admin', 'invited') RETURNING ${USER_COLS}`,
        [crypto.randomUUID(), email, name || ""]);
      return r.rows[0];
    },
    async updateSuperAdmin(userId, { status, name }) {
      const r = await q(`UPDATE platform.users SET status = coalesce($2, status), name = coalesce($3, name), updated_at = now()
                         WHERE id = $1 AND school_id IS NULL RETURNING ${USER_COLS}`, [userId, status || null, name == null ? null : name]);
      return r.rows[0] || null;
    },
    async audit({ schoolId = null, limit = 50, before = null } = {}) {
      const r = await q(`SELECT a.id, a.school_id, s.name AS school_name, a.user_email, a.action, a.target_type, a.target_id, a.before, a.after, a.ip, a.at
                         FROM platform.audit_log a LEFT JOIN platform.schools s ON s.id = a.school_id
                         WHERE ($1::uuid IS NULL OR a.school_id = $1) AND ($2::bigint IS NULL OR a.id < $2)
                         ORDER BY a.id DESC LIMIT $3`, [schoolId, before, Math.min(200, limit)]);
      return r.rows;
    },
  };

  const { agents, kb, media } = require("./agents").agentStore(q);

  return { users, sessions, tokens, school, platform, agents, kb, media, audit, check: () => q("SELECT 1 FROM platform.schools LIMIT 1"), close: () => pool.end(), pool };
}

module.exports = { createStore, isUuid, FEATURES, sha256 };
