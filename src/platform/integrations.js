"use strict";
const { requireFeature } = require("./features");
// Phase 4: CRM connection, API keys, webhooks (admin), and the public Platform API v1.
//
// Admin (session cookie):   /platform/api/schools/:sid/integrations/{crm,api-keys,webhooks,deliveries}
// Public (API key):         /v1/{agents,calls,campaigns,knowledge,schools}
//   Authorization: Bearer sk_live_...   (or X-Api-Key)
//   A platform key (super admin, scope schools:write) picks a school with X-School-Id.
const crypto = require("crypto");
const { Readable } = require("stream");
const log = require("../log");
const { safeUrl } = require("./crm");
const { toE164 } = require("./telephony/contacts-import");
const { EVENTS } = require("./webhooks");
const { readContacts } = require("./telephony/contacts-import");

const SCOPES = ["agents:read", "agents:write", "calls:read", "calls:write", "campaigns:write", "knowledge:read", "knowledge:write", "schools:write"];
const SCHOOL_SCOPES = SCOPES.filter((s) => s !== "schools:write");
const bad = (status, ...problems) => Object.assign(new Error("bad_request"), { status, problems });
const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const hashKey = (k) => crypto.createHash("sha256").update(k).digest("hex");
const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const rand62 = (n) => Array.from(crypto.randomBytes(n), (b) => B62[b % 62]).join("");

// A request body we already read, replayed for a shared route handler.
function replay(req, body) {
  const buf = Buffer.from(JSON.stringify(body || {}));
  return Object.assign(Readable.from([buf]), { method: req.method, url: req.url, headers: { ...req.headers, "content-type": "application/json", "content-length": String(buf.length) } });
}

function createIntegrations({ store, telephony, agentsApi, crm, webhooks, secrets, send, readBody, now = () => new Date() }) {
  const q = (t, p) => store.pool.query(t, p);

  // ---------- API keys ----------
  const KEY_COLS = "id, school_id, name, key_prefix, scopes, created_at, last_used_at, revoked, revoked_at";
  const keys = {
    async list(schoolId) { return (await q(`SELECT ${KEY_COLS} FROM platform.api_keys WHERE school_id = $1 OR (school_id IS NULL AND $2::boolean) ORDER BY created_at DESC`, [schoolId, false])).rows; },
    async listPlatform() { return (await q(`SELECT ${KEY_COLS} FROM platform.api_keys WHERE school_id IS NULL ORDER BY created_at DESC`)).rows; },
    async create(schoolId, name, scopes, user) {
      const raw = "sk_live_" + rand62(40);
      const id = crypto.randomUUID();
      await q("INSERT INTO platform.api_keys (id, school_id, name, key_hash, key_prefix, scopes, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [id, schoolId, name, hashKey(raw), raw.slice(0, 14), scopes, user ? user.id : null]);
      const r = await q(`SELECT ${KEY_COLS} FROM platform.api_keys WHERE id = $1`, [id]);
      return { key: raw, apiKey: r.rows[0] };
    },
    async revoke(schoolId, id) {
      const r = schoolId === null
        ? await q("UPDATE platform.api_keys SET revoked = true, revoked_at = now() WHERE school_id IS NULL AND id = $1 AND NOT revoked", [id])
        : await q("UPDATE platform.api_keys SET revoked = true, revoked_at = now() WHERE school_id = $1 AND id = $2 AND NOT revoked", [schoolId, id]);
      return r.rowCount;
    },
    async byRaw(raw) {
      if (!/^sk_live_[0-9A-Za-z]{40}$/.test(raw || "")) return null;
      const r = await q(`SELECT ${KEY_COLS} FROM platform.api_keys WHERE key_hash = $1`, [hashKey(raw)]);
      return r.rows[0] || null;
    },
  };
  const touched = new Map();
  function touch(k) {
    if (Date.now() - (touched.get(k.id) || 0) < 60000) return;
    touched.set(k.id, Date.now());
    q("UPDATE platform.api_keys SET last_used_at = now() WHERE id = $1", [k.id]).catch(() => {});
  }

  // ---------- CRM connection (admin) ----------
  async function crmView(sid) {
    const c = await crm.connection(sid);
    if (!c) return { connection: null };
    const tokenSet = c.auth_secret_ref ? !!(await secrets.get(c.auth_secret_ref, sid)) : false;
    return { connection: { ...c, auth_secret_ref: secrets.isSchoolName(c.auth_secret_ref) ? "" : c.auth_secret_ref, token_source: !c.auth_secret_ref ? "none" : secrets.isSchoolName(c.auth_secret_ref) ? "encrypted" : "key_vault", token_set: tokenSet } };
  }
  async function crmSave(sid, b, ctx) {
    const cur = await crm.connection(sid);
    const p = {};
    if (b.mode !== undefined) { if (!["sandbox", "live"].includes(b.mode)) throw bad(400, "Mode must be sandbox or live."); p.mode = b.mode; }
    if (b.base_url !== undefined) { p.base_url = str(b.base_url, 300); if (p.base_url) safeUrl(p.base_url, process.env.CRM_ALLOW_PRIVATE_URLS === "1"); }
    if (b.auth_header !== undefined) { if (!/^[A-Za-z][A-Za-z0-9-]{0,40}$/.test(b.auth_header)) throw bad(400, "The auth header name is not valid."); p.auth_header = b.auth_header; }
    if (b.auth_scheme !== undefined) { if (!/^[A-Za-z]{0,20}$/.test(b.auth_scheme)) throw bad(400, "The auth scheme must be a word like Bearer, or empty."); p.auth_scheme = b.auth_scheme; }
    if (b.field_mapping !== undefined) {
      const fm = b.field_mapping && typeof b.field_mapping === "object" && !Array.isArray(b.field_mapping) ? b.field_mapping : null;
      if (!fm || Object.keys(fm).length > 40 || Object.entries(fm).some(([k, v]) => !/^[A-Za-z0-9_]{1,60}$/.test(k) || typeof v !== "string" || !/^[A-Za-z0-9_.-]{1,60}$/.test(v))) throw bad(400, "Field mapping must be a JSON object of our field name to the CRM's field name, for example {\"phone\": \"mobile\"}.");
      p.field_mapping = fm;
    }
    if (b.endpoints !== undefined) {
      const e = b.endpoints && typeof b.endpoints === "object" ? b.endpoints : {};
      const out = {};
      for (const [op, v] of Object.entries(e)) {
        if (!crm.OPS.includes(op)) throw bad(400, "Unknown endpoint: " + op);
        if (!v || !["GET", "POST", "PATCH", "PUT", "DELETE"].includes(v.method) || typeof v.path !== "string" || !v.path.startsWith("/") || v.path.length > 200) throw bad(400, "Endpoint " + op + " needs a method and a path starting with /.");
        out[op] = { method: v.method, path: v.path };
      }
      p.endpoints = out;
    }
    // Token: a Key Vault name (platform admins only) or the token itself (stored encrypted for this school).
    if (b.auth_secret_ref !== undefined && b.auth_secret_ref !== "") {
      if (!ctx.isSuper) throw bad(403, "Only a platform admin can point to a Key Vault secret. Paste the token instead.");
      if (!/^[A-Z][A-Z0-9_]{0,80}$/.test(b.auth_secret_ref) || secrets.isSchoolName(b.auth_secret_ref)) throw bad(400, "Key Vault names look like CORE_CRM_TOKEN (Key Vault secret CORE-CRM-TOKEN).");
      p.auth_secret_ref = b.auth_secret_ref;
    }
    if (typeof b.auth_token === "string" && b.auth_token.trim()) {
      const ref = cur && secrets.isSchoolName(cur.auth_secret_ref) ? cur.auth_secret_ref : secrets.newName("CRM");
      await secrets.set(sid, ref, b.auth_token.trim().slice(0, 4000));
      p.auth_secret_ref = ref;
    }
    if (b.clear_token === true) { if (cur && secrets.isSchoolName(cur.auth_secret_ref)) await secrets.remove(sid, cur.auth_secret_ref); p.auth_secret_ref = ""; }
    if ((p.mode || (cur && cur.mode)) === "live" && !(p.base_url !== undefined ? p.base_url : cur && cur.base_url)) throw bad(400, "Add the CRM base URL for live mode.");
    await crm.save(sid, p);
    return { before: cur ? { mode: cur.mode, base_url: cur.base_url } : null, after: { mode: p.mode, base_url: p.base_url, token_changed: !!(b.auth_token || b.clear_token || b.auth_secret_ref) } };
  }

  // ---------- admin routes ----------
  async function school(req, res, sid, parts, ctx, actor, audit) {
    const m = req.method;
    const [area, id, more] = parts;
    // School switches: the CRM connection needs "CRM actions"; keys, webhooks and deliveries need "API and webhooks".
    const switchKey = area === "crm" ? "crm_actions" : ["api-keys", "webhooks", "deliveries"].includes(area) ? "platform_api" : null;
    if (switchKey) requireFeature(await store.school.get(sid), switchKey, ctx);
    const u = new URL(req.url || "/", "http://x");
    if (area === "crm") {
      if (!id && m === "GET") return send(res, 200, { ...(await crmView(sid)), endpoints: crm.DEFAULT_ENDPOINTS, canUseKeyVault: !!ctx.isSuper, canStoreSecrets: secrets.canStore() });
      if (!id && m === "PUT") {
        const ch = await crmSave(sid, await readBody(req), ctx);
        await audit("crm.updated", "crm_connection", sid, ch.before, ch.after);
        return send(res, 200, await crmView(sid));
      }
      if (id === "test" && m === "POST") { const r = await crm.test(sid); return send(res, 200, { ...r, ...(await crmView(sid)) }); }
      if (id === "sandbox" && m === "GET") return send(res, 200, { records: await crm.sandbox(sid).records(60) });
      if (id === "sandbox" && m === "POST") {
        const b = await readBody(req);
        const r = await crm.sandbox(sid).addStudent({ name: str(b.name, 120), phone: b.phone, email: str(b.email, 200) });
        await audit("crm.sandbox_student_added", "crm_sandbox", r.id, null, { name: r.name });
        return send(res, 201, { student: r });
      }
      return send(res, 405, { error: "method_not_allowed" });
    }
    if (area === "api-keys") {
      if (!id && m === "GET") return send(res, 200, { keys: await keys.list(sid), scopes: ctx.isSuper ? SCOPES : SCHOOL_SCOPES, platformKeys: ctx.isSuper ? await keys.listPlatform() : [] });
      if (!id && m === "POST") {
        const b = await readBody(req);
        const name = str(b.name, 80);
        if (!name) throw bad(400, "Give the key a name, like \"CRM integration\".");
        const scopes = [...new Set((Array.isArray(b.scopes) ? b.scopes : []).filter((s) => SCOPES.includes(s)))];
        if (!scopes.length) throw bad(400, "Pick at least one permission.");
        const platform = scopes.includes("schools:write");
        if (platform && !ctx.isSuper) throw bad(403, "Only platform admins can create keys that create schools.");
        const r = await keys.create(platform ? null : sid, name, scopes, actor);
        await audit("api_key.created", "api_key", r.apiKey.id, null, { name, scopes, prefix: r.apiKey.key_prefix });
        return send(res, 201, r);
      }
      if (id && (m === "DELETE" || (more === "revoke" && m === "POST"))) {
        let n = await keys.revoke(sid, id);
        if (!n && ctx.isSuper) n = await keys.revoke(null, id);
        if (!n) return send(res, 404, { error: "not_found" });
        await audit("api_key.revoked", "api_key", id, null, { revoked: true });
        return send(res, 200, { ok: true });
      }
      return send(res, 405, { error: "method_not_allowed" });
    }
    if (area === "webhooks") {
      if (!id && m === "GET") return send(res, 200, { webhooks: await webhooks.hooks.list(sid), events: EVENTS, canUseKeyVault: !!ctx.isSuper });
      if (!id && m === "POST") {
        const b = await readBody(req);
        const events = [...new Set((Array.isArray(b.events) ? b.events : []).filter((e) => EVENTS.includes(e) || e === "*"))];
        if (!events.length) throw bad(400, "Pick at least one event.");
        let secretRef = "";
        if (b.secret_ref) {
          if (!ctx.isSuper) throw bad(403, "Only a platform admin can use a Key Vault secret.");
          if (!/^[A-Z][A-Z0-9_]{0,80}$/.test(b.secret_ref) || secrets.isSchoolName(b.secret_ref)) throw bad(400, "Key Vault names look like CORE_WEBHOOK_SECRET.");
          secretRef = b.secret_ref;
        }
        const r = await webhooks.hooks.create(sid, { url: str(b.url, 500), events, description: str(b.description, 200), secretRef });
        await audit("webhook.created", "webhook", r.webhook.id, null, { url: r.webhook.url, events });
        return send(res, 201, r);
      }
      const hook = id && await webhooks.hooks.get(sid, id);
      if (!hook) return send(res, 404, { error: "not_found" });
      if (!more && m === "PATCH") {
        const b = await readBody(req); const p = {};
        if (b.url !== undefined) p.url = str(b.url, 500);
        if (b.description !== undefined) p.description = str(b.description, 200);
        if (b.active !== undefined) p.active = !!b.active;
        if (b.events !== undefined) { p.events = [...new Set((Array.isArray(b.events) ? b.events : []).filter((e) => EVENTS.includes(e) || e === "*"))]; if (!p.events.length) throw bad(400, "Pick at least one event."); }
        const row = await webhooks.hooks.update(sid, id, p);
        await audit("webhook.updated", "webhook", id, { url: hook.url, events: hook.events, active: hook.active }, p);
        return send(res, 200, { webhook: row });
      }
      if (!more && m === "DELETE") { await webhooks.hooks.remove(sid, id); await audit("webhook.deleted", "webhook", id, { url: hook.url }, null); return send(res, 200, { ok: true }); }
      if (more === "test" && m === "POST") {
        const b = await readBody(req);
        const r = await webhooks.sendTest(sid, id, b.event);
        await audit("webhook.test_sent", "webhook", id, null, { event: r.event, ok: r.ok });
        return send(res, 200, r);
      }
      if (more === "deliveries" && m === "GET") return send(res, 200, { deliveries: await webhooks.hooks.deliveries(sid, id, Math.min(100, Number(u.searchParams.get("limit")) || 30)) });
      if (more === "secret" && m === "GET") {
        const s = await webhooks.hooks.secret(sid, id);
        await audit("webhook.secret_viewed", "webhook", id, null, null);
        return send(res, 200, { secret: s || null, source: secrets.isSchoolName(hook.secret_ref) ? "encrypted" : "key_vault" });
      }
      if (more === "rotate" && m === "POST") {
        if (!secrets.isSchoolName(hook.secret_ref) && !ctx.isSuper) throw bad(403, "This secret is managed in Key Vault.");
        const secret = await webhooks.hooks.rotate(sid, id);
        await audit("webhook.secret_rotated", "webhook", id, null, null);
        return send(res, 200, { secret });
      }
      return send(res, 405, { error: "method_not_allowed" });
    }
    if (area === "deliveries" && id && more === "retry" && m === "POST") {
      if (!(await webhooks.hooks.retry(sid, id))) return send(res, 404, { error: "not_found" });
      setImmediate(() => webhooks.tick().catch(() => {}));
      return send(res, 200, { ok: true });
    }
    return null;
  }

  // ---------- public API v1 ----------
  const limits = new Map();
  function limited(keyId) {
    const t = Date.now(); const w = limits.get(keyId) || { start: t, n: 0 };
    if (t - w.start > 60000) { w.start = t; w.n = 0; }
    w.n++; limits.set(keyId, w);
    return w.n > 300;
  }
  function apiError(res, status, code, message, problems) {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ error: { code, message, ...(problems ? { problems } : {}) } }));
  }
  const need = (k, scope) => {
    const ok = k.scopes.includes(scope) || (scope.endsWith(":read") && k.scopes.includes(scope.replace(":read", ":write")));
    if (!ok) throw Object.assign(new Error("forbidden"), { status: 403, code: "insufficient_scope", message: "This key needs the " + scope + " permission." });
  };
  // A response from a shared admin handler, re-shaped for the API.
  function capture(res) {
    const out = { status: 200, body: null };
    const fake = { writeHead: (s) => { out.status = s; return fake; }, setHeader() {}, end: (b) => { out.body = b ? JSON.parse(b) : null; }, headersSent: false };
    return { fake, out };
  }
  async function delegate(handler, req, res, args, body) {
    const { fake, out } = capture(res);
    await handler(body !== undefined ? replay(req, body) : req, fake, ...args);
    if (out.status >= 400) return apiError(res, out.status, out.body && out.body.error || "error", (out.body && out.body.problems && out.body.problems[0]) || "Request failed.", out.body && out.body.problems);
    return send(res, out.status, out.body);
  }

  async function v1(req, res) {
    const u = new URL(req.url || "/", "http://x");
    const parts = u.pathname.split("/").filter(Boolean).slice(1);   // after "v1"
    const m = req.method;
    const raw = (/^Bearer\s+(\S+)$/i.exec(req.headers.authorization || "") || [])[1] || req.headers["x-api-key"];
    const key = await keys.byRaw(raw);
    if (!key || key.revoked) return apiError(res, 401, "unauthorized", "Send a valid API key: Authorization: Bearer sk_live_...");
    if (limited(key.id)) return apiError(res, 429, "rate_limited", "Too many requests. The limit is 300 per minute per key.");
    touch(key);
    if (key.school_id) {   // a school's own key works only while its "API and webhooks" switch is on
      const sch = await store.school.get(key.school_id);
      if (!sch || !(sch.features && sch.features.platform_api)) return apiError(res, 403, "api_off", "The API is turned off for this school.");
    }
    const [r0, id, sub] = parts;
    const audit = (schoolId) => (action, targetType, targetId, before, after) => store.audit({ schoolId, user: null, action: "api." + action, targetType, targetId, before, after: { ...(after || {}), api_key: key.key_prefix } });

    // Schools (platform key only)
    if (r0 === "schools") {
      need(key, "schools:write");
      if (m !== "POST" || id) return apiError(res, 405, "method_not_allowed", "Use POST /v1/schools.");
      const b = await readBody(req);
      const name = str(b.name, 120);
      if (!name) return apiError(res, 400, "invalid", "name is required.");
      const crmId = b.crm_school_id ? str(b.crm_school_id, 80) : null;
      if (crmId && await store.platform.schoolByCrmId(crmId)) return apiError(res, 409, "exists", "A school with this crm_school_id already exists.");
      const sc = await store.platform.createSchool({ name, crm_school_id: crmId, timezone: str(b.timezone, 60) || "America/New_York", features: b.features && typeof b.features === "object" ? b.features : {} });
      if (agentsApi.ensureInApp) await agentsApi.ensureInApp(sc.id, null).catch(() => {});
      await audit(sc.id)("school.created", "school", sc.id, null, { name });
      return send(res, 201, { school: sc });
    }

    // Everything else is inside one school.
    let sid = key.school_id;
    if (!sid) {
      sid = req.headers["x-school-id"];
      if (!UUID.test(sid || "")) return apiError(res, 400, "school_required", "Platform keys must send X-School-Id.");
    }
    const sch = await store.school.get(sid);
    if (!sch) return apiError(res, 404, "not_found", "School not found.");
    if (sch.status !== "active") return apiError(res, 403, "school_paused", "This school is paused.");
    const ctx = { isSuper: false, role: "school_admin", schoolId: sid };
    const au = audit(sid);
    const auditFn = (a, t, i, b, af) => au(a, t, i, b, af);

    if (r0 === "agents") {
      need(key, m === "GET" ? "agents:read" : "agents:write");
      if (m === "DELETE") return apiError(res, 405, "method_not_allowed", "Agents can't be deleted through the API. PATCH status instead.");
      if (id && m === "PATCH") {
        const b = await readBody(req);
        if (b.status !== undefined) {
          if (!["active", "paused"].includes(b.status)) return apiError(res, 400, "invalid", "status must be active or paused.");
          if (!(await store.agents.get(sid, id))) return apiError(res, 404, "not_found", "Agent not found.");
          await store.agents.setStatus(sid, id, b.status);
          delete b.status;
          if (!Object.keys(b).length) return send(res, 200, { agent: await store.agents.get(sid, id) });
        }
        return delegate(agentsApi.school, req, res, [sid, ["agents", id], ctx, null, auditFn], b);
      }
      return delegate(agentsApi.school, req, res, [sid, ["agents", ...(id ? [id] : [])], ctx, null, auditFn]);
    }

    if (r0 === "knowledge") {
      if (m === "GET") {
        need(key, "knowledge:read");
        if (u.searchParams.get("agent_id")) req.url = "/x?agent=" + encodeURIComponent(u.searchParams.get("agent_id"));
        return delegate(agentsApi.school, req, res, [sid, ["knowledge"], ctx, null, auditFn]);
      }
      need(key, "knowledge:write");
      if (m === "POST" && !id) { const b = await readBody(req); return delegate(agentsApi.school, req, res, [sid, ["knowledge", "docs"], ctx, null, auditFn], { ...b, agentId: b.agent_id || b.agentId || null }); }
      if (id && (m === "PATCH" || m === "DELETE")) return delegate(agentsApi.school, req, res, [sid, ["knowledge", "docs", id], ctx, null, auditFn]);
      return apiError(res, 405, "method_not_allowed", "Use GET or POST /v1/knowledge, PATCH or DELETE /v1/knowledge/:id.");
    }

    const tel = telephony.tel;
    if (r0 === "calls") {
      if (m === "GET" && !id) {
        need(key, "calls:read");
        const f = Object.fromEntries(u.searchParams);
        const day = /^\d{4}-\d{2}-\d{2}$/.test(f.date || "") ? f.date : null;
        const r = await tel.calls.list(sid, { agentId: f.agent_id, outcome: f.outcome, direction: f.direction, attention: f.needs_attention === "true",
          from: day || (/^\d{4}-\d{2}-\d{2}/.test(f.from || "") ? f.from : undefined), to: day ? new Date(Date.parse(day + "T00:00:00Z") + 86400000).toISOString() : (/^\d{4}-\d{2}-\d{2}/.test(f.to || "") ? f.to : undefined),
          limit: f.limit, offset: f.offset });
        return send(res, 200, { calls: r.calls.map(telephony.publicCall), total: r.total });
      }
      if (m === "GET" && id) {
        need(key, "calls:read");
        const c = UUID.test(id) && await tel.calls.get(sid, id);
        if (!c) return apiError(res, 404, "not_found", "Call not found.");
        const [messages, actions] = await Promise.all([tel.calls.messages(sid, id), tel.calls.actions(sid, id)]);
        return send(res, 200, { call: telephony.publicCall(c), transcript: messages.map((x) => ({ role: x.role, agent_name: x.agent_name, content: x.content, at: x.at })), actions: actions.map((a) => ({ kind: a.kind, name: a.name, ok: a.ok, input: a.input, output: a.output, at: a.at })) });
      }
      if (m === "POST" && !id) {
        need(key, "calls:write");
        const b = await readBody(req);
        if (!sch.features.phone_calls) return apiError(res, 403, "phone_calls_off", "Phone calls are not turned on for this school.");
        const to = toE164(b.to);
        if (!to) return apiError(res, 400, "invalid", "to must be a phone number in international format, like +15551234567.");
        const agent = UUID.test(b.agent_id || "") && await store.agents.get(sid, b.agent_id);
        if (!agent || ["in_app_assistant", "student_assistant"].includes(agent.type)) return apiError(res, 400, "invalid", "agent_id must be one of this school's phone agents.");
        const numbers = await tel.numbers.list(sid);
        const number = numbers.find((n) => n.status === "active" && (n.id === b.from_number_id || n.e164 === toE164(b.from)));
        if (!number) return apiError(res, 400, "invalid", "from_number_id (or from) must be one of this school's active numbers.");
        const call = await telephony.placeCall({ schoolId: sid, agent, number, to, isTest: !!b.test });
        await au("call.outbound_started", "call", call.id, null, { to, agent_id: agent.id });
        return send(res, 201, { call: telephony.publicCall(call) });
      }
      return apiError(res, 405, "method_not_allowed", "Use GET /v1/calls, GET /v1/calls/:id or POST /v1/calls.");
    }

    if (r0 === "campaigns") {
      need(key, "campaigns:write");
      if (m === "POST" && !id) {
        const b = await readBody(req);
        const o = telephony.campaignInput({ ...b, phone_number_id: b.from_number_id || b.phone_number_id }, false);
        await telephony.checkRefs(sid, o);
        const c = await tel.campaigns.create(sid, o, null);
        let added = null;
        if (Array.isArray(b.contacts)) added = await addContacts(sid, c.id, b.contacts);
        let campaign = c;
        if (b.start === true) {
          if (!sch.features.outbound_campaigns) return apiError(res, 403, "campaigns_off", "Outbound campaigns are not turned on for this school.");
          if (!c.agent_id || !c.phone_number_id) return apiError(res, 400, "invalid", "agent_id and from_number_id are needed to start.");
          campaign = await tel.campaigns.update(sid, c.id, { status: "active" });
        }
        await au("campaign.created", "campaign", c.id, null, { name: c.name, contacts: added && added.added });
        return send(res, 201, { campaign, contacts: added });
      }
      if (m === "POST" && id && sub === "contacts") {
        if (!UUID.test(id) || !(await tel.campaigns.get(sid, id))) return apiError(res, 404, "not_found", "Campaign not found.");
        const ct = String(req.headers["content-type"] || "");
        let r;
        if (/json/.test(ct)) { const b = await readBody(req); r = await addContacts(sid, id, Array.isArray(b) ? b : b.contacts || []); }
        else {
          const chunks = []; let size = 0;
          for await (const ch of req) { size += ch.length; if (size > 10 * 1048576) return apiError(res, 413, "too_large", "The limit is 10 MB."); chunks.push(ch); }
          const parsed = readContacts(Buffer.concat(chunks), /spreadsheetml|xlsx/.test(ct) ? "x.xlsx" : "x.csv");
          const a = await tel.campaigns.addContacts(sid, id, parsed.contacts);
          r = { added: a.added, duplicates: a.skipped, invalid: parsed.skipped };
        }
        await au("campaign.contacts_added", "campaign", id, null, { added: r.added });
        return send(res, 200, r);
      }
      return apiError(res, 405, "method_not_allowed", "Use POST /v1/campaigns or POST /v1/campaigns/:id/contacts.");
    }
    return apiError(res, 404, "not_found", "Unknown endpoint. See /platform/api/openapi.json.");
  }

  async function addContacts(sid, campaignId, list) {
    const ok = []; let invalid = 0;
    for (const x of list.slice(0, 20000)) {
      const phone = toE164(x && x.phone);
      if (!phone) { invalid++; continue; }
      const variables = x.variables && typeof x.variables === "object" ? Object.fromEntries(Object.entries(x.variables).slice(0, 30).map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 300)])) : {};
      ok.push({ phone, name: str(x.name, 120), variables });
    }
    const a = await telephony.tel.campaigns.addContacts(sid, campaignId, ok);
    return { added: a.added, duplicates: a.skipped, invalid };
  }

  function handleV1(req, res) {
    const p = (req.url || "").split("?")[0];
    if (!(p === "/v1" || p.startsWith("/v1/"))) return false;
    v1(req, res).catch((e) => {
      if (e.status && e.code) return apiError(res, e.status, e.code, e.message);
      if (e.status) return apiError(res, e.status, e.status === 404 ? "not_found" : "invalid", (e.problems && e.problems[0]) || e.message, e.problems);
      log.error("api_v1_error", { msg: String(e && e.message).slice(0, 200) });
      if (!res.headersSent) apiError(res, 500, "server_error", "Something went wrong.");
    });
    return true;
  }

  return { school, handleV1, keys, SCOPES };
}

module.exports = { createIntegrations, SCOPES, hashKey };
