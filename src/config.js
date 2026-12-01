"use strict";
// Loads environment (.env) and the editable config files.
// settings.json, prompt.txt and tools.json are re-read when they change on disk,
// so the prompt and settings can be edited without restarting the service.
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 1) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!(k in process.env)) process.env[k] = v;
  }
}
loadDotEnv(process.env.ENV_FILE || path.join(ROOT, ".env"));

const resolve = (p, def) => path.resolve(ROOT, p || def);
const num = (v, def) => (v === undefined || v === "" || isNaN(Number(v)) ? def : Number(v));

const readEnv = () => ({
  // Azure: 127.0.0.1 behind Caddy. Render and other hosts give PORT and need 0.0.0.0.
  host: process.env.HOST || (process.env.RENDER ? "0.0.0.0" : "127.0.0.1"),
  port: num(process.env.PORT, 3000),
  wsPath: process.env.WS_PATH || "/ws",
  xaiKey: process.env.XAI_API_KEY || "",
  xaiRealtimeUrl: process.env.XAI_REALTIME_URL || "wss://api.x.ai/v1/realtime?model=grok-voice-latest",
  xaiApiBase: (process.env.XAI_API_BASE || "https://api.x.ai").replace(/\/$/, ""),
  // TESTING ONLY: instead of XAI_API_KEY, get a short-lived xAI pass per chat
  // from another service that holds the key (for example the old demo).
  xaiTokenUrl: process.env.XAI_TOKEN_URL || "",
  xaiTokenCode: process.env.XAI_TOKEN_CODE || "",
  // Second voice provider (optional): OpenAI Realtime.
  openaiKey: process.env.OPENAI_API_KEY || "",
  openaiRealtimeUrl: (process.env.OPENAI_REALTIME_URL || "wss://api.openai.com/v1/realtime").replace(/\/$/, ""),
  // Preview hosts with no files: the CRM public key as text (\n allowed).
  jwtPublicKeyPem: (process.env.JWT_PUBLIC_KEY || "").replace(/\\n/g, "\n").trim(),
  // PREVIEW_MODE=1: start without voice keys or the CRM key (preview links only, never production).
  previewMode: process.env.PREVIEW_MODE === "1",
  // Admin app on another address (e.g. https://x.vercel.app). Comma list.
  corsOrigins: (process.env.CORS_ORIGIN || "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean),
  // "none" only when the admin app calls this API directly from another site (needs HTTPS).
  cookieSameSite: /^(none|strict)$/i.test(process.env.COOKIE_SAMESITE || "") ? process.env.COOKIE_SAMESITE.charAt(0).toUpperCase() + process.env.COOKIE_SAMESITE.slice(1).toLowerCase() : "Lax",
  jwtPublicKeyFile: resolve(process.env.JWT_PUBLIC_KEY_FILE, "config/jwt-public.pem"),
  jwtIssuer: process.env.JWT_ISSUER || "",
  jwtAudience: process.env.JWT_AUDIENCE || "chat-agent",
  jwtClockSkew: num(process.env.JWT_CLOCK_SKEW_SEC, 30),
  jwtMaxLifetime: num(process.env.JWT_MAX_LIFETIME_SEC, 3600),
  settingsFile: resolve(process.env.SETTINGS_FILE, "config/settings.json"),
  promptFile: resolve(process.env.PROMPT_FILE, "config/prompt.txt"),
  toolsFile: resolve(process.env.TOOLS_FILE, "config/tools.json"),
  kbDir: resolve(process.env.KB_DIR, "config/kb"),
  publicDir: resolve(process.env.PUBLIC_DIR, "public"),
  trustProxy: process.env.TRUST_PROXY === "1",   // behind nginx: use X-Forwarded-For for the visitor IP
  databaseUrl: process.env.DATABASE_URL || "",
  publicUrl: process.env.PLATFORM_PUBLIC_URL || "",   // e.g. https://agents.example.com (invite links)
  dbPoolMax: num(process.env.DB_POOL_MAX, 10),
  // Chat summaries + mood after every chat. Default: OpenAI gpt-4o-mini when
  // OPENAI_API_KEY is set, otherwise xAI grok-3-mini. SUMMARY_MODEL=off turns it off.
  summaryModel: process.env.SUMMARY_MODEL || "",
  summaryProvider: process.env.SUMMARY_PROVIDER || "",
});
const env = readEnv();
// After secrets are loaded from Azure Key Vault into process.env.
function refreshEnv() { Object.assign(env, readEnv()); return env; }

// ---- file cache (re-read on change) ----
const cache = new Map();
function readCached(file, parse) {
  let st;
  try { st = fs.statSync(file); } catch (e) { throw new Error("Config file not found: " + file); }
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.value;
  const value = parse(fs.readFileSync(file, "utf8"), file);
  cache.set(file, { mtimeMs: st.mtimeMs, size: st.size, value });
  return value;
}
const parseJson = (txt, file) => { try { return JSON.parse(txt); } catch (e) { throw new Error("Invalid JSON in " + file + ": " + e.message); } };

// Keys a school may override. Anything else in a school block is ignored.
const SCHOOL_KEYS = ["agentName", "voice", "language", "greeting", "silenceSeconds", "maxMinutes", "addressUserByFirstName", "placeholders", "saveHistory", "historyTurns"];

const DEFAULTS = {
  agentName: "Nicky",
  voice: "eve",
  fallbackVoice: "eve",
  language: "auto",
  greeting: "",
  silenceSeconds: 15,
  maxMinutes: 20,
  warnBeforeEndSeconds: 60,
  addressUserByFirstName: false,
  ratePerMin: 0.08,
  maxPageContextChars: 6000,
  maxSessionsPerUser: 2,
  maxSessionsTotal: 100,
  authTimeoutSeconds: 10,
  tokenRefreshGraceSeconds: 20,
  allowedOrigins: [],
  placeholders: {},
  saveHistory: true,
  historyTurns: 10,
  historySummaries: 3,
  historyMaxChars: 4000,
  retentionDays: 0,
  alertWebhook: "",
  pointAtScreen: true,
  pageControl: true,
  memoryDays: 30,
  ui: {},
  schools: {},
  // Voice provider: "grok" (OpenAI takes over when Grok is full or fails),
  // "openai" (Grok takes over), or "both" (new chats are shared between them).
  voiceProvider: "grok",
  openaiModel: "gpt-realtime-mini",
  openaiVoice: "marin",
  openaiFallbackVoice: "alloy",
  openaiRatePerMin: 0.03,
  grokMaxSessions: 10,        // xAI's limit for this account (10 on a new account); 0 = no limit
  openaiMaxSessions: 0,       // 0 = no limit
};

const UI_DEFAULTS = {
  title: "Nicky",
  subtitle: "Help assistant",
  accent: "#2563eb",
  position: "right",
  theme: "light",
  welcome: "Hi, I'm Nicky. Ask me anything, by voice or by typing.",
  suggestions: [],
};

function clamp(v, lo, hi, def) { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; }

function normalise(s) {
  const o = { ...DEFAULTS, ...s };
  o.silenceSeconds = clamp(o.silenceSeconds, 0, 600, 15);            // 0 = off
  o.maxMinutes = clamp(o.maxMinutes, 1, 120, 20);
  o.warnBeforeEndSeconds = clamp(o.warnBeforeEndSeconds, 0, 600, 60);
  o.maxPageContextChars = clamp(o.maxPageContextChars, 0, 20000, 6000);
  o.maxSessionsPerUser = clamp(o.maxSessionsPerUser, 1, 20, 2);
  o.maxSessionsTotal = clamp(o.maxSessionsTotal, 1, 10000, 100);
  o.authTimeoutSeconds = clamp(o.authTimeoutSeconds, 2, 60, 10);
  o.tokenRefreshGraceSeconds = clamp(o.tokenRefreshGraceSeconds, 0, 300, 20);
  o.saveHistory = o.saveHistory !== false;
  o.historyTurns = clamp(o.historyTurns, 0, 100, 10);
  o.historySummaries = clamp(o.historySummaries, 0, 20, 3);
  o.historyMaxChars = clamp(o.historyMaxChars, 0, 20000, 4000);
  // 0 = keep chats forever (default). Otherwise delete chats older than N days.
  o.retentionDays = clamp(o.retentionDays, 0, 3650, 0);
  // How far back Nicky reads earlier chats at the start of a new one.
  o.memoryDays = clamp(o.memoryDays, 1, 3650, 30);
  o.voice = String(o.voice || "eve").trim().toLowerCase();
  o.voiceProvider = ["grok", "openai", "both"].includes(o.voiceProvider) ? o.voiceProvider : "grok";
  o.openaiModel = /^[a-z0-9._-]{1,80}$/i.test(String(o.openaiModel || "")) ? String(o.openaiModel) : "gpt-realtime-mini";
  o.openaiVoice = String(o.openaiVoice || "marin").trim().toLowerCase();
  o.openaiFallbackVoice = String(o.openaiFallbackVoice || "alloy").trim().toLowerCase();
  o.openaiRatePerMin = clamp(o.openaiRatePerMin, 0, 100, 0.03);
  o.grokMaxSessions = clamp(o.grokMaxSessions, 0, 100000, 10);
  o.openaiMaxSessions = clamp(o.openaiMaxSessions, 0, 100000, 0);
  o.fallbackVoice = String(o.fallbackVoice || "eve").trim().toLowerCase();
  if (!Array.isArray(o.allowedOrigins)) o.allowedOrigins = [];
  const ui = { ...UI_DEFAULTS, ...(o.ui && typeof o.ui === "object" ? o.ui : {}) };
  ui.accent = /^#[0-9a-fA-F]{3,8}$/.test(ui.accent) ? ui.accent : UI_DEFAULTS.accent;
  ui.position = ui.position === "left" ? "left" : "right";
  ui.theme = ["light", "dark", "auto"].includes(ui.theme) ? ui.theme : "light";
  ui.title = String(ui.title || o.agentName).slice(0, 40);
  ui.subtitle = String(ui.subtitle || "").slice(0, 60);
  ui.welcome = String(ui.welcome || "").slice(0, 400);
  ui.suggestions = (Array.isArray(ui.suggestions) ? ui.suggestions : []).map((x) => String(x).slice(0, 80)).filter(Boolean).slice(0, 4);
  o.ui = ui;
  if (!o.placeholders || typeof o.placeholders !== "object") o.placeholders = {};
  return o;
}

function globalSettings() { return normalise(readCached(env.settingsFile, parseJson)); }

// Global defaults merged with the optional per-school block.
function settingsFor(schoolId) {
  const g = globalSettings();
  const over = (g.schools && g.schools[schoolId]) || null;
  if (!over) return g;
  const merged = { ...g };
  for (const k of SCHOOL_KEYS) {
    if (!(k in over)) continue;
    merged[k] = k === "placeholders" ? { ...g.placeholders, ...over.placeholders } : over[k];
  }
  return normalise(merged);
}

function prompt() { return readCached(env.promptFile, (t) => t); }

function tools() {
  const list = readCached(env.toolsFile, parseJson);
  if (!Array.isArray(list)) throw new Error("tools.json must be an array");
  return list;
}

module.exports = { env, refreshEnv, settingsFor, globalSettings, prompt, tools, ROOT };
