"use strict";
// CRM connector per school. One interface, two adapters:
//   sandbox  a small CRM stored in PostgreSQL (platform.crm_sandbox_records),
//            so bookings can be tested end to end before the real CRM API is ready
//   live     HTTP calls to the school's CRM (base_url + endpoints), with a field
//            mapping between our names and the CRM's, and the auth token taken
//            from Key Vault / the encrypted store by reference.
//
// Interface (all return plain JSON):
//   find({ phone, name, email })                     -> { matches: [person] }
//   availability({ date, lesson_type, location })    -> { slots: [{ start, location, instructor }] }
//   book({ person_id, name, phone, start, lesson_type, location, notes }) -> { ok, lesson }
//   move({ lesson_id, start }) / cancel({ lesson_id, reason })
//   createLead({ name, phone, email, interest }) / updateRecord({ record_id, fields }) / addNote({ person_id, note, task, due_date })
//   test()                                           -> { ok, note }
const crypto = require("crypto");
const { toE164 } = require("../telephony/contacts-import");

const OPS = ["find", "availability", "book", "move", "cancel", "create_lead", "update_record", "add_note", "test"];
const DEFAULT_ENDPOINTS = {
  find: { method: "GET", path: "/students/search?phone={phone}&name={name}&email={email}" },
  availability: { method: "GET", path: "/availability?date={date}&lesson_type={lesson_type}&location={location}" },
  book: { method: "POST", path: "/lessons" },
  move: { method: "PATCH", path: "/lessons/{lesson_id}" },
  cancel: { method: "POST", path: "/lessons/{lesson_id}/cancel" },
  create_lead: { method: "POST", path: "/leads" },
  update_record: { method: "PATCH", path: "/records/{record_id}" },
  add_note: { method: "POST", path: "/notes" },
  test: { method: "GET", path: "/health" },
};
const err = (status, message) => Object.assign(new Error(message), { status, problems: [message] });

// ---------- field mapping: { our_field: "crmField" } ----------
function toCrm(obj, map) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[map[k] || k] = v;
  return out;
}
function fromCrm(v, map) {
  const back = Object.fromEntries(Object.entries(map || {}).map(([a, b]) => [b, a]));
  const walk = (x) => Array.isArray(x) ? x.map(walk) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [back[k] || k, walk(y)])) : x;
  return walk(v);
}

function safeUrl(base, allowPrivate) {
  let u; try { u = new URL(base); } catch (_) { throw err(400, "The CRM base URL is not valid."); }
  if (allowPrivate) return u;
  if (u.protocol !== "https:" || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[)/i.test(u.hostname) || /\.(local|internal)$/i.test(u.hostname)) throw err(400, "Use a public https:// address for the CRM.");
  return u;
}

// ---------- live (HTTP) ----------
function httpAdapter(conn, { token, fetchImpl, allowPrivate }) {
  const base = safeUrl(conn.base_url, allowPrivate).toString().replace(/\/$/, "");
  const map = (conn.field_mapping && typeof conn.field_mapping === "object") ? conn.field_mapping : {};
  const eps = { ...DEFAULT_ENDPOINTS, ...(conn.endpoints || {}) };
  async function call(op, args = {}) {
    const ep = eps[op];
    const crmArgs = toCrm(args, map);
    const used = new Set();
    const path = String(ep.path).replace(/\{([a-z_]+)\}/g, (m, k) => { used.add(k); const v = args[k] != null ? args[k] : ""; return encodeURIComponent(String(v)); })
      .replace(/([?&])[A-Za-z_]+=(?=&|$)/g, "$1").replace(/[?&]+$/, "").replace(/\?&+/, "?").replace(/&&+/g, "&");
    const usedCrm = new Set([...used].map((k) => map[k] || k));
    const body = ep.method === "GET" || ep.method === "DELETE" ? undefined : JSON.stringify(Object.fromEntries(Object.entries(crmArgs).filter(([k]) => !usedCrm.has(k))));
    const headers = { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) };
    if (token) headers[conn.auth_header || "Authorization"] = (conn.auth_scheme ? conn.auth_scheme + " " : "") + token;
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    let r;
    try { r = await fetchImpl(base + (path.startsWith("/") ? path : "/" + path), { method: ep.method, headers, body, signal: ctrl.signal, redirect: "error" }); }
    catch (e) { throw err(502, e.name === "AbortError" ? "The CRM did not answer in time." : "Could not reach the CRM."); }
    finally { clearTimeout(t); }
    const text = await r.text();
    let j; try { j = text ? JSON.parse(text) : {}; } catch (_) { j = { result: text.slice(0, 2000) }; }
    if (!r.ok) throw err(r.status >= 500 ? 502 : 400, "The CRM answered " + r.status + (j && (j.message || j.error) ? ": " + String(j.message || j.error).slice(0, 200) : "."));
    return fromCrm(j && j.data !== undefined && Object.keys(j).length <= 3 ? j.data : j, map);
  }
  const list = (x, key) => (Array.isArray(x) ? x : Array.isArray(x && x[key]) ? x[key] : x ? [x] : []);
  return {
    mode: "live",
    find: async (a) => ({ matches: list(await call("find", a), "matches") }),
    availability: async (a) => ({ slots: list(await call("availability", a), "slots") }),
    book: async (a) => ({ ok: true, lesson: await call("book", a) }),
    move: async (a) => ({ ok: true, lesson: await call("move", a) }),
    cancel: async (a) => ({ ok: true, result: await call("cancel", a) }),
    createLead: async (a) => ({ ok: true, lead: await call("create_lead", a) }),
    updateRecord: async (a) => ({ ok: true, record: await call("update_record", { record_id: a.record_id, ...(a.fields || {}) }) }),
    addNote: async (a) => ({ ok: true, note: await call("add_note", a) }),
    test: async () => { await call("test", {}); return { ok: true, note: "The CRM answered." }; },
  };
}

// ---------- sandbox (PostgreSQL) ----------
const LOCATIONS = ["Main office", "North branch"];
const INSTRUCTORS = ["Alex", "Sam", "Jordan"];
function sandboxAdapter(q, schoolId, now) {
  const row = (r) => ({ id: r.id, type: r.kind, ...r.data, phone: r.phone || r.data.phone || null, status: r.status });
  async function person(id) {
    const r = await q("SELECT * FROM platform.crm_sandbox_records WHERE school_id = $1 AND id = $2 AND kind IN ('student','lead')", [schoolId, id]);
    return r.rows[0] || null;
  }
  async function lessonsOf(pid) {
    const r = await q("SELECT * FROM platform.crm_sandbox_records WHERE school_id = $1 AND kind = 'lesson' AND person_id = $2 AND status = 'booked' ORDER BY data->>'start'", [schoolId, pid]);
    return r.rows.map(row);
  }
  async function insert(kind, data, extra = {}) {
    const id = crypto.randomUUID();
    await q("INSERT INTO platform.crm_sandbox_records (id, school_id, kind, person_id, phone, data, status) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [id, schoolId, kind, extra.person_id || null, extra.phone || null, JSON.stringify(data), extra.status || (kind === "lesson" ? "booked" : "active")]);
    return id;
  }
  async function booked(start, location) {
    const r = await q("SELECT 1 FROM platform.crm_sandbox_records WHERE school_id = $1 AND kind = 'lesson' AND status = 'booked' AND data->>'start' = $2 AND data->>'location' = $3", [schoolId, start, location]);
    return r.rowCount > 0;
  }
  const day = (d) => new Date(d.getTime()).toISOString().slice(0, 10);
  return {
    mode: "sandbox",
    async find({ phone, name, email } = {}) {
      const p = phone ? toE164(phone) : null;
      const vals = [schoolId]; const ors = [];
      if (p) { vals.push(p); ors.push("phone = $" + vals.length); }
      if (name && String(name).trim().length >= 2) { vals.push("%" + String(name).trim().replace(/[%_\\]/g, "") + "%"); ors.push("data->>'name' ILIKE $" + vals.length); }
      if (email) { vals.push(String(email).trim().toLowerCase()); ors.push("lower(data->>'email') = $" + vals.length); }
      if (!ors.length) return { matches: [] };
      const r = await q(`SELECT * FROM platform.crm_sandbox_records WHERE school_id = $1 AND kind IN ('student','lead') AND (${ors.join(" OR ")}) ORDER BY kind DESC, created_at LIMIT 5`, vals);
      const matches = [];
      for (const x of r.rows) matches.push({ ...row(x), upcoming_lessons: (await lessonsOf(x.id)).map((l) => ({ lesson_id: l.id, start: l.start, lesson_type: l.lesson_type, location: l.location, instructor: l.instructor })) });
      return { matches };
    },
    async availability({ date, lesson_type, location } = {}) {
      const start = /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? new Date(date + "T00:00:00Z") : new Date(now().getTime() + 86400000);
      const slots = [];
      for (let d = 0; d < (date ? 1 : 3) && slots.length < 8; d++) {
        const ds = day(new Date(start.getTime() + d * 86400000));
        for (const h of [9, 10, 11, 13, 14, 15, 16]) {
          for (const loc of location ? [location] : LOCATIONS) {
            const s = ds + "T" + String(h).padStart(2, "0") + ":00";
            if (!(await booked(s, loc))) slots.push({ start: s, location: loc, instructor: INSTRUCTORS[(h + loc.length) % 3], lesson_type: lesson_type || "lesson" });
            if (slots.length >= 8) break;
          }
          if (slots.length >= 8) break;
        }
      }
      return { slots };
    },
    async book({ person_id, name, phone, email, start, lesson_type, location, notes } = {}) {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(start || "")) throw err(400, "start must be like 2026-12-05T10:00");
      const loc = location || LOCATIONS[0];
      if (await booked(String(start).slice(0, 16), loc)) throw err(409, "That time was just taken. Offer another slot.");
      let pid = person_id;
      if (pid && !(await person(pid))) throw err(404, "No student or lead with that id.");
      if (!pid) {
        const p = phone ? toE164(phone) : null;
        const found = p ? (await this.find({ phone: p })).matches[0] : null;
        pid = found ? found.id : await insert("lead", { name: name || "", email: email || "", source: "voice agent" }, { phone: p });
      }
      const lesson = { start: String(start).slice(0, 16), lesson_type: lesson_type || "lesson", location: loc, instructor: INSTRUCTORS[start.length % 3], notes: notes || "" };
      const id = await insert("lesson", lesson, { person_id: pid });
      return { ok: true, lesson: { lesson_id: id, person_id: pid, ...lesson } };
    },
    async move({ lesson_id, start } = {}) {
      const r = await q("SELECT * FROM platform.crm_sandbox_records WHERE school_id = $1 AND id = $2 AND kind = 'lesson' AND status = 'booked'", [schoolId, lesson_id]);
      if (!r.rows[0]) throw err(404, "No booked lesson with that id.");
      if (await booked(String(start).slice(0, 16), r.rows[0].data.location)) throw err(409, "That time is taken.");
      await q("UPDATE platform.crm_sandbox_records SET data = data || $3, updated_at = now() WHERE school_id = $1 AND id = $2", [schoolId, lesson_id, JSON.stringify({ start: String(start).slice(0, 16), moved_from: r.rows[0].data.start })]);
      return { ok: true, lesson: { lesson_id, ...r.rows[0].data, start: String(start).slice(0, 16) } };
    },
    async cancel({ lesson_id, reason } = {}) {
      const r = await q("UPDATE platform.crm_sandbox_records SET status = 'cancelled', data = data || $3, updated_at = now() WHERE school_id = $1 AND id = $2 AND kind = 'lesson' AND status = 'booked'", [schoolId, lesson_id, JSON.stringify({ cancel_reason: reason || "" })]);
      if (!r.rowCount) throw err(404, "No booked lesson with that id.");
      return { ok: true, result: { lesson_id, status: "cancelled" } };
    },
    async createLead({ name, phone, email, interest } = {}) {
      const p = phone ? toE164(phone) : null;
      const id = await insert("lead", { name: name || "", email: email || "", interest: interest || "", source: "voice agent" }, { phone: p });
      return { ok: true, lead: { id, name, phone: p, email, interest } };
    },
    async updateRecord({ record_id, fields } = {}) {
      const allowed = Object.fromEntries(Object.entries(fields || {}).filter(([k, v]) => /^(name|email|address|interest|notes|preferred_time|permit_number_last4)$/.test(k) && typeof v !== "object").map(([k, v]) => [k, String(v).slice(0, 300)]));
      if (!Object.keys(allowed).length) throw err(400, "Nothing to update.");
      const r = await q("UPDATE platform.crm_sandbox_records SET data = data || $3, updated_at = now() WHERE school_id = $1 AND id = $2 AND kind IN ('student','lead')", [schoolId, record_id, JSON.stringify(allowed)]);
      if (!r.rowCount) throw err(404, "No student or lead with that id.");
      return { ok: true, record: { id: record_id, ...allowed } };
    },
    async addNote({ person_id, note, task, due_date } = {}) {
      if (person_id && !(await person(person_id))) throw err(404, "No student or lead with that id.");
      const id = await insert(task ? "task" : "note", { note: String(note || task || "").slice(0, 2000), due_date: due_date || null }, { person_id: person_id || null });
      return { ok: true, note: { id, person_id, kind: task ? "task" : "note" } };
    },
    async test() { return { ok: true, note: "Sandbox CRM is ready." }; },
    // For the admin's sandbox panel.
    async records(limit = 50) {
      const r = await q(`SELECT s.*, p.data->>'name' AS person_name FROM platform.crm_sandbox_records s LEFT JOIN platform.crm_sandbox_records p ON p.id = s.person_id AND p.school_id = s.school_id
        WHERE s.school_id = $1 ORDER BY s.updated_at DESC LIMIT $2`, [schoolId, limit]);
      return r.rows.map((x) => ({ ...row(x), person_id: x.person_id, person_name: x.person_name, updated_at: x.updated_at }));
    },
    async addStudent({ name, phone, email }) {
      const p = toE164(phone);
      if (!p) throw err(400, "Enter the phone number in international format.");
      const id = await insert("student", { name: String(name || "").slice(0, 120), email: String(email || "").slice(0, 200) }, { phone: p });
      return { id, name, phone: p };
    },
  };
}

function createCrm({ pool, secrets, fetchImpl = globalThis.fetch, now = () => new Date(), allowPrivate = process.env.CRM_ALLOW_PRIVATE_URLS === "1" }) {
  const q = (t, p) => pool.query(t, p);
  const COLS = "id, school_id, mode, base_url, auth_secret_ref, auth_header, auth_scheme, endpoints, field_mapping, last_test_at, last_test_ok, last_test_note, updated_at";
  async function connection(schoolId) {
    const r = await q(`SELECT ${COLS} FROM platform.crm_connections WHERE school_id = $1`, [schoolId]);
    return r.rows[0] || null;
  }
  async function save(schoolId, p) {
    const cur = await connection(schoolId);
    const next = { mode: "sandbox", base_url: "", auth_secret_ref: "", auth_header: "Authorization", auth_scheme: "Bearer", endpoints: {}, field_mapping: {}, ...(cur || {}), ...p };
    await q(`INSERT INTO platform.crm_connections (id, school_id, mode, base_url, auth_secret_ref, auth_header, auth_scheme, endpoints, field_mapping)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (school_id) DO UPDATE SET mode = $3, base_url = $4, auth_secret_ref = $5, auth_header = $6, auth_scheme = $7, endpoints = $8, field_mapping = $9, updated_at = now()`,
    [cur ? cur.id : crypto.randomUUID(), schoolId, next.mode, next.base_url, next.auth_secret_ref, next.auth_header, next.auth_scheme, JSON.stringify(next.endpoints || {}), JSON.stringify(next.field_mapping || {})]);
    return connection(schoolId);
  }
  // null when the school has no CRM connection (CRM tools stay off).
  async function adapterFor(schoolId, conn) {
    conn = conn || await connection(schoolId);
    if (!conn) return null;
    if (conn.mode === "sandbox") return sandboxAdapter(q, schoolId, now);
    if (!conn.base_url) return null;
    const token = conn.auth_secret_ref ? await secrets.get(conn.auth_secret_ref, schoolId) : "";
    return httpAdapter(conn, { token, fetchImpl, allowPrivate });
  }
  async function test(schoolId) {
    const conn = await connection(schoolId);
    let ok = false, note;
    try {
      if (!conn) throw err(400, "Save the CRM connection first.");
      if (conn.mode === "live" && conn.auth_secret_ref && !(await secrets.get(conn.auth_secret_ref, schoolId))) throw err(400, "The CRM token " + conn.auth_secret_ref + " was not found in Key Vault or the server settings.");
      const a = await adapterFor(schoolId, conn);
      if (!a) throw err(400, "Add the CRM base URL.");
      const r = await a.test(); ok = !!r.ok; note = r.note;
    } catch (e) { note = e.message; }
    await q("UPDATE platform.crm_connections SET last_test_at = now(), last_test_ok = $2, last_test_note = $3 WHERE school_id = $1", [schoolId, ok, String(note || "").slice(0, 300)]);
    return { ok, note };
  }
  return { connection, save, adapterFor, test, sandbox: (schoolId) => sandboxAdapter(q, schoolId, now), DEFAULT_ENDPOINTS, OPS };
}

module.exports = { createCrm, toCrm, fromCrm, DEFAULT_ENDPOINTS, safeUrl };
