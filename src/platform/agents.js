"use strict";
// Agents, their versions, and knowledge (guides + media), all scoped by school.
//
// Tenancy: every function takes schoolId FIRST and filters on it. Global
// knowledge (school_id NULL) has its own functions, used only by platform
// admins and by the runtime (read only).
const crypto = require("crypto");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (v) => typeof v === "string" && UUID.test(v);
function mustSchool(id) {
  if (!isUuid(id)) throw Object.assign(new Error("school_id_required"), { status: 400 });
  return id;
}

const TYPES = ["sales", "service", "onboarding", "reminders", "all_in_one", "in_app_assistant", "student_assistant", "custom"];
// Chat assistants (Nicky in the CRM, Nicky in the student portal): never on the phone.
const CHAT_TYPES = ["in_app_assistant", "student_assistant"];
const TOOLS = ["lookup", "book", "update", "transfer", "take_message"];
const DEFAULT_TOOLS = { lookup: true, book: false, update: false, transfer: false, take_message: true };
// Fields that belong to a version (status is not versioned: pausing is not an edit).
// Phase 3 phone fields: transfer_number, transfer_agent_ids, webhooks, voicemail_message.
const VERSIONED = ["name", "type", "provider", "fallback_provider", "voice", "openai_voice", "language", "speed", "max_minutes", "greeting", "instructions", "working_hours", "after_hours_message", "tools",
  "transfer_number", "transfer_agent_ids", "webhooks", "voicemail_message",
  // Conversational flow + knowledge scoping: mode, flow, knowledge.
  "mode", "flow", "knowledge", "settings"];
const JSON_COLS = new Set(["tools", "working_hours", "transfer_agent_ids", "webhooks", "flow", "knowledge", "settings"]);
// Defaults for fields older versions don't have (a missing/null value means the default).
const PHONE_DEFAULTS = { transfer_number: "", transfer_agent_ids: [], webhooks: [], voicemail_message: "", mode: "single_prompt", knowledge: { mode: "school", strict: false, ids: [] }, settings: {} };
const AGENT_COLS = "id, school_id, name, type, status, provider, fallback_provider, voice, openai_voice, language, speed::float AS speed, max_minutes, greeting, instructions, working_hours, after_hours_message, tools, transfer_number, transfer_agent_ids, webhooks, voicemail_message, mode, flow, knowledge, settings, version, created_at, updated_at";

const tools = (t) => { const o = { ...DEFAULT_TOOLS }; if (t && typeof t === "object") for (const k of TOOLS) if (k in t) o[k] = !!t[k]; return o; };
const row = (r) => r && { ...r, tools: tools(r.tools) };
const snapshotOf = (a) => { const s = {}; for (const k of VERSIONED) s[k] = a[k] === undefined || (a[k] === null && k in PHONE_DEFAULTS) ? (k in PHONE_DEFAULTS ? PHONE_DEFAULTS[k] : null) : a[k]; s.tools = tools(s.tools); return s; };
// jsonb columns come back with their keys re-ordered, so compare with sorted keys.
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" && !(v instanceof Date) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const titleOf = (content, name) => { const h = /^#\s+(.+)$/m.exec(content || ""); return (h ? h[1] : String(name || "").replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ")).trim().slice(0, 200); };

function agentStore(q) {
  // ---------------- agents ----------------
  const agents = {
    async list(schoolId) {
      const r = await q(`SELECT ${AGENT_COLS} FROM platform.agents WHERE school_id = $1 ORDER BY (type = 'in_app_assistant') DESC, (type = 'student_assistant') DESC, lower(name)`, [mustSchool(schoolId)]);
      return r.rows.map(row);
    },
    async get(schoolId, agentId) {
      if (!isUuid(agentId)) return null;
      const r = await q(`SELECT ${AGENT_COLS} FROM platform.agents WHERE school_id = $1 AND id = $2`, [mustSchool(schoolId), agentId]);
      return row(r.rows[0]) || null;
    },
    // Numbers connected to each agent: { agentId: ["+1...", ...] }.
    async phoneNumbers(schoolId) {
      const r = await q("SELECT agent_id, e164 FROM platform.phone_numbers WHERE school_id = $1 AND agent_id IS NOT NULL ORDER BY e164", [mustSchool(schoolId)]);
      const out = {};
      for (const x of r.rows) (out[x.agent_id] = out[x.agent_id] || []).push(x.e164);
      return out;
    },
    // Observed reply latency of this agent's recent calls.
    async latencyStats(schoolId, agentId) {
      if (!isUuid(agentId)) return null;
      const r = await q(`SELECT min(avg_latency_ms)::int AS low, max(avg_latency_ms)::int AS high, count(*)::int AS calls FROM (
          SELECT avg_latency_ms FROM platform.calls WHERE school_id = $1 AND agent_id = $2 AND avg_latency_ms IS NOT NULL ORDER BY created_at DESC LIMIT 50) x`, [mustSchool(schoolId), agentId]);
      return r.rows[0] && r.rows[0].calls ? r.rows[0] : null;
    },
    async studentAssistant(schoolId) {
      const r = await q(`SELECT ${AGENT_COLS} FROM platform.agents WHERE school_id = $1 AND type = 'student_assistant'`, [mustSchool(schoolId)]);
      return row(r.rows[0]) || null;
    },
    async inAppAssistant(schoolId) {
      const r = await q(`SELECT ${AGENT_COLS} FROM platform.agents WHERE school_id = $1 AND type = 'in_app_assistant'`, [mustSchool(schoolId)]);
      return row(r.rows[0]) || null;
    },
    // Creates the agent and its version 1.
    async create(schoolId, input, user) {
      const id = crypto.randomUUID();
      const a = { ...input, tools: tools(input.tools) };
      const cols = ["id", "school_id", "created_by", ...VERSIONED.filter((k) => a[k] !== undefined)];
      const vals = [id, mustSchool(schoolId), user ? user.id : null, ...VERSIONED.filter((k) => a[k] !== undefined).map((k) => (JSON_COLS.has(k) ? JSON.stringify(a[k]) : a[k]))];
      const r = await q(`INSERT INTO platform.agents (${cols.join(", ")}) VALUES (${cols.map((_, i) => "$" + (i + 1)).join(", ")}) RETURNING ${AGENT_COLS}`, vals);
      const created = row(r.rows[0]);
      await addVersion(schoolId, created, 1, input.note || "Created", user);
      return created;
    },
    // Saves changes as a new version. Returns { agent, changed }.
    async update(schoolId, agentId, patch, user, note) {
      const cur = await agents.get(schoolId, agentId);
      if (!cur) return null;
      const next = { ...snapshotOf(cur) };
      for (const k of VERSIONED) if (patch[k] !== undefined && !(patch[k] === null && k in PHONE_DEFAULTS)) next[k] = k === "tools" ? tools(patch[k]) : patch[k];
      if (same(next, snapshotOf(cur))) return { agent: cur, changed: false };
      const version = cur.version + 1;
      const sets = VERSIONED.map((k, i) => `${k} = $${i + 3}`).join(", ");
      const vals = VERSIONED.map((k) => (JSON_COLS.has(k) ? (next[k] == null ? null : JSON.stringify(next[k])) : next[k]));
      const r = await q(`UPDATE platform.agents SET ${sets}, version = ${version}, updated_at = now() WHERE school_id = $1 AND id = $2 RETURNING ${AGENT_COLS}`, [schoolId, agentId, ...vals]);
      const agent = row(r.rows[0]);
      await addVersion(schoolId, agent, version, note || "", user);
      return { agent, changed: true };
    },
    async setStatus(schoolId, agentId, status) {
      const r = await q(`UPDATE platform.agents SET status = $3, updated_at = now() WHERE school_id = $1 AND id = $2 RETURNING ${AGENT_COLS}`, [mustSchool(schoolId), agentId, status]);
      return row(r.rows[0]) || null;
    },
    async remove(schoolId, agentId) {
      const r = await q("DELETE FROM platform.agents WHERE school_id = $1 AND id = $2", [mustSchool(schoolId), agentId]);
      return r.rowCount;
    },
    async versions(schoolId, agentId) {
      const r = await q(`SELECT version, note, user_email, created_at FROM platform.agent_versions WHERE school_id = $1 AND agent_id = $2 ORDER BY version DESC LIMIT 200`, [mustSchool(schoolId), agentId]);
      return r.rows;
    },
    async version(schoolId, agentId, version) {
      const r = await q(`SELECT version, snapshot, note, user_email, created_at FROM platform.agent_versions WHERE school_id = $1 AND agent_id = $2 AND version = $3`, [mustSchool(schoolId), agentId, Number(version) || 0]);
      return r.rows[0] || null;
    },
    // Roll back = save the old snapshot as a NEW version, so nothing is lost.
    async rollback(schoolId, agentId, version, user) {
      const v = await agents.version(schoolId, agentId, version);
      if (!v) return null;
      const { mode, ...snap } = v.snapshot;   // the agent type is fixed at creation
      const res = await agents.update(schoolId, agentId, snap, user, `Rolled back to v${v.version}`);
      return res;
    },
  };
  async function addVersion(schoolId, agent, version, note, user) {
    await q(`INSERT INTO platform.agent_versions (agent_id, school_id, version, snapshot, note, created_by, user_email) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [agent.id, schoolId, version, JSON.stringify(snapshotOf(agent)), String(note || "").slice(0, 200), user ? user.id : null, user ? user.email : null]);
  }

  // ---------------- knowledge ----------------
  function scopeSql(schoolId, agentId, knowledge) {
    const k = knowledge || {};
    if (k.mode === "selected") {
      const ids = (Array.isArray(k.ids) ? k.ids : []).filter(isUuid);
      return { sql: "((school_id = $1 AND agent_id = $2) OR (id = ANY($3::uuid[]) AND ((school_id = $1 AND agent_id IS NULL) OR school_id IS NULL)))", vals: [mustSchool(schoolId), agentId, ids] };
    }
    return { sql: "((school_id = $1 AND (agent_id IS NULL OR agent_id = $2)) OR school_id IS NULL)", vals: [mustSchool(schoolId), agentId] };
  }
  // scope: { agentId } = one agent's private guides; { agentId: null } = school-wide.
  const DOC_LIST = "id, school_id, agent_id, folder, name, format, title, length(content) AS size, updated_at";
  const kb = {
    async list(schoolId, { agentId = null } = {}) {
      const r = await q(`SELECT ${DOC_LIST} FROM platform.kb_documents WHERE school_id = $1 AND agent_id IS NOT DISTINCT FROM $2 ORDER BY lower(folder), lower(title)`, [mustSchool(schoolId), agentId]);
      return r.rows;
    },
    async get(schoolId, docId) {
      if (!isUuid(docId)) return null;
      const r = await q(`SELECT ${DOC_LIST}, content FROM platform.kb_documents WHERE school_id = $1 AND id = $2`, [mustSchool(schoolId), docId]);
      return r.rows[0] || null;
    },
    async create(schoolId, { agentId = null, folder = "", name, format = "md", content = "" }, user) {
      const r = await q(`INSERT INTO platform.kb_documents (id, school_id, agent_id, folder, name, format, title, content, created_by)
                         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${DOC_LIST}`,
        [crypto.randomUUID(), mustSchool(schoolId), agentId, folder, name, format, titleOf(content, name), content, user ? user.id : null]);
      return r.rows[0];
    },
    async update(schoolId, docId, { content, folder, name }) {
      const cur = await kb.get(schoolId, docId);
      if (!cur) return null;
      const c = content === undefined ? cur.content : content;
      const r = await q(`UPDATE platform.kb_documents SET content = $3, title = $4, folder = $5, name = $6, updated_at = now()
                         WHERE school_id = $1 AND id = $2 RETURNING ${DOC_LIST}`,
        [schoolId, docId, c, titleOf(c, name || cur.name), folder === undefined ? cur.folder : folder, name || cur.name]);
      return r.rows[0];
    },
    async remove(schoolId, docId) {
      const r = await q("DELETE FROM platform.kb_documents WHERE school_id = $1 AND id = $2", [mustSchool(schoolId), docId]);
      return r.rowCount;
    },
    // Everything one agent may read. knowledge.mode "school" (default): its own
    // guides + school-wide + global. "selected": its own guides + ONLY the ids
    // given, and only if they are this school's shared guides or global ones
    // (never another agent's private guides, never another school's).
    async forAgent(schoolId, agentId, knowledge) {
      const { sql, vals } = scopeSql(schoolId, agentId, knowledge);
      const r = await q(`SELECT id, school_id, agent_id, scope, folder, name, format, title, content, updated_at FROM platform.kb_documents
                         WHERE ${sql} ORDER BY lower(folder), lower(name)`, vals);
      return r.rows;
    },
    // Cheap change check for the runtime cache.
    async stamp(schoolId, agentId, knowledge) {
      const { sql, vals } = scopeSql(schoolId, agentId, knowledge);
      const r = await q(`SELECT count(*)::int AS n, coalesce(max(updated_at), 'epoch') AS t FROM platform.kb_documents WHERE ${sql}`, vals);
      return r.rows[0].n + ":" + new Date(r.rows[0].t).getTime();
    },
    // What the Agent Editor can attach: this agent's own, school-wide and global guides.
    async attachable(schoolId, agentId) {
      const r = await q(`SELECT ${DOC_LIST}, scope FROM platform.kb_documents
                         WHERE (school_id = $1 AND (agent_id IS NULL OR agent_id = $2)) OR school_id IS NULL
                         ORDER BY (agent_id IS NULL), (school_id IS NULL), lower(folder), lower(title)`, [mustSchool(schoolId), agentId]);
      return r.rows;
    },
    // Keeps only ids this agent may attach (same rule as forAgent "selected").
    async allowedIds(schoolId, agentId, ids) {
      const list = (ids || []).filter(isUuid);
      if (!list.length) return [];
      const r = await q(`SELECT id FROM platform.kb_documents WHERE id = ANY($3::uuid[])
                         AND ((school_id = $1 AND agent_id IS NULL) OR school_id IS NULL OR (school_id = $1 AND agent_id = $2))`, [mustSchool(schoolId), agentId, list]);
      const ok = new Set(r.rows.map((x) => x.id));
      return list.filter((x) => ok.has(x));
    },
    // ---- global (platform admins only) ----
    async listGlobal() {
      const r = await q(`SELECT ${DOC_LIST} FROM platform.kb_documents WHERE school_id IS NULL ORDER BY lower(folder), lower(title)`);
      return r.rows;
    },
    async getGlobal(docId) {
      if (!isUuid(docId)) return null;
      const r = await q(`SELECT ${DOC_LIST}, content FROM platform.kb_documents WHERE school_id IS NULL AND id = $1`, [docId]);
      return r.rows[0] || null;
    },
    async createGlobal({ folder = "", name, format = "md", content = "" }, user) {
      const r = await q(`INSERT INTO platform.kb_documents (id, school_id, agent_id, folder, name, format, title, content, created_by)
                         VALUES ($1,NULL,NULL,$2,$3,$4,$5,$6,$7) RETURNING ${DOC_LIST}`,
        [crypto.randomUUID(), folder, name, format, titleOf(content, name), content, user ? user.id : null]);
      return r.rows[0];
    },
    async updateGlobal(docId, { content, folder, name }) {
      const cur = await kb.getGlobal(docId);
      if (!cur) return null;
      const c = content === undefined ? cur.content : content;
      const r = await q(`UPDATE platform.kb_documents SET content = $2, title = $3, folder = $4, name = $5, updated_at = now() WHERE school_id IS NULL AND id = $1 RETURNING ${DOC_LIST}`,
        [docId, c, titleOf(c, name || cur.name), folder === undefined ? cur.folder : folder, name || cur.name]);
      return r.rows[0];
    },
    async removeGlobal(docId) {
      const r = await q("DELETE FROM platform.kb_documents WHERE school_id IS NULL AND id = $1", [docId]);
      return r.rowCount;
    },
  };

  // ---------------- media ----------------
  const MEDIA_COLS = "id, school_id, agent_id, folder, filename, mime, size, created_at";
  const media = {
    // schoolId null = global.
    async list(schoolId, { agentId = null } = {}) {
      const r = schoolId
        ? await q(`SELECT ${MEDIA_COLS} FROM platform.kb_media WHERE school_id = $1 AND agent_id IS NOT DISTINCT FROM $2 ORDER BY created_at DESC`, [mustSchool(schoolId), agentId])
        : await q(`SELECT ${MEDIA_COLS} FROM platform.kb_media WHERE school_id IS NULL ORDER BY created_at DESC`);
      return r.rows;
    },
    async create(schoolId, { agentId = null, folder = "", filename, mime, size, storageKey, id }, user) {
      const r = await q(`INSERT INTO platform.kb_media (id, school_id, agent_id, folder, filename, mime, size, storage_key, created_by)
                         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${MEDIA_COLS}`,
        [id || crypto.randomUUID(), schoolId, agentId, folder, filename, mime, size, storageKey, user ? user.id : null]);
      return r.rows[0];
    },
    // For serving /kb-files/<id>/<name>: id is a random uuid, like an unlisted link.
    async byId(id) {
      if (!isUuid(id)) return null;
      const r = await q(`SELECT ${MEDIA_COLS}, storage_key FROM platform.kb_media WHERE id = $1`, [id]);
      return r.rows[0] || null;
    },
    async remove(schoolId, id) {
      const r = schoolId
        ? await q("DELETE FROM platform.kb_media WHERE school_id = $1 AND id = $2 RETURNING storage_key", [mustSchool(schoolId), id])
        : await q("DELETE FROM platform.kb_media WHERE school_id IS NULL AND id = $1 RETURNING storage_key", [id]);
      return r.rows[0] || null;
    },
    async keysForAgent(schoolId, agentId) {
      const r = await q("SELECT storage_key FROM platform.kb_media WHERE school_id = $1 AND agent_id = $2", [mustSchool(schoolId), agentId]);
      return r.rows.map((x) => x.storage_key);
    },
  };

  return { agents, kb, media };
}

module.exports = { agentStore, TYPES, TOOLS, DEFAULT_TOOLS, VERSIONED, snapshotOf, titleOf, isUuid, CHAT_TYPES };
