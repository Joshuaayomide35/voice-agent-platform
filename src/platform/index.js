"use strict";
// Platform API (/platform/api/*) and the React admin app (/app/*).
// Does not touch Nicky's routes, relay or /admin.
const fs = require("fs");
const path = require("path");
const log = require("../log");
const { hashPassword, verifyPassword } = require("../admin");
const { contextFrom, access, requireSuper } = require("./tenancy");
const { createStore, isUuid, FEATURES } = require("./store");
const { createAgentsApi, agentInput } = require("./agents-api");
const { createTelephony } = require("./telephony");
const { createSecrets } = require("./secrets");
const { createCrm } = require("./crm");
const { createWebhooks } = require("./webhooks");
const { createIntegrations } = require("./integrations");
const { createUsage } = require("./usage");
const { createNotifier } = require("./notify");
const { createReports } = require("./reports");
const { openapi, postman } = require("./openapi");
const { createRuntime } = require("./runtime");
const { createWebCalls } = require("./webcall");
const { createCrmLogs } = require("./crm-logs");
const { createMinutes } = require("./minutes");
const { createAgentTemplates } = require("./agent-templates");
const { createWebsite } = require("./website");
const { createSetupGuide } = require("./setup-guide");
const { createConductor } = require("./conductor");
const { createTwilioAccount } = require("./twilio-account");
const { requireFeature } = require("./features");
const { TYPES: AGENT_TYPES, CHAT_TYPES } = require("./agents");

const SESSION_HOURS = 12;
const INVITE_HOURS = 72, RESET_HOURS = 2;
const MAX_BODY = 512 * 1024;   // long prompts and flows
const COOKIE = "vp_sid";
const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[A-Za-z]{2,24}$/;
const TZ = (() => { try { return new Set(Intl.supportedValuesOf("timeZone")); } catch (_) { return null; } })();
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
// Hash a fixed string once so a login for an unknown email takes as long as a real one.
const DUMMY_HASH = hashPassword("not-a-real-password-" + Math.random());

function bad(status, ...problems) { return Object.assign(new Error("bad_request"), { status, problems }); }
const str = (v, max) => String(v == null ? "" : v).trim().slice(0, max);

function cleanHours(h) {
  if (h == null) return {};
  if (typeof h !== "object" || Array.isArray(h)) throw bad(400, "Working hours are not valid.");
  const out = {};
  for (const d of DAYS) {
    const v = h[d];
    if (v == null || v === false) { out[d] = null; continue; }
    if (!HHMM.test(v.open || "") || !HHMM.test(v.close || "") || v.open >= v.close) throw bad(400, `Working hours for ${d}: opening time must be before closing time (HH:MM).`);
    out[d] = { open: v.open, close: v.close };
  }
  return out;
}
function cleanFeatures(f) {
  const out = {};
  if (f && typeof f === "object") for (const k of Object.keys(FEATURES)) if (k in f) out[k] = !!f[k];
  return out;
}
function cleanTimezone(tz) {
  const t = str(tz, 64);
  if (TZ && !TZ.has(t)) throw bad(400, "Pick a time zone from the list.");
  return t;
}

function createPlatform({ env, verifySso, store, publicDir, mailer, testTokens, config, voices, openUpstream, telephonyDeps = {} }) {
  store = store !== undefined ? store : createStore({ connectionString: env.databaseUrl, poolMax: env.dbPoolMax });
  const enabled = !!store;
  const secureCookie = process.env.ADMIN_COOKIE_SECURE !== "0";
  const failures = new Map(); // ip|email -> { n, until }
  const appDir = path.join(publicDir, "app");
  const mediaDir = env.platformMediaDir || path.join(__dirname, "..", "..", "config", "platform-media");

  const ip = (req) => (env.trustProxy && req.headers["x-forwarded-for"] ? String(req.headers["x-forwarded-for"]).split(",")[0].trim() : (req.socket && req.socket.remoteAddress) || "").replace(/^::ffff:/, "");
  const baseUrl = (req) => (env.publicUrl || ((secureCookie ? "https://" : "http://") + req.headers.host)).replace(/\/$/, "");

  function send(res, status, body, headers = {}) {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers });
    res.end(JSON.stringify(body));
  }
  function readCookie(req) {
    const m = new RegExp("(?:^|;\\s*)" + COOKIE + "=([A-Za-z0-9_-]{20,})").exec(req.headers.cookie || "");
    return m ? m[1] : null;
  }
  // SameSite=None (admin app on another site, calling this API directly) always needs Secure.
  const sameSite = env.cookieSameSite || "Lax";
  const setCookie = (value, maxAge) => COOKIE + "=" + value + "; Path=/; HttpOnly; SameSite=" + sameSite + "; Max-Age=" + maxAge + (secureCookie || sameSite === "None" ? "; Secure" : "");
  // The admin app's own address when it is not served from here (Vercel preview).
  // Entries may use * for part of one host label, e.g. https://app-*-team.vercel.app
  const appOrigins = (env.corsOrigins || []).map((o) => o.includes("*")
    ? new RegExp("^" + o.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[a-z0-9-]*") + "$", "i")
    : o.toLowerCase());
  const allowedAppOrigin = (origin) => {
    let o; try { o = new URL(origin).origin; } catch (_) { return false; }
    return appOrigins.some((a) => (typeof a === "string" ? a === o.toLowerCase() : a.test(o)));
  };
  // Where set-password links point: the admin app the request came from (when it's one of ours),
  // else this server's public address.
  const appBase = (req) => (req.headers.origin && allowedAppOrigin(req.headers.origin) ? new URL(req.headers.origin).origin : baseUrl(req));
  function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { reject(bad(413, "Request too large.")); req.destroy(); } else chunks.push(c); });
      req.on("end", () => {
        if (!chunks.length) return resolve({});
        try { const v = JSON.parse(Buffer.concat(chunks).toString("utf8")); resolve(v && typeof v === "object" ? v : {}); } catch (_) { reject(bad(400, "Request body is not valid JSON.")); }
      });
      req.on("error", reject);
    });
  }
  // Writes only from our own app: custom header + same host (blocks cross-site forms).
  function sameSiteWrite(req) {
    if (req.headers["x-platform"] !== "1") return false;
    const origin = req.headers.origin;
    if (!origin) return true;
    if (allowedAppOrigin(origin)) return true;
    try { return new URL(origin).host === req.headers.host; } catch (_) { return false; }
  }
  function limited(key) {
    const f = failures.get(key);
    return f && f.n >= 8 && f.until > Date.now();
  }
  function fail(key) {
    const f = failures.get(key);
    const cur = f && f.until > Date.now() ? f : { n: 0, until: 0 };
    cur.n++; cur.until = Date.now() + 15 * 60 * 1000;
    failures.set(key, cur);
    if (failures.size > 10000) failures.clear();
  }

  async function context(req) {
    const raw = readCookie(req);
    if (!raw) return { raw: null, ctx: null };
    const row = await store.sessions.get(raw);
    return { raw, ctx: contextFrom(row) };
  }
  const who = (ctx) => ctx && ctx.user;

  async function me(ctx) {
    const out = { user: ctx.user, role: ctx.role, schoolId: ctx.schoolId, actingSchoolId: ctx.actingSchoolId, school: null };
    if (ctx.schoolId) out.school = await store.school.get(ctx.schoolId);
    return out;
  }

  async function startSession(res, user, req, extra = {}) {
    const raw = await store.sessions.create({ userId: user.id, schoolId: user.school_id, hours: SESSION_HOURS, ip: ip(req) });
    await store.users.touchLogin(user.id);
    return send(res, 200, { ok: true, ...extra }, { "Set-Cookie": setCookie(raw, SESSION_HOURS * 3600) });
  }

  // Can the platform send email right now? (a mailer passed in, or an email service in the settings)
  async function canEmail() { return !!mailer || !!(notifier && (await notifier.provider())); }

  // Make a set-password link and email it when an email service is set up. The link is also
  // returned so the admin can copy it if the email can't be sent.
  async function inviteLink(req, user, purpose) {
    const hours = purpose === "invite" ? INVITE_HOURS : RESET_HOURS;
    const raw = await store.tokens.create(user, purpose, hours);
    const link = appBase(req) + "/app/set-password#token=" + raw;
    let emailed = false, emailError = null;
    try {
      if (mailer) { await mailer.send({ to: user.email, kind: purpose, link }); emailed = true; }
      else if (notifier && (await notifier.provider())) {
        const school = user.school_id ? await store.school.get(user.school_id) : null;
        await notifier.sendAccountEmail({ to: user.email, kind: purpose, link, name: user.name, schoolName: school && school.name, expiresInHours: hours, schoolId: user.school_id || null });
        emailed = true;
      }
    } catch (e) { emailError = "The email couldn't be sent. Copy the link and send it yourself."; log.warn("platform_mail_failed", { code: e.code || e.name }); }
    if (!emailed && !emailError) emailError = "Email sending isn't set up on the server yet, so no email went out. Copy the link and send it yourself.";
    return { link, emailed, emailError, expiresInHours: hours };
  }

  // ---------- auth ----------
  async function login(req, res) {
    const body = await readBody(req);
    const email = str(body.email, 254).toLowerCase();
    const key = ip(req) + "|" + email;
    if (limited(key) || limited(ip(req))) return send(res, 429, { error: "too_many_attempts", problems: ["Too many wrong attempts. Try again in 15 minutes."] });
    const user = EMAIL.test(email) ? await store.users.byEmail(email) : null;
    const ok = verifyPassword(String(body.password || ""), user && user.password_hash ? user.password_hash : DUMMY_HASH) && !!user && !!user.password_hash;
    if (!ok || user.status !== "active") {
      fail(key); fail(ip(req));
      await new Promise((r) => setTimeout(r, 300));
      if (ok && user.status === "disabled") return send(res, 403, { error: "disabled", problems: ["This account is turned off. Ask your admin to turn it back on."] });
      return send(res, 401, { error: "wrong_login", problems: ["Wrong email or password."] });
    }
    if (user.school_id) {
      const s = await store.school.get(user.school_id);
      if (!s || s.status !== "active") return send(res, 403, { error: "school_paused", problems: ["Your school's account is paused. Contact support."] });
    }
    failures.delete(key);
    log.info("platform_login", { role: user.role });
    await store.audit({ schoolId: user.school_id, user, action: "auth.login", ip: ip(req) });
    return startSession(res, user, req);
  }

  // CRM single sign-on: the CRM's signed RS256 login token (same as Nicky).
  async function sso(req, res) {
    if (limited(ip(req))) return send(res, 429, { error: "too_many_attempts", problems: ["Too many attempts. Try again in 15 minutes."] });
    const body = await readBody(req);
    let id;
    try { id = verifySso(String(body.token || "")); } catch (e) {
      fail(ip(req));
      return send(res, 401, { error: e.code || "invalid_token", problems: ["The sign-in link from your CRM is not valid or has expired. Open it again from the CRM."] });
    }
    const school = await store.platform.schoolByCrmId(id.schoolId);
    if (!school) return send(res, 403, { error: "school_not_set_up", problems: ["Your school is not set up on the platform yet. Contact support."] });
    if (school.status !== "active") return send(res, 403, { error: "school_paused", problems: ["Your school's account is paused. Contact support."] });
    let user = await store.users.bySso(id.issuer, id.sub);
    if (user && user.school_id !== school.id) return send(res, 403, { error: "school_mismatch", problems: ["This login belongs to a different school."] });
    if (!user) {
      // First visit from the CRM: create the account. Admins in the CRM become school admins.
      const role = /^(admin|owner|school_admin)$/i.test(String(id.platformRole || id.role || "")) ? "school_admin" : "school_staff";
      const email = (EMAIL.test(String(id.email || "")) ? String(id.email) : id.sub.replace(/[^\w.-]/g, "_").slice(0, 60) + "@" + school.id.slice(0, 8) + ".sso.invalid").toLowerCase();
      const name = str([id.firstName, id.lastName].filter(Boolean).join(" ") || id.username || "", 120);
      try {
        user = await store.school.addMember(school.id, { email, name, role, ssoIssuer: id.issuer, ssoSubject: id.sub, status: "active" });
      } catch (e) {
        if (e.code === "23505") return send(res, 409, { error: "email_taken", problems: ["An account with this email already exists. Sign in with your password instead."] });
        throw e;
      }
      await store.audit({ schoolId: school.id, user, action: "user.sso_created", targetType: "user", targetId: user.id, after: { email: user.email, role } });
    }
    if (user.status === "disabled") return send(res, 403, { error: "disabled", problems: ["This account is turned off. Ask your admin to turn it back on."] });
    await store.audit({ schoolId: school.id, user, action: "auth.sso_login", ip: ip(req) });
    return startSession(res, user, req);
  }

  async function setPassword(req, res) {
    const body = await readBody(req);
    const pw = String(body.password || "");
    if (pw.length < 10) return send(res, 400, { error: "weak_password", problems: ["Use at least 10 characters."] });
    if (pw.length > 200) return send(res, 400, { error: "weak_password", problems: ["Use at most 200 characters."] });
    const t = await store.tokens.consume(String(body.token || ""));
    if (!t) return send(res, 400, { error: "bad_token", problems: ["This link has expired or was already used. Ask your admin for a new one."] });
    const user = await store.users.byId(t.user_id);
    if (!user || user.status === "disabled") return send(res, 400, { error: "bad_token", problems: ["This account is turned off."] });
    await store.users.setPassword(user.id, hashPassword(pw));
    await store.sessions.destroyForUser(user.id);
    await store.audit({ schoolId: user.school_id, user, action: t.purpose === "invite" ? "user.invite_accepted" : "user.password_reset", targetType: "user", targetId: user.id });
    return startSession(res, { ...user, status: "active" }, req);
  }

  async function forgot(req, res) {
    const body = await readBody(req);
    const email = str(body.email, 254).toLowerCase();
    if (limited(ip(req))) return send(res, 429, { error: "too_many_attempts", problems: ["Too many attempts. Try again in 15 minutes."] });
    fail(ip(req)); // counts toward the limit so this can't be used to spam
    const user = EMAIL.test(email) ? await store.users.byEmail(email) : null;
    const can = await canEmail();
    if (user && user.status !== "disabled" && can) await inviteLink(req, user, "reset");
    // Same answer either way, so it doesn't reveal which emails exist.
    return send(res, 200, { ok: true, emailed: can, message: can ? "If that email has an account, a reset link is on its way." : "Ask your school admin or platform support to send you a reset link." });
  }

  // ---------- validation ----------
  async function schoolInput(body, { partial }) {
    const out = {};
    if (!partial || body.name !== undefined) { out.name = str(body.name, 120); if (!out.name) throw bad(400, "Enter the school name."); }
    if (body.crm_school_id !== undefined) { out.crm_school_id = str(body.crm_school_id, 64) || null; if (out.crm_school_id && !/^[\w.-]+$/.test(out.crm_school_id)) throw bad(400, "CRM school ID can only use letters, numbers, dot, dash and underscore."); }
    if (body.timezone !== undefined) out.timezone = cleanTimezone(body.timezone);
    if (body.working_hours !== undefined) out.working_hours = cleanHours(body.working_hours);
    if (body.features !== undefined) out.features = cleanFeatures(body.features);
    if (body.status !== undefined) { if (!["active", "paused"].includes(body.status)) throw bad(400, "Status must be active or paused."); out.status = body.status; }
    return out;
  }
  function memberInput(body, { partial }) {
    const out = {};
    if (!partial) {
      out.email = str(body.email, 254).toLowerCase();
      if (!EMAIL.test(out.email)) throw bad(400, "Enter a valid email address.");
    }
    if (body.name !== undefined) out.name = str(body.name, 120);
    if (body.role !== undefined || !partial) { out.role = body.role || "school_staff"; if (!["school_admin", "school_staff"].includes(out.role)) throw bad(400, "Role must be admin or staff."); }
    if (partial && body.status !== undefined) { if (!["active", "disabled"].includes(body.status)) throw bad(400, "Status must be active or disabled."); out.status = body.status; }
    return out;
  }
  const dupEmail = (e) => e && e.code === "23505" && bad(409, "Someone with this email already has an account.");

  const runtime = store ? createRuntime({ store }) : null;
  // Live OpenAI web calls (Agent Editor > Test). getTel: test calls are kept in Calls.
  const webCalls = store ? createWebCalls({ store, runtime, env, fetchImpl: telephonyDeps.fetchImpl || globalThis.fetch, config, getTel: () => (telephony ? telephony.tel : null), getFinalize: () => (telephony ? telephony.finalize : null), now: telephonyDeps.now || (() => new Date()) }) : null;
  const agentTemplates = store ? createAgentTemplates({ pool: store.pool, TYPES: AGENT_TYPES, CHAT_TYPES }) : null;
  const agentsApi = store ? createAgentsApi({ store, send, readBody, mediaDir, testTokens, config, voices, openUpstream, env, webCalls, agentTemplates }) : null;
  // Phase 3: phone numbers, calls, transfers and campaigns.
  // Phase 4: secrets by reference, CRM connector, signed webhooks.
  const secrets = store ? createSecrets({ pool: store.pool, fetchImpl: telephonyDeps.fetchImpl }) : null;
  const crm = store ? createCrm({ pool: store.pool, secrets, fetchImpl: telephonyDeps.fetchImpl, now: telephonyDeps.now }) : null;
  const webhooks = store ? createWebhooks({ pool: store.pool, secrets, fetchImpl: telephonyDeps.fetchImpl, now: telephonyDeps.now }) : null;
  // Phase 5: usage & cost roll-ups and email alerts, run when a call ends.
  const usage = store ? createUsage({ pool: store.pool }) : null;
  const notifier = store ? createNotifier({ pool: store.pool, secrets, fetchImpl: telephonyDeps.fetchImpl, appUrl: process.env.PLATFORM_PUBLIC_URL || "" }) : null;
  const crmLogs = store ? createCrmLogs({ pool: store.pool, secrets, fetchImpl: telephonyDeps.fetchImpl, now: telephonyDeps.now }) : null;
  const minutes = store ? createMinutes({ pool: store.pool, notifier, now: telephonyDeps.now }) : null;
  const afterCall = async (call) => {
    await usage.rollupCall(call.school_id, call.created_at);
    await minutes.charge(call);   // Milestone 2: prepaid minutes (never throws)
    await crmLogs.queue(call);   // Milestone 2: the call log goes to the DSS CRM (never throws)
    if (telephony) await telephony.autoEnroll(call);   // Dialer: auto-enroll campaigns (never throws)
    if ((call.needs_attention || call.callback_requested) && !call.is_test) await notifier.callFlagged(call);
  };
  const twilioAccount = store && secrets ? createTwilioAccount({ pool: store.pool, secrets, fetchImpl: telephonyDeps.fetchImpl || globalThis.fetch }) : null;
  const telephony = store ? createTelephony({ env, store, runtime, config, openUpstream, voices: telephonyDeps.voices || voices, providers: telephonyDeps.providers, kbFallback: telephonyDeps.kb, fetchImpl: telephonyDeps.fetchImpl, carriers: telephonyDeps.carriers, summarizeCall: telephonyDeps.summarizeCall, now: telephonyDeps.now, crm, events: webhooks, secrets, onFinalized: afterCall, twilioAccount }) : null;
  // Milestone 2: the setup guide (onboarding agent for new schools).
  const setupGuide = store ? createSetupGuide({ store, pool: store.pool, env, fetchImpl: telephonyDeps.fetchImpl || globalThis.fetch }) : null;
  // Conductor: the AI assistant that works the platform as the signed-in user (through this same API).
  const conductor = store ? createConductor({ store, pool: store.pool, env, fetchImpl: telephonyDeps.fetchImpl || globalThis.fetch, handler: (q, s) => handleAll(q, s) }) : null;
  const conductorUse = new Map();   // user id -> { n, until }: at most 60 turns per 10 minutes
  const guideUse = new Map();   // user id -> { n, until }: at most 40 questions per 10 minutes
  // Milestone 2: the website agent (public widget routes under /w/).
  const website = store ? createWebsite({ store, pool: store.pool, runtime, webCalls, getTel: () => (telephony ? telephony.tel : null), getFinalize: () => (telephony ? telephony.finalize : null),
    env, fetchImpl: telephonyDeps.fetchImpl || globalThis.fetch, now: telephonyDeps.now, isAppOrigin: (o) => allowedAppOrigin(o) }) : null;
  const integrations = store ? createIntegrations({ store, telephony, agentsApi, crm, webhooks, secrets, send, readBody }) : null;
  let webSessions = () => [];
  const reports = store ? createReports({ store, telephony, usage, notifier, send, readBody, now: telephonyDeps.now || (() => new Date()), webSessions: () => webSessions() }) : null;

  // ---------- agent templates (platform admin) ----------
  async function templatesApi(req, res, p, actor, auditCtx) {
    const m = req.method;
    const au = (a, id, after) => auditCtx(null, a, "agent_template", id, null, after);
    if (!p.length && m === "GET") return send(res, 200, { templates: await agentTemplates.list({ all: true }) });
    if (!p.length && m === "POST") {
      const b = await readBody(req);
      let agent = null;
      if (b.from_agent) {
        if (!isUuid(b.from_agent.school_id) || !isUuid(b.from_agent.agent_id)) throw bad(400, "Pick the agent to save as a template.");
        agent = await store.agents.get(b.from_agent.school_id, b.from_agent.agent_id);
        if (!agent || CHAT_TYPES.includes(agent.type)) throw bad(400, "That agent can't be saved as a template.");
      }
      const t = await agentTemplates.create(b, { userId: actor.id, agent, agentInput });
      await au("agent_template.created", t.id, { name: t.name, from_agent: agent ? agent.id : null });
      return send(res, 201, { template: t });
    }
    if (isUuid(p[0]) && p.length === 1 && m === "GET") { const t = await agentTemplates.get(p[0]); return t ? send(res, 200, { template: t }) : send(res, 404, { error: "not_found" }); }
    if (isUuid(p[0]) && p.length === 1 && m === "PATCH") {
      const t = await agentTemplates.update(p[0], await readBody(req), { agentInput });
      if (!t) return send(res, 404, { error: "not_found" });
      await au("agent_template.updated", t.id, { name: t.name, status: t.status });
      return send(res, 200, { template: t });
    }
    if (isUuid(p[0]) && p.length === 1 && m === "DELETE") {
      const t = await agentTemplates.get(p[0]);
      if (!t || !(await agentTemplates.remove(p[0]))) return send(res, 404, { error: "not_found" });
      await au("agent_template.deleted", p[0], { name: t.name });
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: "not_found" });
  }

  // ---------- CRM call logs (platform admin) ----------
  async function crmLogsApi(req, res, p, actor, auditCtx) {
    const m = req.method;
    const au = (a, after) => auditCtx(null, a, "crm_logs", null, null, after);
    if (!p.length && m === "GET") {
      const sp = new URL(req.url, "http://x").searchParams;
      return send(res, 200, { settings: await crmLogs.settings(), ...(await crmLogs.recent({ status: sp.get("status") || null })) });
    }
    if (!p.length && m === "PUT") {
      const r = await crmLogs.update(await readBody(req), actor.id);
      await au("crm_logs.updated", { enabled: r.settings.enabled, url: r.settings.url, include_transcript: r.settings.include_transcript, include_test_calls: r.settings.include_test_calls });
      return send(res, 200, r);
    }
    if (p[0] === "secret" && m === "POST") { const r = await crmLogs.rotate(actor.id); await au("crm_logs.secret_rotated", {}); return send(res, 200, r); }
    if (p[0] === "test" && m === "POST") { const b = await readBody(req); const r = await crmLogs.sendTest(isUuid(b.school_id) ? b.school_id : null); return send(res, 200, r); }
    if (p[0] === "backfill" && m === "POST") { const b = await readBody(req); const n = await crmLogs.backfill(b.days); await au("crm_logs.backfilled", { days: b.days, queued: n }); return send(res, 200, { queued: n }); }
    if (p[0] === "deliveries" && isUuid(p[1]) && p[2] === "retry" && m === "POST") {
      return (await crmLogs.retry(p[1])) ? send(res, 200, { ok: true }) : send(res, 404, { error: "not_found" });
    }
    return send(res, 404, { error: "not_found" });
  }

  // ---------- routes ----------
  async function api(req, res, url, raw, ctx) {
    const m = req.method;
    const parts = url.slice("/platform/api/".length).split("/").filter(Boolean);
    const write = m !== "GET";
    if (write && !sameSiteWrite(req)) return send(res, 403, { error: "bad_origin", problems: ["Changes must come from the platform app."] });

    // public auth routes
    if (parts[0] === "auth") {
      if (m === "POST" && parts[1] === "login") return login(req, res);
      if (m === "POST" && parts[1] === "sso") return sso(req, res);
      if (m === "POST" && parts[1] === "set-password") return setPassword(req, res);
      if (m === "POST" && parts[1] === "forgot") return forgot(req, res);
      if (m === "POST" && parts[1] === "logout") { await store.sessions.destroy(raw); return send(res, 200, { ok: true }, { "Set-Cookie": setCookie("", 0) }); }
      if (m === "GET" && parts[1] === "me") { if (!ctx) return send(res, 401, { error: "unauthorized" }); return send(res, 200, await me(ctx)); }
      return send(res, 404, { error: "not_found" });
    }
    if (!ctx) return send(res, 401, { error: "unauthorized", problems: ["Please sign in."] });
    const actor = who(ctx);
    const auditCtx = (schoolId, action, targetType, targetId, before, after) => store.audit({ schoolId, user: actor, action, targetType, targetId, before, after, ip: ip(req) });

    // ---- Conductor (/platform/api/conductor/chats...) ----
    if (parts[0] === "conductor" && parts[1] === "chats") {
      if (ctx.role === "school_staff") throw Object.assign(new Error("forbidden"), { status: 403, problems: ["Conductor is for admins. Your role is view only."] });
      const cid = parts[2];
      if (!cid && m === "GET") return send(res, 200, { chats: await conductor.list(ctx) });
      if (!cid && m === "POST") {
        const b = await readBody(req);
        if (b.school_id) access(ctx, b.school_id, "write");
        return send(res, 201, { chat: await conductor.start(ctx, b.school_id, b.agent_id) });
      }
      if (!cid || !isUuid(cid)) return send(res, 404, { error: "not_found" });
      if (parts.length === 3 && m === "GET") return send(res, 200, { chat: await conductor.get(ctx, cid) });
      if (parts.length === 3 && m === "DELETE") return (await conductor.remove(ctx, cid)) ? send(res, 200, { ok: true }) : send(res, 404, { error: "not_found" });
      if (parts.length === 4 && m === "POST" && (parts[3] === "messages" || parts[3] === "decide")) {
        const u = conductorUse.get(actor.id);
        const cur = u && u.until > Date.now() ? u : { n: 0, until: Date.now() + 10 * 60000 };
        if (++cur.n > 60) throw bad(429, "That's a lot of requests in a short time. Try again in a few minutes.");
        conductorUse.set(actor.id, cur);
        const b = await readBody(req);
        if (parts[3] === "messages") return send(res, 200, { chat: await conductor.say(req, ctx, cid, b.text) });
        return send(res, 200, { chat: await conductor.decide(req, ctx, cid, b.approve === true) });
      }
      return send(res, 404, { error: "not_found" });
    }

    // ---- shared helpers for the agent editor ----
    if (parts[0] === "voices" && m === "GET") return agentsApi.voiceList(req, res);
    if (parts[0] === "agent-templates" && m === "GET") return agentsApi.templateList(req, res);
    if (parts[0] === "voice-preview" && m === "POST") {
      if (ctx.role === "school_staff") throw Object.assign(new Error("forbidden"), { status: 403, problems: ["Your role is view only."] });
      return agentsApi.preview(req, res);
    }

    // ---- Phase 5 reports (school scope checked inside) ----
    if (parts[0] === "reports") return reports.route(req, res, parts.slice(1), ctx, actor, auditCtx);

    // ---- Platform Settings > Telephony (Twilio): status and a live connection test ----
    if (parts[0] === "admin" && parts[1] === "telephony") {
      if (!ctx.isSuper) return send(res, 403, { error: "forbidden" });
      const tw = telephony && telephony.carriers ? telephony.carriers.get("twilio") : null;
      if (telephony && telephony.warm) await telephony.warm().catch(() => {});
      const saved = twilioAccount ? twilioAccount.info() : { saved: false };
      const sidRaw = saved.saved ? saved.account_sid : "";
      const base = String(process.env.TELEPHONY_PUBLIC_URL || "").replace(/\/$/, "");
      const info = { configured: !!(tw && tw.configured("TWILIO")), account_sid: sidRaw ? sidRaw.slice(0, 4) + "••••••••" + sidRaw.slice(-4) : "",
        connected_here: !!saved.saved, friendly_name: saved.friendly_name || "", connected_at: saved.connected_at || null, connected_by: saved.by || "", public_url: base,
        voice_url: base ? base + "/twilio/voice" : "", status_url: base ? base + "/twilio/status" : "" };
      if (!parts[2] && m === "GET") return send(res, 200, info);
      // Connect a Twilio account here: checked with Twilio, saved encrypted, used straight away.
      if (parts[2] === "connect" && m === "POST") {
        const b = await readBody(req);
        const a = await twilioAccount.connect(b, actor);
        await auditCtx(null, "telephony.connected", "telephony", null, null, { account_sid: String(b.account_sid || "").trim().slice(0, 6) + "…", friendly_name: a.friendly_name, type: a.type });
        return send(res, 200, { ok: true, account: a });
      }
      if (parts[2] === "disconnect" && m === "POST") {
        await twilioAccount.disconnect(actor);
        await auditCtx(null, "telephony.disconnected", "telephony", null, null, {});
        return send(res, 200, { ok: true });
      }
      if (parts[2] === "test" && m === "POST") {
        if (!info.configured) return send(res, 200, { ...info, ok: false, problems: ["No Twilio account is connected. Connect one on this page."] });
        try {
          const a = await tw.account("TWILIO");
          await auditCtx(null, "telephony.tested", "telephony", null, null, { ok: true, type: a.type });
          return send(res, 200, { ...info, ok: true, account: { friendly_name: a.friendly_name, status: a.status, type: a.type } });
        } catch (e) { return send(res, 200, { ...info, ok: false, problems: e.problems || [e.message] }); }
      }
      return send(res, 404, { error: "not_found" });
    }

    // ---- super admin ----
    if (parts[0] === "admin") {
      requireSuper(ctx);
      if (parts[1] === "crm-logs") return crmLogsApi(req, res, parts.slice(2), actor, auditCtx);
      if (parts[1] === "agent-templates") return templatesApi(req, res, parts.slice(2), actor, auditCtx);
      if (parts[1] === "knowledge") return agentsApi.admin(req, res, parts.slice(1), actor, (a, t, i, b, af) => auditCtx(null, a, t, i, b, af));
      if (parts[1] === "schools") {
        if (parts.length === 2 && m === "GET") return send(res, 200, { schools: await store.platform.schools({ q: new URL(req.url, "http://x").searchParams.get("q") || "" }) });
        if (parts.length === 2 && m === "POST") {
          const body = await readBody(req);
          const input = await schoolInput(body, { partial: false });
          let s;
          try { s = await store.platform.createSchool(input); } catch (e) { if (e.code === "23505") throw bad(409, "Another school already uses this CRM school ID."); throw e; }
          await auditCtx(s.id, "school.created", "school", s.id, null, input);
          await agentsApi.ensureInApp(s.id, actor);
          let invite = null;
          if (body.admin_email) {
            const mi = memberInput({ email: body.admin_email, name: body.admin_name, role: "school_admin" }, { partial: false });
            let u; try { u = await store.school.addMember(s.id, mi); } catch (e) { throw dupEmail(e) || e; }
            invite = await inviteLink(req, u, "invite");
            await auditCtx(s.id, "user.invited", "user", u.id, null, { email: u.email, role: u.role });
          }
          return send(res, 201, { school: s, invite });
        }
        const sid = parts[2];
        if (!isUuid(sid)) return send(res, 404, { error: "not_found" });
        if (parts.length === 3 && m === "GET") { const s = await store.school.get(sid); return s ? send(res, 200, { school: s }) : send(res, 404, { error: "not_found" }); }
        if (parts.length === 3 && m === "PATCH") {
          const before = await store.school.get(sid);
          if (!before) return send(res, 404, { error: "not_found" });
          const input = await schoolInput(await readBody(req), { partial: true });
          if (input.features) input.features = { ...before.features, ...input.features };
          let s; try { s = await store.school.update(sid, input); } catch (e) { if (e.code === "23505") throw bad(409, "Another school already uses this CRM school ID."); throw e; }
          const action = input.status && input.status !== before.status ? (input.status === "paused" ? "school.paused" : "school.resumed") : "school.updated";
          await auditCtx(sid, action, "school", sid, before, input);
          return send(res, 200, { school: s });
        }
        if (parts[3] === "minutes" && parts.length === 4 && m === "PATCH") {
          if (!(await store.school.get(sid))) return send(res, 404, { error: "not_found" });
          const b = await readBody(req);
          const st = await minutes.configure(sid, b);
          await auditCtx(sid, "minutes.configured", "school", sid, null, { enabled: b.enabled, low_alert: b.low_alert });
          return send(res, 200, { minutes: st });
        }
        if (parts[3] === "minutes" && parts[4] === "top-up" && m === "POST") {
          if (!(await store.school.get(sid))) return send(res, 404, { error: "not_found" });
          const b = await readBody(req);
          const st = await minutes.topUp(sid, b, actor.id);
          await auditCtx(sid, Number(b.minutes) > 0 ? "minutes.added" : "minutes.corrected", "school", sid, null, { minutes: Number(b.minutes), note: String(b.note || "").slice(0, 300), balance: st.balance });
          return send(res, 200, { minutes: st });
        }
        // Delete for good. Only a paused school, and only when the exact name is typed back.
        if (parts.length === 3 && m === "DELETE") {
          const before = await store.school.get(sid);
          if (!before) return send(res, 404, { error: "not_found" });
          if (before.status !== "paused") throw bad(409, "Pause the school before you delete it.");
          const body = await readBody(req);
          if (String(body.confirm_name || "").trim() !== before.name) throw bad(400, "Type the school's name exactly to delete it.");
          const gone = await store.platform.deleteSchool(sid);
          if (!gone) return send(res, 404, { error: "not_found" });
          fs.rmSync(path.join(mediaDir, sid), { recursive: true, force: true });
          await auditCtx(null, "school.deleted", "school", sid, { name: before.name, crm_school_id: before.crm_school_id }, null);
          return send(res, 200, { deleted: { id: sid, name: before.name } });
        }
      }
      if (parts[1] === "view-as") {
        if (m === "POST") {
          const body = await readBody(req);
          if (!isUuid(body.schoolId) || !(await store.school.get(body.schoolId))) throw bad(404, "School not found.");
          await store.sessions.setActing(raw, body.schoolId);
          await auditCtx(body.schoolId, "admin.view_as_started", "school", body.schoolId);
          return send(res, 200, { ok: true });
        }
        if (m === "DELETE") {
          if (ctx.actingSchoolId) await auditCtx(ctx.actingSchoolId, "admin.view_as_ended", "school", ctx.actingSchoolId);
          await store.sessions.setActing(raw, null);
          return send(res, 200, { ok: true });
        }
      }
      if (parts[1] === "audit" && m === "GET") {
        const sp = new URL(req.url, "http://x").searchParams;
        const schoolId = isUuid(sp.get("schoolId")) ? sp.get("schoolId") : null;
        const before = /^\d+$/.test(sp.get("before") || "") ? sp.get("before") : null;
        return send(res, 200, { entries: await store.platform.audit({ schoolId, before, limit: Number(sp.get("limit")) || 50 }) });
      }
      if (parts[1] === "team") {
        if (parts.length === 2 && m === "GET") return send(res, 200, { members: await store.platform.team() });
        if (parts.length === 2 && m === "POST") {
          const body = await readBody(req);
          const email = str(body.email, 254).toLowerCase();
          if (!EMAIL.test(email)) throw bad(400, "Enter a valid email address.");
          let u; try { u = await store.platform.addSuperAdmin({ email, name: str(body.name, 120) }); } catch (e) { throw dupEmail(e) || e; }
          const invite = await inviteLink(req, u, "invite");
          await auditCtx(null, "admin.invited", "user", u.id, null, { email });
          return send(res, 201, { member: u, invite });
        }
        const uid = parts[2];
        if (!isUuid(uid)) return send(res, 404, { error: "not_found" });
        if (parts.length === 3 && m === "PATCH") {
          const body = await readBody(req);
          if (uid === actor.id && body.status === "disabled") throw bad(400, "You can't turn off your own account.");
          if (body.status !== undefined && !["active", "disabled"].includes(body.status)) throw bad(400, "Status must be active or disabled.");
          const u = await store.platform.updateSuperAdmin(uid, { status: body.status, name: body.name === undefined ? undefined : str(body.name, 120) });
          if (!u) return send(res, 404, { error: "not_found" });
          if (body.status === "disabled") await store.sessions.destroyForUser(uid);
          await auditCtx(null, "admin.updated", "user", uid, null, { status: body.status, name: body.name });
          return send(res, 200, { member: u });
        }
        if (parts[3] === "reset-link" && m === "POST") {
          const u = await store.users.byId(uid);
          if (!u || u.school_id) return send(res, 404, { error: "not_found" });
          const invite = await inviteLink(req, u, u.status === "invited" ? "invite" : "reset");
          await auditCtx(null, "admin.reset_link", "user", uid);
          return send(res, 200, { invite });
        }
      }
      return send(res, 404, { error: "not_found" });
    }

    // ---- one school: /platform/api/schools/:id/... (central tenancy check) ----
    if (parts[0] === "schools" && parts[1]) {
      const sid = parts[1];
      if (!isUuid(sid)) return send(res, 404, { error: "not_found" });
      access(ctx, sid, write ? "write" : "read");
      const sub = parts[2] || "";
      // Setup guide (Milestone 2): checklist and help assistant for the school's admins.
      if (sub === "setup-guide") {
        if (parts.length === 3 && m === "GET") return send(res, 200, await setupGuide.progress(sid, ctx));
        if (m === "POST" && (parts[3] === "chat" || parts[3] === "voice") && parts.length === 4) {
          const u = guideUse.get(actor.id);
          const cur = u && u.until > Date.now() ? u : { n: 0, until: Date.now() + 10 * 60000 };
          if (++cur.n > 40) throw bad(429, "That's a lot of questions in a short time. Try again in a few minutes.");
          guideUse.set(actor.id, cur);
          if (parts[3] === "voice") return send(res, 200, await setupGuide.voice(sid, ctx));
          const b = await readBody(req);
          return send(res, 200, await setupGuide.chat(sid, ctx, b.messages));
        }
        return send(res, 404, { error: "not_found" });
      }
      // Website agent (Milestone 2): the school's own chat and voice widget.
      if (sub === "website") {
        const sch = await store.school.get(sid);
        if (write) requireFeature(sch, "website_agent", ctx);
        const base = (process.env.PLATFORM_API_URL || process.env.TELEPHONY_PUBLIC_URL || ((req.headers["x-forwarded-proto"] || "https").split(",")[0] + "://" + req.headers.host)).replace(/\/$/, "");
        const view = async (w) => ({ widget: w, script_url: base + "/w/widget.js",
          agents: (await store.agents.list(sid)).filter((a) => !CHAT_TYPES.includes(a.type)).map((a) => ({ id: a.id, name: a.name, status: a.status })) });
        if (parts.length === 3 && m === "GET") return send(res, 200, await view(await website.get(sid)));
        if (parts.length === 3 && m === "PUT") {
          const b = await readBody(req);
          const w = await website.update(sid, b);
          await auditCtx(sid, "website_agent.updated", "website_widget", sid, null, { enabled: w.enabled, agent_id: w.agent_id, allowed_origins: w.allowed_origins, chat: w.chat_enabled, voice: w.voice_enabled });
          return send(res, 200, await view(w));
        }
        if (parts[3] === "new-key" && parts.length === 4 && m === "POST") {
          const w = await website.rotateKey(sid);
          await auditCtx(sid, "website_agent.key_changed", "website_widget", sid, null, {});
          return send(res, 200, await view(w));
        }
        return send(res, 404, { error: "not_found" });
      }
      // Prepaid minutes: the school reads its balance and history; only the platform admin changes them.
      if (sub === "minutes" && parts.length === 3 && m === "GET") return send(res, 200, { minutes: await minutes.status(sid), ...(await minutes.ledger(sid)) });
      if (sub === "agents" || sub === "knowledge") {
        const r = await agentsApi.school(req, res, sid, parts.slice(2), ctx, actor, (a, t, i, b, af) => auditCtx(sid, a, t, i, b, af));
        if (r !== null) return r;
      }
      if (sub === "integrations") {
        const r = await integrations.school(req, res, sid, parts.slice(3), ctx, actor, (a, t, i, b, af) => auditCtx(sid, a, t, i, b, af));
        if (r !== null) return r;
      }
      if (sub === "notifications") return reports.notifications(req, res, sid, parts.slice(3), ctx, (a, t, i, b, af) => auditCtx(sid, a, t, i, b, af));
      if (sub === "phone-numbers" || sub === "calls" || sub === "campaigns") {
        const r = await telephony.school(req, res, sid, parts.slice(2), ctx, actor, (a, t, i, b, af) => auditCtx(sid, a, t, i, b, af), { send, readBody });
        if (r !== null) return r;
      }

      if (!sub && m === "GET") { const s = await store.school.get(sid); return s ? send(res, 200, { school: s }) : send(res, 404, { error: "not_found" }); }
      if (!sub && m === "PATCH") {
        // School admins may change name, time zone and hours. Status, CRM id and features are platform settings.
        const body = await readBody(req);
        const allowed = { name: body.name, timezone: body.timezone, working_hours: body.working_hours };
        Object.keys(allowed).forEach((k) => allowed[k] === undefined && delete allowed[k]);
        const input = await schoolInput(allowed, { partial: true });
        const before = await store.school.get(sid);
        const s = await store.school.update(sid, input);
        await auditCtx(sid, "school.settings_updated", "school", sid, before && { name: before.name, timezone: before.timezone, working_hours: before.working_hours }, input);
        return send(res, 200, { school: s });
      }
      if (sub === "dashboard" && m === "GET") return send(res, 200, await store.school.stats(sid));
      if (sub === "audit" && m === "GET") {
        const sp = new URL(req.url, "http://x").searchParams;
        const before = /^\d+$/.test(sp.get("before") || "") ? sp.get("before") : null;
        return send(res, 200, { entries: await store.school.audit(sid, { before, limit: Number(sp.get("limit")) || 50 }) });
      }
      if (sub === "members") {
        const uid = parts[3];
        if (!uid && m === "GET") return send(res, 200, { members: await store.school.members(sid) });
        if (!uid && m === "POST") {
          const input = memberInput(await readBody(req), { partial: false });
          let u; try { u = await store.school.addMember(sid, input); } catch (e) { throw dupEmail(e) || e; }
          const invite = await inviteLink(req, u, "invite");
          await auditCtx(sid, "user.invited", "user", u.id, null, { email: u.email, role: u.role });
          return send(res, 201, { member: u, invite });
        }
        if (!isUuid(uid)) return send(res, 404, { error: "not_found" });
        const target = await store.school.member(sid, uid); // scoped: a member of ANOTHER school is "not found"
        if (!target) return send(res, 404, { error: "not_found" });
        const lastAdmin = async () => target.role === "school_admin" && target.status !== "disabled" && (await store.school.adminCount(sid)) <= 1;
        if (!parts[4] && m === "PATCH") {
          const input = memberInput(await readBody(req), { partial: true });
          if ((input.role === "school_staff" || input.status === "disabled") && (await lastAdmin())) throw bad(400, "A school needs at least one active admin. Make someone else an admin first.");
          if (uid === actor.id && input.status === "disabled") throw bad(400, "You can't turn off your own account.");
          const u = await store.school.updateMember(sid, uid, input);
          if (input.status === "disabled" || input.role) await store.sessions.destroyForUser(uid);
          await auditCtx(sid, "user.updated", "user", uid, { role: target.role, status: target.status, name: target.name }, input);
          return send(res, 200, { member: u });
        }
        if (!parts[4] && m === "DELETE") {
          if (uid === actor.id) throw bad(400, "You can't remove your own account.");
          if (await lastAdmin()) throw bad(400, "A school needs at least one active admin. Make someone else an admin first.");
          await store.school.removeMember(sid, uid);
          await auditCtx(sid, "user.removed", "user", uid, { email: target.email, role: target.role }, null);
          return send(res, 200, { ok: true });
        }
        if (parts[4] === "reset-link" && m === "POST") {
          if (target.status === "disabled") throw bad(400, "Turn this account back on first.");
          const invite = await inviteLink(req, target, target.status === "invited" ? "invite" : "reset");
          await auditCtx(sid, "user.reset_link", "user", uid);
          return send(res, 200, { invite });
        }
      }
      return send(res, 404, { error: "not_found" });
    }
    return send(res, 404, { error: "not_found" });
  }

  // ---------- the React app (/app/*), single-page fallback ----------
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon" };
  function serveApp(req, res, url) {
    let rel = decodeURIComponent(url.slice("/app/".length));
    let file = path.join(appDir, rel);
    if (!file.startsWith(appDir + path.sep) && file !== appDir) { res.writeHead(400); return res.end(); }
    let isAsset = /\.[a-z0-9]{2,5}$/i.test(rel);
    if (!isAsset || !fs.existsSync(file)) {
      if (isAsset) { res.writeHead(404); return res.end(); }
      file = path.join(appDir, "index.html");
    }
    let body;
    try { body = fs.readFileSync(file); } catch (_) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("The admin app is not built yet. Run: cd admin-app && npm run build"); }
    const hashed = /\/assets\//.test(file);
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
      "Cache-Control": hashed ? "public, max-age=31536000, immutable" : "no-cache",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://api.openai.com; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    });
    res.end(body);
  }

  // Returns true when the request was handled here.
  function handle(req, res) {
    const url = (req.url || "/").split("?")[0];
    if (url === "/app") { res.writeHead(302, { Location: "/app/" }); res.end(); return true; }
    if (url.startsWith("/kb-files/") && enabled) {
      if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); res.end(); return true; }
      agentsApi.serveMedia(req, res, url).catch(() => { if (!res.headersSent) { res.writeHead(500); res.end(); } });
      return true;
    }
    if (url.startsWith("/app/")) { if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); res.end(); } else serveApp(req, res, url); return true; }
    if (!url.startsWith("/platform/api/")) return false;
    const origin = req.headers.origin;
    if (origin && allowedAppOrigin(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
      if (req.method === "OPTIONS") {
        res.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE", "Access-Control-Allow-Headers": "Content-Type, X-Platform", "Access-Control-Max-Age": "600" });
        res.end(); return true;
      }
    }
    if (!enabled) { send(res, 503, { error: "platform_off", problems: ["The platform database is not set up (DATABASE_URL)."] }); return true; }
    (async () => {
      const { raw, ctx } = await context(req);
      await api(req, res, url, raw, ctx);
    })().catch((e) => {
      if (res.headersSent) return;
      if (e.status) return send(res, e.status, { error: e.message, problems: e.problems || [] });
      log.error("platform_api_error", { code: e.code || e.name, msg: String(e.message).slice(0, 120) });
      send(res, 500, { error: "server_error", problems: ["Something went wrong on the server. Try again."] });
    });
    return true;
  }

  // Carrier webhooks (/twilio/*, /openai/sip) come before the app routes.
  const studentPortal = store && agentsApi && testTokens ? require("./student-portal").createStudentPortal({ store, testTokens, ensureStudent: agentsApi.ensureStudent, env }) : null;

  function handleAll(req, res) {
    if (website && website.handle(req, res)) return true;
    if (studentPortal && studentPortal.handle(req, res)) return true;
    if (telephony && telephony.handle(req, res)) return true;
    if (integrations && integrations.handleV1(req, res)) return true;
    const path = (req.url || "").split("?")[0];
    if (req.method === "GET" && (path === "/platform/api/openapi.json" || path === "/platform/api/postman.json")) {
      const base = (process.env.PLATFORM_API_URL || process.env.TELEPHONY_PUBLIC_URL || ((req.headers["x-forwarded-proto"] || "https").split(",")[0] + "://" + req.headers.host)).replace(/\/$/, "");
      const doc = path.endsWith("openapi.json") ? openapi(base) : postman(base);
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*",
        ...(path.endsWith("postman.json") ? { "Content-Disposition": "attachment; filename=\"platform-api.postman_collection.json\"" } : {}) });
      res.end(JSON.stringify(doc, null, 2));
      return true;
    }
    return handle(req, res);
  }
  return { handle: handleAll, conductor, enabled, store, runtime, webCalls, agentsApi, telephony, webhooks, crm, secrets, integrations, usage, notifier, reports, crmLogs, minutes, website, agentTemplates, setupGuide,
    // The Nicky web chats (Live Now) and their end (kept as "web" calls).
    attachWebSessions: (fn) => { webSessions = fn; },
    webChatEnded: async (sess, reason) => {
      if (!(reports && sess && sess.platformSchoolId)) return null;
      const id = await reports.recordWebChat(sess, reason);
      if (id) { const c = await telephony.tel.calls.get(sess.platformSchoolId, id).catch(() => null); if (c) { await minutes.charge(c); await crmLogs.queue(c); } }
      return id;
    },
    purge: () => store && store.sessions.purge() };
}

module.exports = { createPlatform };
