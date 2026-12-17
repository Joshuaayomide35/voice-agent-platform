"use strict";
// Entry point. Runs an HTTP server (health check) with a WebSocket endpoint
// for the chat widget. Meant to listen on 127.0.0.1 behind nginx/Caddy (HTTPS).
const fs = require("fs");
const http = require("http");
const { WebSocketServer, WebSocket } = require("ws");
const config = require("./config");
const log = require("./log");
const voices = require("./voices");
const { createVerifier, createTestTokens, peekIssuer, TEST_ISSUER } = require("./jwt");
const { Session, createRegistry } = require("./session");
const { createProviders } = require("./providers");
const { createHistory } = require("./history");
const { createSummarizer } = require("./summarize");
const { createKB } = require("./kb");
const { createStatic } = require("./static");
const { createAdmin } = require("./admin");
const { createPlatform } = require("./platform");

const PURGE_EVERY_MS = 60 * 60 * 1000;

function createService(overrides = {}) {
  const env = { ...config.env, ...(overrides.env || {}) };

  const publicKeyPem = overrides.publicKeyPem || env.jwtPublicKeyPem || (fs.existsSync(env.jwtPublicKeyFile) || !env.previewMode
    ? fs.readFileSync(env.jwtPublicKeyFile, "utf8")
    // Preview without the CRM key: a throwaway key nobody can sign with, so CRM sign-in is simply off.
    : require("crypto").generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" }));
  // Extra CRMs (e.g. the real staging CRM next to the test CRM): config/jwt-keys/<issuer>.pem
  const keysDir = env.jwtKeysDir || require("path").join(require("path").dirname(env.jwtPublicKeyFile), "jwt-keys");
  const extraKeys = overrides.extraKeys || (fs.existsSync(keysDir) ? fs.readdirSync(keysDir)
    .filter((f) => /^[A-Za-z0-9._-]{1,120}\.pem$/.test(f))
    .map((f) => ({ issuer: f.slice(0, -4), pem: fs.readFileSync(require("path").join(keysDir, f), "utf8") })) : []);
  if (extraKeys.length) log.info("extra_crm_keys", { issuers: extraKeys.map((k) => k.issuer) });
  const verifyCrm = createVerifier({
    extraKeys,
    publicKeyPem,
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    clockSkewSec: env.jwtClockSkew,
    maxLifetimeSec: env.jwtMaxLifetime,
  });
  const testTokens = createTestTokens(env.jwtAudience);
  // CRM tokens, or test tokens issued by the settings page to a signed-in admin.
  const verify = (token, now) => (peekIssuer(token) === TEST_ISSUER ? testTokens.verify(token) : verifyCrm(token, now));

  const voiceDeps = {
    list: () => voices.list({ apiBase: env.xaiApiBase, apiKey: env.xaiKey, fetchImpl: overrides.fetchImpl }),
    resolve: voices.resolve,
  };

  // Normal: the xAI key from .env. Testing: a short-lived pass from XAI_TOKEN_URL.
  async function borrowedPass() {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await (overrides.fetchImpl || fetch)(env.xaiTokenUrl, { method: "POST", headers: { "x-access-code": env.xaiTokenCode }, signal: ctrl.signal });
      const d = await r.json().catch(() => ({}));
      const tok = d.value || (d.client_secret && (d.client_secret.value || d.client_secret)) || d.token;
      if (!r.ok || typeof tok !== "string") throw new Error("token service answered " + r.status);
      return tok;
    } finally { clearTimeout(t); }
  }
  const providers = createProviders({
    hasGrok: () => !!(overrides.openUpstream || env.xaiKey || env.xaiTokenUrl),
    hasOpenai: () => !!env.openaiKey,
  });
  const openUpstream = overrides.openUpstream || (async (provider, settings) => {
    if (provider === "openai") {
      const model = encodeURIComponent((settings && settings.openaiModel) || "gpt-realtime-mini");
      return new WebSocket(env.openaiRealtimeUrl + "?model=" + model, { headers: { Authorization: "Bearer " + env.openaiKey }, maxPayload: 16 * 1024 * 1024 });
    }
    if (!env.xaiKey && env.xaiTokenUrl) {
      return new WebSocket(env.xaiRealtimeUrl, ["xai-client-secret." + (await borrowedPass())], { maxPayload: 16 * 1024 * 1024 });
    }
    return new WebSocket(env.xaiRealtimeUrl, { headers: { Authorization: "Bearer " + env.xaiKey }, maxPayload: 16 * 1024 * 1024 });
  });

  const history = overrides.history !== undefined ? overrides.history : createHistory({ connectionString: env.databaseUrl, poolMax: env.dbPoolMax });
  const summarize = overrides.summarize !== undefined ? overrides.summarize
    : createSummarizer({ apiBase: env.xaiApiBase, apiKey: env.xaiKey, model: env.summaryModel, provider: env.summaryProvider, openaiKey: env.openaiKey, fetchImpl: overrides.fetchImpl });

  const kb = overrides.kb !== undefined ? overrides.kb : createKB({ dir: env.kbDir });
  const serveStatic = createStatic({ publicDir: env.publicDir, settings: () => config.globalSettings(), kbDir: env.kbDir });
  const admin = createAdmin({
    env, config, history, kb, testTokens, publicDir: env.publicDir, providers, openUpstream,
    voices: { list: (force) => voices.list({ apiBase: env.xaiApiBase, apiKey: env.xaiKey, fetchImpl: overrides.fetchImpl, force }) },
  });

  // Multi-school platform: /platform/api/* and the React admin at /app/.
  const platform = createPlatform({
    env, publicDir: env.publicDir, store: overrides.platformStore, testTokens, config, openUpstream,
    telephonyDeps: { providers, voices: voiceDeps, kb, fetchImpl: overrides.fetchImpl, carriers: overrides.carriers, summarizeCall: overrides.summarizeCall, now: overrides.now },
    voices: { list: (force) => voices.list({ apiBase: env.xaiApiBase, apiKey: env.xaiKey, fetchImpl: overrides.fetchImpl, force }) },
    // CRM single sign-on uses the same signed RS256 token as Nicky (never the test tokens).
    verifySso: (token) => { if (peekIssuer(token) === TEST_ISSUER) throw Object.assign(new Error("test_token"), { code: "invalid_token" }); return verifyCrm(token); },
  });

  const registry = createRegistry();
  const sessions = new Set();
  if (platform.attachWebSessions) platform.attachWebSessions(() => sessions);

  const json = (res, status, body, headers = {}) => {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers });
    res.end(JSON.stringify(body));
  };

  // The chat window itself runs on this service's own address, so requests
  // from the same host are always allowed. Other sites must be in allowedOrigins.
  function sameHost(req, origin) {
    try { return new URL(origin).host === req.headers.host; } catch (_) { return false; }
  }
  function originAllowed(req, origin) {
    const allowed = config.globalSettings().allowedOrigins;
    return !allowed.length || allowed.includes(origin) || sameHost(req, origin);
  }

  // CORS for the small HTTP API: only the allowed websites.
  function cors(req) {
    const origin = req.headers.origin;
    if (!origin) return { ok: true, headers: {} };
    if (!originAllowed(req, origin)) return { ok: false, headers: {} };
    if (sameHost(req, origin)) return { ok: true, headers: {} };
    return { ok: true, headers: { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS" } };
  }

  function bearer(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || "");
    if (!m) return { error: "missing_token" };
    try { return { id: verify(m[1].trim()) }; } catch (e) { return { error: e.code || "invalid_token" }; }
  }

  // GET /history/list: the caller's own recent chats (used by the widget).
  async function listHistoryHttp(req, res, c) {
    const b = bearer(req);
    if (b.error) return json(res, 401, { error: b.error }, c.headers);
    const s = config.settingsFor(b.id.schoolId);
    if (!history || !s.saveHistory) return json(res, 200, { enabled: false, conversations: [] }, c.headers);
    try {
      const conversations = await history.list({ schoolId: b.id.schoolId, userId: b.id.sub, retentionDays: s.retentionDays });
      return json(res, 200, { enabled: true, retentionDays: s.retentionDays, conversations }, c.headers);
    } catch (e) {
      log.warn("history_list_failed", { code: e.code || e.name });
      return json(res, 503, { error: "history_unavailable" }, c.headers);
    }
  }

  // POST /history/delete with "Authorization: Bearer <login token>" removes the
  // caller's own history (same as the history.delete event in the widget).
  async function deleteHistoryHttp(req, res, c) {
    const b = bearer(req);
    if (b.error) return json(res, 401, { error: b.error }, c.headers);
    const id = b.id;
    if (!history) return json(res, 200, { deleted: 0, enabled: false }, c.headers);
    try {
      const n = await history.deleteAll({ schoolId: id.schoolId, userId: id.sub });
      log.info("history_deleted_http", { conversations: n });
      return json(res, 200, { deleted: n }, c.headers);
    } catch (e) {
      log.warn("history_delete_failed", { code: e.code || e.name });
      return json(res, 503, { error: "history_unavailable" }, c.headers);
    }
  }

  const server = http.createServer((req, res) => {
    const url = (req.url || "/").split("?")[0];
    if (admin.handle(req, res)) return;
    if (platform.handle(req, res)) return;
    if (serveStatic(req, res)) return;
    if (req.method === "GET" && url === "/health") {
      return json(res, 200, { ok: true, sessions: registry.total, history: history ? "on" : "off", voice: providers.stats() });
    }
    if (url === "/history/delete") {
      const c = cors(req);
      if (!c.ok) return json(res, 403, { error: "origin_not_allowed" });
      if (req.method === "OPTIONS") { res.writeHead(204, c.headers); return res.end(); }
      if (req.method === "POST") return deleteHistoryHttp(req, res, c).catch(() => json(res, 500, { error: "server_error" }));
      return json(res, 405, { error: "method_not_allowed" }, c.headers);
    }
    if (url === "/history/list") {
      const c = cors(req);
      if (!c.ok) return json(res, 403, { error: "origin_not_allowed" });
      if (req.method === "OPTIONS") { res.writeHead(204, { ...c.headers, "Access-Control-Allow-Methods": "GET, OPTIONS" }); return res.end(); }
      if (req.method === "GET") return listHistoryHttp(req, res, c).catch(() => json(res, 500, { error: "server_error" }));
      return json(res, 405, { error: "method_not_allowed" }, c.headers);
    }
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 512 * 1024 });

  server.on("upgrade", (req, socket, head) => {
    const url = (req.url || "/").split("?")[0];
    // Phone audio from the carrier (Twilio Media Streams). Checked by signed call id, not by Origin.
    if (url === "/twilio/stream" && platform.telephony) return platform.telephony.handleUpgrade(req, socket, head);
    if (url !== env.wsPath) { socket.write("HTTP/1.1 404 Not Found\r\n\r\n"); return socket.destroy(); }
    const origin = req.headers.origin || "";
    if (!originAllowed(req, origin)) {
      log.warn("origin_rejected");
      socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
      return socket.destroy();
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
  });

  wss.on("connection", (ws, req) => {
    ws.isAlive = true;
    ws.on("pong", () => { ws.isAlive = true; });
    const s = new Session(ws, { origin: req.headers.origin || "" }, {
      verify, config, voices: voiceDeps, registry, openUpstream, providers, history, summarize, kb, fetchImpl: overrides.fetchImpl,
      agents: platform.runtime,
      onEnd: (sess, reason) => { sessions.delete(sess); platform.webChatEnded && platform.webChatEnded(sess, reason); },
    });
    sessions.add(s);
  });

  // Drop dead browser connections (laptop closed, network lost).
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      try { ws.ping(); } catch (_) {}
    }
  }, 25000);

  // Retention: delete history older than retentionDays, now and every hour.
  async function purge() {
    if (platform.enabled) platform.purge().catch((e) => log.warn("platform_purge_failed", { code: e.code || e.name }));
    if (!history) return null;
    try {
      const r = await history.purge(config.globalSettings().retentionDays);
      await history.purgeUsage(400);
      if (r.conversations || r.messages) log.info("history_purged", r);
      return r;
    } catch (e) { log.warn("history_purge_failed", { code: e.code || e.name }); return null; }
  }
  const purgeTimer = history && overrides.purgeOnStart !== false ? setInterval(purge, PURGE_EVERY_MS) : null;
  if (purgeTimer) { purgeTimer.unref(); purge(); }

  async function close() {
    clearInterval(heartbeat);
    if (platform.telephony) platform.telephony.stopWorker();
    if (platform.webhooks) platform.webhooks.stop();
    if (platform.usage) platform.usage.stopWorker();
    if (platform.webCalls && platform.webCalls.stop) platform.webCalls.stop();
    if (purgeTimer) clearInterval(purgeTimer);
    const ending = [...sessions];
    for (const s of ending) s.end("server_shutdown");
    await Promise.all(ending.map((s) => s.writes));
    await new Promise((r) => { wss.close(); server.close(() => r()); });
    if (history && overrides.history === undefined) await history.close();
    if (platform.store && overrides.platformStore === undefined) await platform.store.close();
  }

  return { server, wss, close, registry, env, history, purge, admin, testTokens, platform };
}

function main() {
  const env = config.env;
  const problems = [];
  const soft = [];   // preview mode: warn instead of stopping
  if (!env.xaiKey && !env.xaiTokenUrl && !env.openaiKey) (env.previewMode ? soft : problems).push("XAI_API_KEY (or OPENAI_API_KEY) is not set");
  if (env.openaiKey) log.info("openai_voice_available", { note: "OpenAI Realtime can take chats (see voiceProvider in settings)" });
  if (!env.xaiKey && env.xaiTokenUrl) log.warn("xai_borrowed_pass_mode", { note: "testing only: using short-lived passes from XAI_TOKEN_URL" });
  if (!env.jwtPublicKeyPem && !fs.existsSync(env.jwtPublicKeyFile)) (env.previewMode ? soft : problems).push("JWT public key file not found: " + env.jwtPublicKeyFile);
  for (const p of soft) log.warn("preview_mode_missing", { problem: p, note: "PREVIEW_MODE=1: starting anyway" });
  if (!env.jwtIssuer) log.warn("jwt_issuer_not_set", { note: "set JWT_ISSUER to enforce the token issuer" });
  try { config.globalSettings(); config.prompt(); config.tools(); } catch (e) { problems.push(e.message); }
  if (problems.length) { for (const p of problems) log.error("startup_check_failed", { problem: p }); process.exit(1); }
  if (!config.globalSettings().allowedOrigins.length) log.warn("allowed_origins_empty", { note: "any website can connect; set allowedOrigins in settings.json for production" });

  const svc = createService();
  if (!svc.admin.enabled) log.warn("settings_page_off", { note: "set ADMIN_USER and ADMIN_PASSWORD_HASH (npm run admin-password) to turn on /admin" });
  if (svc.history) {
    svc.history.check()
      .then(() => log.info("history_ready"))
      .catch((e) => log.error("history_db_not_ready", { code: e.code || e.name, note: "chats will work without history until the database is reachable; run deploy/db-setup.sql" }));
  } else {
    log.warn("history_off", { note: "DATABASE_URL is not set, chat history is not saved" });
  }
  const listen = () => svc.server.listen(env.port, env.host, () => log.info("listening", { host: env.host, port: env.port, path: env.wsPath }));
  // DB_AUTO_SETUP=1: create or update the tables (db/*.sql, safe to run again) before taking traffic.
  if (process.env.DB_AUTO_SETUP === "1" && env.databaseUrl) {
    require("../scripts/db-setup").setupDatabase(env.databaseUrl, (m) => log.info("db_setup", { step: m }))
      .catch((e) => log.error("db_setup_failed", { msg: String(e.message).slice(0, 200) }))
      .finally(listen);
  } else listen();
  // Outbound campaigns: background worker on the database job queue (CAMPAIGN_WORKER=0 turns it off).
  if (svc.platform.telephony && process.env.CAMPAIGN_WORKER !== "0") svc.platform.telephony.startWorker(Number(process.env.CAMPAIGN_WORKER_MS) || 15000);
  // Signed webhook deliveries with retries (same switch as the campaign worker).
  if (svc.platform.webhooks && process.env.CAMPAIGN_WORKER !== "0") svc.platform.webhooks.start(Number(process.env.WEBHOOK_WORKER_MS) || 5000);
  // Call logs to the DSS CRM (Milestone 2), same switch.
  if (svc.platform.crmLogs && process.env.CAMPAIGN_WORKER !== "0") svc.platform.crmLogs.start(Number(process.env.WEBHOOK_WORKER_MS) || 5000);
  // Phase 5: hourly usage roll-up catch-up (call end rolls up right away).
  if (svc.platform.usage && process.env.CAMPAIGN_WORKER !== "0") svc.platform.usage.startWorker(Number(process.env.USAGE_ROLLUP_MS) || 3600000);
  voices.list({ apiBase: env.xaiApiBase, apiKey: env.xaiKey }).then((c) => {
    const s = config.globalSettings();
    if (c.ids) log.info("voices_loaded", { count: c.ids.length, configured: s.voice, available: c.ids.includes(s.voice) });
  });
  // Safety net: log unexpected background errors instead of stopping the service.
  process.on("unhandledRejection", (e) => log.error("unhandled_rejection", { msg: String(e && e.message).slice(0, 160) }));
  // A real crash: log it and exit; systemd restarts the service in 3 seconds.
  process.on("uncaughtException", (e) => { log.error("uncaught_exception", { msg: String(e && e.message).slice(0, 160) }); process.exit(1); });
  const stop = () => { log.info("shutting_down"); svc.close().then(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

// Production: API keys and passwords come from Azure Key Vault (see src/vault.js).
// Off unless AZURE_KEY_VAULT_URL is set; then plain environment variables are used.
function start() {
  return require("./vault").load()
    .then((r) => { if (r.loaded.length) config.refreshEnv(); main(); })
    .catch((e) => { log.error("key_vault_failed", { msg: String(e && e.message).slice(0, 200) }); process.exit(1); });
}

if (require.main === module) start();

module.exports = { createService, start };
