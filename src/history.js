"use strict";
// Chat history in PostgreSQL (separate database, least-privilege user).
// Every query is scoped by BOTH school_id and user_id, so one admin can never
// read or delete another admin's history. Reads also ignore anything older
// than the retention period, even before the cleanup job removes it.
const crypto = require("crypto");
const log = require("./log");

const SCHEMA = "nicky";
const T_CONV = SCHEMA + ".conversations";
const T_MSG = SCHEMA + ".messages";
const T_PROF = SCHEMA + ".user_profiles";

// ---------- admin profile (built up by the assistant over time) ----------
const TECH = ["beginner", "comfortable", "advanced"];
const str = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const list = (v, maxItems, maxLen) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems);
// Merge what the assistant just learned into the saved profile. Lists of
// finished trainings/steps only grow; follow-ups are replaced by the current list.
function mergeProfile(old, patch) {
  const p = { ...(old && typeof old === "object" ? old : {}) };
  const u = patch && typeof patch === "object" ? patch : {};
  if (TECH.includes(u.tech_level)) p.tech_level = u.tech_level;
  for (const k of ["role", "current_training", "next_session_start", "preferences"]) if (u[k] != null && str(u[k], 200)) p[k] = str(u[k], 200);
  for (const k of ["trainings_completed", "steps_completed"]) {
    const add = list(u[k], 80, 60);
    if (add.length) p[k] = [...new Set([...(Array.isArray(p[k]) ? p[k] : []), ...add])].slice(-120);
  }
  if (u.follow_ups != null) p.follow_ups = list(u.follow_ups, 15, 200);
  if (u.notes != null && str(u.notes, 600)) p.notes = str(u.notes, 600);
  return p;
}
const MAX_CONTENT = 8000;

function createHistory({ connectionString, poolMax = 10, Pool }) {
  if (!connectionString) return null;
  Pool = Pool || require("pg").Pool;
  const pool = new Pool({
    ...require("./pg-options").pgOptions(connectionString),
    max: poolMax,
    idleTimeoutMillis: 30000,
    statement_timeout: 5000,
    application_name: "nicky-agent",
  });
  // Never let a dropped DB connection crash the service.
  pool.on("error", (e) => log.warn("db_pool_error", { code: e && e.code }));

  // 0 (or empty) = no limit.
  const days = (n) => (Number(n) > 0 ? Math.min(36500, Math.round(Number(n))) : 36500);
  const q = (text, params) => pool.query(text, params);

  return {
    async check() {
      await q(`SELECT 1 FROM ${T_CONV} LIMIT 1`);
      await q(`SELECT 1 FROM ${T_MSG} LIMIT 1`);
      return true;
    },

    async startConversation({ schoolId, userId }) {
      const id = crypto.randomUUID();
      await q(`INSERT INTO ${T_CONV} (id, school_id, user_id) VALUES ($1, $2, $3)`, [id, schoolId, userId]);
      return id;
    },

    async addMessage({ conversationId, schoolId, userId, role, content }) {
      const text = String(content || "").trim().slice(0, MAX_CONTENT);
      if (!text || (role !== "user" && role !== "assistant")) return;
      // The sub-select makes sure the conversation belongs to this same user.
      await q(
        `INSERT INTO ${T_MSG} (conversation_id, school_id, user_id, role, content)
         SELECT c.id, c.school_id, c.user_id, $4, $5 FROM ${T_CONV} c
         WHERE c.id = $1 AND c.school_id = $2 AND c.user_id = $3`,
        [conversationId, schoolId, userId, role, text]
      );
    },

    async endConversation({ conversationId, schoolId, userId, reason, seconds }) {
      await q(
        `UPDATE ${T_CONV} SET ended_at = now(), end_reason = $4, seconds = $5
         WHERE id = $1 AND school_id = $2 AND user_id = $3`,
        [conversationId, schoolId, userId, String(reason || "").slice(0, 40), Math.max(0, Math.round(seconds || 0))]
      );
    },

    // Summary + mood written after the chat ends (see summarize.js).
    async setSummary({ conversationId, schoolId, userId, summary, mood, moodReason, needsAttention, topics }) {
      const m = ["happy", "neutral", "frustrated"].includes(mood) ? mood : null;
      await q(
        `UPDATE ${T_CONV} SET summary = $4, mood = $5, mood_reason = $6, needs_attention = $7, topics = $8
         WHERE id = $1 AND school_id = $2 AND user_id = $3`,
        [conversationId, schoolId, userId, String(summary || "").slice(0, 2000), m, String(moodReason || "").slice(0, 300),
          needsAttention === true || m === "frustrated", (Array.isArray(topics) ? topics : []).map((t) => String(t).slice(0, 60)).slice(0, 10)]
      );
    },

    // For the admin page: recent chats of every admin, newest first.
    async listAll({ limit = 100, attention = false, schoolId = null, userId = null } = {}) {
      const r = await q(
        `SELECT c.id, c.school_id, c.user_id, c.started_at, c.ended_at, c.seconds, c.end_reason, c.summary, c.mood, c.mood_reason,
                c.needs_attention, c.topics, c.reviewed_at,
                (SELECT count(*) FROM ${T_MSG} m WHERE m.conversation_id = c.id) AS messages
         FROM ${T_CONV} c
         WHERE ($2::boolean IS NOT TRUE OR (c.needs_attention AND c.reviewed_at IS NULL))
           AND ($3::text IS NULL OR c.school_id = $3) AND ($4::text IS NULL OR c.user_id = $4)
         ORDER BY c.started_at DESC LIMIT $1`,
        [Math.max(1, Math.min(500, Number(limit) || 100)), attention === true, schoolId, userId]
      );
      return r.rows.filter((x) => Number(x.messages) > 0).map((x) => ({
        id: x.id, schoolId: x.school_id, userId: x.user_id, startedAt: x.started_at, endedAt: x.ended_at, seconds: x.seconds,
        endReason: x.end_reason, summary: x.summary, mood: x.mood, moodReason: x.mood_reason, needsAttention: !!x.needs_attention,
        topics: x.topics || [], reviewedAt: x.reviewed_at, messages: Number(x.messages),
      }));
    },

    async getConversation(id) {
      const c = await q(`SELECT id, school_id, user_id, started_at, ended_at, seconds, summary, mood, mood_reason, needs_attention, reviewed_at FROM ${T_CONV} WHERE id = $1`, [id]);
      if (!c.rows[0]) return null;
      const m = await q(`SELECT role, content, created_at FROM ${T_MSG} WHERE conversation_id = $1 ORDER BY id`, [id]);
      const x = c.rows[0];
      return { id: x.id, schoolId: x.school_id, userId: x.user_id, startedAt: x.started_at, endedAt: x.ended_at, seconds: x.seconds,
        summary: x.summary, mood: x.mood, moodReason: x.mood_reason, needsAttention: !!x.needs_attention, reviewedAt: x.reviewed_at,
        messages: m.rows.map((r) => ({ role: r.role, content: r.content, at: r.created_at })) };
    },

    // A team member has looked at a flagged chat.
    async markReviewed(id) {
      const r = await q(`UPDATE ${T_CONV} SET reviewed_at = now() WHERE id = $1`, [id]);
      return r.rowCount;
    },

    // What Nicky gets at the start of a chat: the last N messages and the
    // summaries of recent earlier conversations (oldest first).
    async recent({ schoolId, userId, turns = 10, summaries = 3, memoryDays = 30, excludeConversationId = null }) {
      const d = days(memoryDays);
      const [m, s] = await Promise.all([
        turns > 0
          ? q(
              `SELECT role, content, created_at FROM ${T_MSG}
               WHERE school_id = $1 AND user_id = $2 AND created_at > now() - make_interval(days => $3)
                 AND ($5::uuid IS NULL OR conversation_id <> $5::uuid)
               ORDER BY created_at DESC, id DESC LIMIT $4`,
              [schoolId, userId, d, Math.min(100, turns), excludeConversationId]
            )
          : { rows: [] },
        summaries > 0
          ? q(
              `SELECT summary, mood, started_at FROM ${T_CONV}
               WHERE school_id = $1 AND user_id = $2 AND summary IS NOT NULL AND summary <> ''
                 AND started_at > now() - make_interval(days => $3)
                 AND ($5::uuid IS NULL OR id <> $5::uuid)
               ORDER BY started_at DESC LIMIT $4`,
              [schoolId, userId, d, Math.min(20, summaries), excludeConversationId]
            )
          : { rows: [] },
      ]);
      return {
        turns: m.rows.reverse().map((r) => ({ role: r.role, content: r.content, at: r.created_at })),
        summaries: s.rows.reverse().map((r) => ({ summary: r.summary, mood: r.mood, at: r.started_at })),
      };
    },

    // The admin's own recent conversations, for a "previous chats" view.
    async list({ schoolId, userId, retentionDays = 7, limit = 20 }) {
      const d = days(retentionDays);
      const conv = await q(
        `SELECT id, started_at, ended_at, seconds, summary FROM ${T_CONV}
         WHERE school_id = $1 AND user_id = $2 AND started_at > now() - make_interval(days => $3)
         ORDER BY started_at DESC LIMIT $4`,
        [schoolId, userId, d, Math.min(100, limit)]
      );
      if (!conv.rows.length) return [];
      const ids = conv.rows.map((r) => r.id);
      const msgs = await q(
        `SELECT conversation_id, role, content, created_at FROM ${T_MSG}
         WHERE school_id = $1 AND user_id = $2 AND conversation_id = ANY($3::uuid[])
         ORDER BY conversation_id, id`,
        [schoolId, userId, ids]
      );
      const by = new Map(ids.map((id) => [id, []]));
      for (const r of msgs.rows) by.get(r.conversation_id).push({ role: r.role, content: r.content, at: r.created_at });
      return conv.rows
        .filter((r) => by.get(r.id).length > 0) // skip chats where nothing was said
        .map((r) => ({
          id: r.id, startedAt: r.started_at, endedAt: r.ended_at, seconds: r.seconds, summary: r.summary, messages: by.get(r.id),
        }));
    },

    // "Delete my history": removes every conversation and message of this admin.
    async listProfiles(limit = 200) {
      const r = await q(`SELECT school_id, user_id, profile, updated_at FROM ${T_PROF} ORDER BY updated_at DESC LIMIT $1`, [Math.max(1, Math.min(1000, Number(limit) || 200))]);
      return r.rows.map((x) => ({ schoolId: x.school_id, userId: x.user_id, profile: x.profile, updated: x.updated_at }));
    },

    async getProfile({ schoolId, userId }) {
      const r = await q(`SELECT profile, updated_at FROM ${T_PROF} WHERE school_id = $1 AND user_id = $2`, [schoolId, userId]);
      return r.rows[0] ? { ...r.rows[0].profile, updated_at: r.rows[0].updated_at } : null;
    },

    async saveProfile({ schoolId, userId, patch, endedSession }) {
      const cur = await this.getProfile({ schoolId, userId });
      const { updated_at, ...old } = cur || {};
      const next = mergeProfile(old, patch);
      if (endedSession) { next.sessions = (Number(old.sessions) || 0) + 1; next.last_session = new Date().toISOString().slice(0, 10); }
      if (!next.first_seen) next.first_seen = new Date().toISOString().slice(0, 10);
      await q(`INSERT INTO ${T_PROF} (school_id, user_id, profile, updated_at) VALUES ($1, $2, $3, now())
               ON CONFLICT (school_id, user_id) DO UPDATE SET profile = EXCLUDED.profile, updated_at = now()`, [schoolId, userId, JSON.stringify(next)]);
      return next;
    },

    async deleteAll({ schoolId, userId }) {
      await q(`DELETE FROM ${T_PROF} WHERE school_id = $1 AND user_id = $2`, [schoolId, userId]).catch(() => {});
      const r = await q(`DELETE FROM ${T_CONV} WHERE school_id = $1 AND user_id = $2`, [schoolId, userId]);
      await q(`DELETE FROM ${T_MSG} WHERE school_id = $1 AND user_id = $2`, [schoolId, userId]); // safety net
      return r.rowCount;
    },

    // Retention: delete everything older than N days (0 = never delete).
    async purge(retentionDays = 0) {
      if (!(Number(retentionDays) > 0)) return { conversations: 0, messages: 0 }; // 0 = keep forever
      const d = days(retentionDays);
      const m = await q(`DELETE FROM ${T_MSG} WHERE created_at < now() - make_interval(days => $1)`, [d]);
      const c = await q(`DELETE FROM ${T_CONV} WHERE started_at < now() - make_interval(days => $1)`, [d]);
      return { conversations: c.rowCount, messages: m.rowCount };
    },

    // Cost tracking (no content, no user ids). Kept for usageKeepDays.
    async recordUsage({ schoolId, seconds }) {
      await q(
        `INSERT INTO ${SCHEMA}.usage_daily (day, school_id, chats, seconds) VALUES (current_date, $1, 1, $2)
         ON CONFLICT (day, school_id) DO UPDATE SET chats = ${SCHEMA}.usage_daily.chats + 1, seconds = ${SCHEMA}.usage_daily.seconds + EXCLUDED.seconds`,
        [schoolId, Math.max(0, Math.round(seconds || 0))]
      );
    },

    async usage(daysBack = 30) {
      const d = Math.max(1, Math.min(400, Number(daysBack) || 30));
      const r = await q(
        `SELECT to_char(day, 'YYYY-MM-DD') AS day, school_id, chats, seconds FROM ${SCHEMA}.usage_daily
         WHERE day > current_date - $1::int ORDER BY day DESC, school_id`,
        [d]
      );
      return r.rows.map((x) => ({ day: x.day, schoolId: x.school_id, chats: Number(x.chats), seconds: Number(x.seconds) }));
    },

    async purgeUsage(keepDays = 400) {
      await q(`DELETE FROM ${SCHEMA}.usage_daily WHERE day < current_date - $1::int`, [keepDays]);
    },

    close: () => pool.end(),
  };
}

module.exports = { mergeProfile, createHistory };
