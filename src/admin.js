"use strict";
// Settings page (/admin) for the DSS team: edit Nicky's settings, prompt and
// knowledge base, see usage and cost, and try Nicky. Changes apply to the next
// chat, with no restart. Every save keeps a backup in config/backups/.
//
// Turned on by ADMIN_USER + ADMIN_PASSWORD_HASH in .env (npm run admin-password).
// Protection: password (scrypt hash), HttpOnly SameSite=Strict cookie, custom
// header on every change (blocks cross-site requests), login rate limit,
// optional IP allow-list (ADMIN_ALLOWED_IPS), strict CSP, no framing.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const log = require("./log");

const SESSION_HOURS = 8;
const MAX_BODY = 1024 * 1024;
const BACKUPS_KEEP = 30;
// Guide file names; one folder level allowed ("Students/14-new-student-enrollment.md").
const KB_NAME = /^(?:[A-Za-z0-9][A-Za-z0-9 _-]{0,40}\/)?[A-Za-z0-9][A-Za-z0-9_.-]{0,80}\.(json|md)$/;
const kbNameOk = (n) => KB_NAME.test(n) && !n.includes("..") && !/^(img|_)/i.test(n.split("/")[0] === n ? "" : n.split("/")[0]);
function listKbFiles(dir) {
  const out = [];
  let top = [];
  try { top = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of top) {
    if (e.name.startsWith("_") || e.name.startsWith(".")) continue;
    if (e.isDirectory() && e.name !== "img") {
      try { for (const f of fs.readdirSync(path.join(dir, e.name))) if (kbNameOk(e.name + "/" + f)) out.push(e.name + "/" + f); } catch (_) {}
    } else if (e.isFile() && kbNameOk(e.name)) out.push(e.name);
  }
  return out.sort();
}
const ORIGIN = /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?$/;

// ---------- passwords ----------
function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
  return "scrypt$16384$8$1$" + salt.toString("base64") + "$" + hash.toString("base64");
}
function verifyPassword(password, stored) {
  const p = String(stored || "").split("$");
  if (p.length !== 6 || p[0] !== "scrypt") return false;
  const [N, r, pp] = [Number(p[1]), Number(p[2]), Number(p[3])];
  const salt = Buffer.from(p[4], "base64"), want = Buffer.from(p[5], "base64");
  const got = crypto.scryptSync(String(password), salt, want.length, { N, r, p: pp, maxmem: 64 * 1024 * 1024 });
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

// ---------- files ----------
function writeAtomic(file, data) {
  const tmp = file + ".tmp-" + process.pid + "-" + Date.now();
  fs.writeFileSync(tmp, data, { mode: 0o640 });
  fs.renameSync(tmp, file);
}
function backup(file, backupsDir, kind) {
  if (!fs.existsSync(file)) return;
  fs.mkdirSync(backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.copyFileSync(file, path.join(backupsDir, kind + "--" + stamp + path.extname(file)));
  const old = fs.readdirSync(backupsDir).filter((f) => f.startsWith(kind + "--")).sort();
  for (const f of old.slice(0, Math.max(0, old.length - BACKUPS_KEEP))) fs.unlinkSync(path.join(backupsDir, f));
}

// ---------- validation ----------
function problemsInSettings(s) {
  const p = [];
  const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
  if (!isObj(s)) return ["Settings must be an object."];
  const num = (k, lo, hi) => { if (k in s && !(Number.isFinite(Number(s[k])) && Number(s[k]) >= lo && Number(s[k]) <= hi)) p.push(k + " must be a number from " + lo + " to " + hi + "."); };
  num("silenceSeconds", 0, 600); num("maxMinutes", 1, 120); num("warnBeforeEndSeconds", 0, 600);
  num("historyTurns", 0, 100); num("historySummaries", 0, 20); num("retentionDays", 0, 3650); num("memoryDays", 1, 3650); num("ratePerMin", 0, 100);
  num("maxSessionsPerUser", 1, 20); num("maxSessionsTotal", 1, 10000);
  num("openaiRatePerMin", 0, 100); num("grokMaxSessions", 0, 100000); num("openaiMaxSessions", 0, 100000);
  if ("voiceProvider" in s && !["grok", "openai", "both"].includes(s.voiceProvider)) p.push("Voice provider must be grok, openai or both.");
  for (const k of ["openaiVoice", "openaiFallbackVoice"]) if (k in s && !/^[a-z0-9_-]{1,60}$/i.test(String(s[k]))) p.push(k + " can only contain letters, numbers, - and _.");
  if ("openaiModel" in s && !/^[a-z0-9._-]{1,80}$/i.test(String(s.openaiModel))) p.push("OpenAI model name looks wrong.");
  for (const k of ["agentName", "voice", "fallbackVoice", "language", "greeting"]) if (k in s && typeof s[k] !== "string") p.push(k + " must be text.");
  if (typeof s.agentName === "string" && !s.agentName.trim()) p.push("The assistant needs a name.");
  if (typeof s.voice === "string" && !/^[a-z0-9_-]{1,60}$/i.test(s.voice)) p.push("Voice id can only contain letters, numbers, - and _.");
  if ("alertWebhook" in s && s.alertWebhook !== "" && !/^https:\/\/[^\s]{4,500}$/.test(String(s.alertWebhook))) p.push("The alert address must start with https://");
  if ("allowedOrigins" in s) {
    if (!Array.isArray(s.allowedOrigins)) p.push("allowedOrigins must be a list.");
    else s.allowedOrigins.forEach((o) => { if (!ORIGIN.test(String(o))) p.push("Not a website address (like https://app.example.com): " + String(o).slice(0, 80)); });
  }
  if ("ui" in s) {
    if (!isObj(s.ui)) p.push("ui must be an object.");
    else {
      if (s.ui.accent && !/^#[0-9a-fA-F]{3,8}$/.test(s.ui.accent)) p.push("Accent colour must look like #2563eb.");
      if (s.ui.theme && !["light", "dark", "auto"].includes(s.ui.theme)) p.push("Theme must be light, dark or auto.");
      if (s.ui.opacity != null && s.ui.opacity !== "" && !(Number(s.ui.opacity) >= 0.5 && Number(s.ui.opacity) <= 1)) p.push("See-through must be between 50% and 100%.");
      if (s.ui.suggestions && (!Array.isArray(s.ui.suggestions) || s.ui.suggestions.length > 4)) p.push("Up to 4 suggestions.");
    }
  }
  if ("placeholders" in s && !isObj(s.placeholders)) p.push("placeholders must be an object.");
  if ("schools" in s) {
    if (!isObj(s.schools)) p.push("schools must be an object keyed by school id.");
    else for (const [id, v] of Object.entries(s.schools)) if (!isObj(v)) p.push("School " + id.slice(0, 40) + " must have an object of settings.");
  }
  return p;
}

function cleanKbDoc(d) {
  const p = [];
  if (!d || typeof d !== "object") return { problems: ["Guide must be an object."] };
  const title = String(d.title || "").trim();
  if (!title) p.push("The guide needs a title.");
  const content = String(d.content || "").trim();
  if (!content) p.push("The guide needs some text.");
  const pages = (Array.isArray(d.pages) ? d.pages : String(d.pages || "").split(",")).map((x) => String(x).trim()).filter(Boolean);
  const faqs = (Array.isArray(d.faqs) ? d.faqs : []).map((f) => ({ q: String((f && f.q) || "").trim(), a: String((f && f.a) || "").trim() })).filter((f) => f.q || f.a);
  if (faqs.some((f) => !f.q || !f.a)) p.push("Every FAQ needs a question and an answer.");
  const media = (Array.isArray(d.media) ? d.media : []).map((m) => ({ type: String((m && m.type) || "article"), title: String((m && m.title) || "").trim(), url: String((m && m.url) || "").trim() })).filter((m) => m.url || m.title);
  media.forEach((m) => {
    if (!["video", "image", "article"].includes(m.type)) p.push("Media type must be video, image or article.");
    if (!/^https:\/\//i.test(m.url) && !require("./kb-media").URL_RE.test(m.url)) p.push("Media links must start with https:// (" + (m.title || m.url).slice(0, 60) + ").");
  });
  return { problems: p, doc: { id: String(d.id || "").trim() || undefined, title, pages, content, faqs, media } };
}

// ---------- the module ----------
function createAdmin({ env, config, history, voices, kb, testTokens, publicDir, providers, openUpstream }) {
  const user = process.env.ADMIN_USER || "";
  const passHash = process.env.ADMIN_PASSWORD_HASH || "";
  const enabled = !!(user && passHash) || !!env.adminForTests;
  const secureCookie = process.env.ADMIN_COOKIE_SECURE !== "0";
  const allowIps = (process.env.ADMIN_ALLOWED_IPS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const backupsDir = path.join(path.dirname(env.settingsFile), "backups");
  const sessions = new Map();               // sid -> { user, exp }
  const failures = new Map();               // ip -> { n, until }
  const checkLogin = env.adminForTests ? (u, pw) => u === env.adminForTests.user && pw === env.adminForTests.password : (u, pw) => {
    const userOk = crypto.timingSafeEqual(crypto.createHash("sha256").update(String(u)).digest(), crypto.createHash("sha256").update(user).digest());
    return verifyPassword(pw, passHash) && userOk; // always run scrypt, so timing does not reveal the user name
  };

  const ip = (req) => (env.trustProxy && req.headers["x-forwarded-for"] ? String(req.headers["x-forwarded-for"]).split(",")[0].trim() : req.socket.remoteAddress || "").replace(/^::ffff:/, "");

  function send(res, status, body, headers = {}) {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers });
    res.end(JSON.stringify(body));
  }
  function cookieSid(req) {
    const m = /(?:^|;\s*)nicky_admin=([A-Za-z0-9_-]{20,})/.exec(req.headers.cookie || "");
    return m ? m[1] : null;
  }
  function currentUser(req) {
    const sid = cookieSid(req);
    const s = sid && sessions.get(sid);
    if (!s) return null;
    if (s.exp < Date.now()) { sessions.delete(sid); return null; }
    return s.user;
  }
  function cookie(value, maxAge) {
    return "nicky_admin=" + value + "; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=" + maxAge + (secureCookie ? "; Secure" : "");
  }
  function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error("too_large"), { status: 413 })); req.destroy(); } else chunks.push(c); });
      req.on("end", () => {
        if (!chunks.length) return resolve({});
        try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); } catch (_) { reject(Object.assign(new Error("bad_json"), { status: 400 })); }
      });
      req.on("error", reject);
    });
  }
  // Changes must come from our own page: custom header + same host.
  function sameSiteWrite(req) {
    if (req.headers["x-nicky-admin"] !== "1") return false;
    const origin = req.headers.origin;
    if (!origin) return true;
    try { return new URL(origin).host === req.headers.host; } catch (_) { return false; }
  }

  // ---------- static admin page ----------
  const PAGE = { "/admin/": "admin/index.html", "/admin/admin.js": "admin/admin.js", "/admin/admin.css": "admin/admin.css" };
  const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
  function servePage(req, res, rel) {
    let body;
    try { body = fs.readFileSync(path.join(publicDir, rel)); } catch (_) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(rel)],
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    });
    res.end(body);
  }

  // ---------- API ----------
  function rawSettings() { return JSON.parse(fs.readFileSync(env.settingsFile, "utf8")); }

  async function api(req, res, route, who) {
    const m = req.method;

    if (route === "/me" && m === "GET") return send(res, 200, { user: who });

    if (route === "/status" && m === "GET") {
      let dbOk = false;
      if (history) { try { await history.check(); dbOk = true; } catch (_) {} }
      const s = config.globalSettings();
      return send(res, 200, {
        xaiKeySet: !!(env.xaiKey || env.xaiTokenUrl), openaiKeySet: !!env.openaiKey, voiceProvider: s.voiceProvider,
        liveByProvider: providers ? providers.stats() : null, history: history ? (dbOk ? "on" : "database not reachable") : "off",
        kbGuides: kb ? kb.docs().length : 0, voice: s.voice, allowedOrigins: s.allowedOrigins,
        jwtIssuer: env.jwtIssuer || "(not set)", publicKey: fs.existsSync(env.jwtPublicKeyFile),
      });
    }

    if (route === "/settings" && m === "GET") return send(res, 200, { settings: rawSettings() });
    if (route === "/settings" && m === "PUT") {
      const body = await readBody(req);
      const problems = problemsInSettings(body.settings);
      if (problems.length) return send(res, 400, { error: "invalid", problems });
      backup(env.settingsFile, backupsDir, "settings");
      writeAtomic(env.settingsFile, JSON.stringify(body.settings, null, 2) + "\n");
      log.info("admin_saved", { what: "settings" });
      return send(res, 200, { ok: true, settings: rawSettings() });
    }

    if (route === "/prompt" && m === "GET") return send(res, 200, { prompt: fs.readFileSync(env.promptFile, "utf8"), placeholders: ["admin_name", "school_name", "account_status", "onboarding_progress", "support_contact", "support_hours", "sales_contact", "help_center_url", "knowledge_base"] });
    if (route === "/prompt" && m === "PUT") {
      const body = await readBody(req);
      const text = typeof body.prompt === "string" ? body.prompt.replace(/\r\n/g, "\n") : "";
      if (text.trim().length < 20) return send(res, 400, { error: "invalid", problems: ["The prompt is empty or too short."] });
      if (text.length > 60000) return send(res, 400, { error: "invalid", problems: ["The prompt is too long (max 60,000 characters)."] });
      backup(env.promptFile, backupsDir, "prompt");
      writeAtomic(env.promptFile, text.endsWith("\n") ? text : text + "\n");
      log.info("admin_saved", { what: "prompt" });
      return send(res, 200, { ok: true });
    }

    if (route === "/voices" && m === "GET") {
      const c = await voices.list(true);
      const s = config.globalSettings();
      return send(res, 200, { voices: c.ids || [], configured: s.voice, known: !!c.ids });
    }

    // Play a short sample of a voice (admin page > Assistant).
    if (route === "/voice-preview" && m === "POST") {
      const b = await readBody(req);
      const provider = b.provider === "openai" ? "openai" : "grok";
      const voice = String(b.voice || "").toLowerCase();
      if (!/^[a-z0-9_-]{1,60}$/.test(voice)) return send(res, 400, { error: "invalid", problems: ["Pick a voice first."] });
      if (provider === "openai" ? !env.openaiKey : !(env.xaiKey || env.xaiTokenUrl)) return send(res, 400, { error: "invalid", problems: ["The " + (provider === "openai" ? "OpenAI" : "xAI") + " key is not set on the server."] });
      if (!openUpstream) return send(res, 503, { error: "unavailable" });
      try {
        const s = config.globalSettings();
        const audio = await require("./voice-preview").preview({ provider, voice, name: s.agentName, openUpstream, settings: s });
        res.writeHead(200, { "Content-Type": "audio/wav", "Content-Length": audio.length, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
        return res.end(audio);
      } catch (e) {
        log.warn("voice_preview_failed", { provider, voice, msg: String(e.message).slice(0, 120) });
        return send(res, 502, { error: "preview_failed", problems: ["Could not play this voice: " + String(e.message).slice(0, 120) + ". It may not exist for this provider."] });
      }
    }

    // Chats of all admins, with summary and mood (admin page > Conversations).
    if (route === "/conversations" && m === "GET") {
      if (!history || !history.listAll) return send(res, 200, { enabled: false, conversations: [] });
      const u = new URL(req.url, "http://x").searchParams;
      try {
        const list = await history.listAll({ limit: Number(u.get("limit")) || 100, attention: u.get("attention") === "1", schoolId: u.get("school") || null, userId: u.get("user") || null });
        return send(res, 200, { enabled: true, conversations: list });
      } catch (e) { log.warn("admin_conversations_failed", { code: e.code || e.name }); return send(res, 503, { error: "db_unavailable" }); }
    }
    const cm = /^\/conversations\/([0-9a-f-]{36})(\/reviewed)?$/.exec(route);
    if (cm && history && history.getConversation) {
      try {
        if (cm[2] && m === "POST") return send(res, 200, { ok: (await history.markReviewed(cm[1])) > 0 });
        if (!cm[2] && m === "GET") { const c = await history.getConversation(cm[1]); return c ? send(res, 200, c) : send(res, 404, { error: "not_found" }); }
      } catch (e) { return send(res, 503, { error: "db_unavailable" }); }
    }

    // Guide folders and their pictures/videos/PDFs (admin page > Knowledge base).
    const media = require("./kb-media");
    const folderOk = (f) => f === "" || (/^[A-Za-z0-9][A-Za-z0-9 _-]{0,40}$/.test(f) && !/^(img|_)/i.test(f));
    if (route === "/kb-folder" && m === "POST") {
      const b = await readBody(req);
      const f = String(b.name || "").trim().replace(/\s+/g, " ");
      if (!f || !folderOk(f)) return send(res, 400, { error: "invalid", problems: ["Folder names: letters, numbers, spaces, - and _ (up to 40)."] });
      fs.mkdirSync(path.join(env.kbDir, f), { recursive: true });
      log.info("admin_kb_folder_created", { folder: f });
      return send(res, 200, { ok: true, folder: f });
    }
    if (route === "/kb-files" && (m === "GET" || m === "DELETE")) {
      const u = new URL(req.url, "http://x").searchParams;
      const f = String(u.get("folder") || "");
      if (!folderOk(f)) return send(res, 400, { error: "invalid" });
      if (m === "GET") return send(res, 200, { folder: f, files: media.list(env.kbDir, f) });
      const ok = media.remove(env.kbDir, f, String(u.get("name") || ""));
      if (ok) log.info("admin_kb_file_deleted", { folder: f, name: u.get("name") });
      return send(res, ok ? 200 : 404, { ok });
    }
    // A document (Word, .txt, .md) becomes a guide in the folder.
    if (route === "/kb-upload-doc" && m === "POST") {
      const u = new URL(req.url, "http://x").searchParams;
      const f = String(u.get("folder") || "");
      if (!folderOk(f)) return send(res, 400, { error: "invalid", problems: ["Unknown folder."] });
      const buf = await new Promise((resolve, reject) => {
        let size = 0; const chunks = [];
        req.on("data", (c) => { size += c.length; if (size > 20 * 1024 * 1024) { reject(Object.assign(new Error("too_large"), { status: 413 })); req.destroy(); } else chunks.push(c); });
        req.on("end", () => resolve(Buffer.concat(chunks))); req.on("error", reject);
      });
      try {
        const g = require("./kb-docs").toGuide(String(u.get("name") || ""), buf);
        if (g.text.length > 400000) return send(res, 400, { error: "invalid", problems: ["That document is too long for one guide. Split it into smaller files."] });
        let name = g.name, i = 2;
        while (fs.existsSync(path.join(env.kbDir, f, name))) name = g.name.replace(/\.md$/, "-" + i++ + ".md");
        fs.mkdirSync(path.join(env.kbDir, f), { recursive: true });
        writeAtomic(path.join(env.kbDir, f, name), g.text);
        log.info("admin_kb_doc_uploaded", { folder: f, name });
        return send(res, 200, { ok: true, kind: "guide", file: (f ? f + "/" : "") + name });
      } catch (e) { return send(res, e.status || 400, { error: "invalid", problems: [e.status ? e.message : "Could not read that document. Use Word (.docx), .txt or .md."] }); }
    }
    // Delete a whole knowledge base folder (moved to backups, not lost).
    if (route === "/kb-folder" && m === "DELETE") {
      const f = String(new URL(req.url, "http://x").searchParams.get("name") || "");
      if (!f || !folderOk(f) || !fs.existsSync(path.join(env.kbDir, f))) return send(res, 404, { error: "not_found" });
      fs.mkdirSync(backupsDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      fs.renameSync(path.join(env.kbDir, f), path.join(backupsDir, "kb-folder--" + f.replace(/ /g, "_") + "--" + stamp));
      const md = path.join(env.kbDir, "img", media.slug(f));
      if (fs.existsSync(md)) fs.renameSync(md, path.join(backupsDir, "kb-files--" + media.slug(f) + "--" + stamp));
      log.info("admin_kb_folder_deleted", { folder: f });
      return send(res, 200, { ok: true });
    }
    if (route === "/kb-upload" && m === "POST") {
      const u = new URL(req.url, "http://x").searchParams;
      const f = String(u.get("folder") || "");
      if (!folderOk(f)) return send(res, 400, { error: "invalid", problems: ["Unknown folder."] });
      if (Number(req.headers["content-length"] || 0) > media.MAX_BYTES) return send(res, 413, { error: "too_large", problems: ["Files up to 50 MB. For longer videos, upload to YouTube or Vimeo and add the link."] });
      const buf = await new Promise((resolve, reject) => {
        let size = 0; const chunks = [];
        req.on("data", (c) => { size += c.length; if (size > media.MAX_BYTES) { reject(Object.assign(new Error("too_large"), { status: 413 })); req.destroy(); } else chunks.push(c); });
        req.on("end", () => resolve(Buffer.concat(chunks))); req.on("error", reject);
      });
      try {
        const out = media.save(env.kbDir, f, String(u.get("name") || ""), buf);
        log.info("admin_kb_file_uploaded", { folder: f, name: out.name, size: out.size });
        return send(res, 200, out);
      } catch (e) { return send(res, e.status || 500, { error: "invalid", problems: [e.message] }); }
    }

    if (route === "/kb" && m === "GET") {
      let files = [];
      files = listKbFiles(env.kbDir);
      const docs = kb ? kb.docs() : [];
      let folders = [];
      try { folders = fs.readdirSync(env.kbDir, { withFileTypes: true }).filter((e) => e.isDirectory() && folderOk(e.name)).map((e) => e.name).sort(); } catch (_) {}
      return send(res, 200, {
        folders: folders.map((f) => ({ name: f, files: media.list(env.kbDir, f).length })),
        sharedFiles: media.list(env.kbDir, "").length,
        guides: files.map((f) => {
          const st = fs.statSync(path.join(env.kbDir, f));
          const d = docs.find((x) => x.file === f) || docs.find((x) => x.id === path.basename(f).replace(/\.(json|md)$/, ""));
          return { file: f, title: d ? d.title : f, pages: d ? d.pages : [], media: d ? d.media.length : 0, size: st.size, updated: st.mtime };
        }),
      });
    }
    const kbm = /^\/kb\/([^/]+)$/.exec(route);
    if (kbm) {
      const name = decodeURIComponent(kbm[1]);
      if (!kbNameOk(name)) return send(res, 400, { error: "invalid", problems: ["File names: letters, numbers, - and _, ending in .json or .md (optionally inside one folder, like Students/guide.md)."] });
      const file = path.join(env.kbDir, name);
      if (m === "GET") {
        if (!fs.existsSync(file)) return send(res, 404, { error: "not_found" });
        const raw = fs.readFileSync(file, "utf8");
        if (name.endsWith(".md")) return send(res, 200, { file: name, format: "md", text: raw });
        try { return send(res, 200, { file: name, format: "json", guide: JSON.parse(raw) }); } catch (_) { return send(res, 200, { file: name, format: "json", broken: true, text: raw }); }
      }
      if (m === "PUT") {
        const body = await readBody(req);
        let data;
        if (name.endsWith(".md")) {
          if (typeof body.text !== "string" || !body.text.trim()) return send(res, 400, { error: "invalid", problems: ["The guide is empty."] });
          data = body.text.replace(/\r\n/g, "\n");
        } else {
          const c = cleanKbDoc(body.guide);
          if (c.problems.length) return send(res, 400, { error: "invalid", problems: c.problems });
          c.doc.id = c.doc.id || name.replace(/\.json$/, "");
          data = JSON.stringify(c.doc, null, 2) + "\n";
        }
        if (data.length > 400000) return send(res, 400, { error: "invalid", problems: ["The guide is too long."] });
        fs.mkdirSync(env.kbDir, { recursive: true });
        backup(file, backupsDir, "kb-" + name.replace(/\.\w+$/, "").replace(/[\/ ]/g, "__"));
        fs.mkdirSync(path.dirname(file), { recursive: true });
        writeAtomic(file, data);
        log.info("admin_saved", { what: "kb" });
        return send(res, 200, { ok: true });
      }
      if (m === "DELETE") {
        if (!fs.existsSync(file)) return send(res, 404, { error: "not_found" });
        backup(file, backupsDir, "kb-" + name.replace(/\.\w+$/, "").replace(/[\/ ]/g, "__"));
        fs.unlinkSync(file);
        log.info("admin_deleted", { what: "kb" });
        return send(res, 200, { ok: true });
      }
    }

    if (route === "/usage" && m === "GET") {
      const s = config.globalSettings();
      if (!history) return send(res, 200, { enabled: false });
      const days = Number(new URL(req.url, "http://x").searchParams.get("days")) || 30;
      try {
        // OpenAI minutes are stored as "<school>|openai"; everything else is Grok.
        const rows = (await history.usage(days)).map((r) => {
          const openai = /\|openai$/.test(r.schoolId);
          const rate = openai ? s.openaiRatePerMin : s.ratePerMin;
          return { ...r, schoolId: r.schoolId.replace(/\|openai$/, ""), provider: openai ? "openai" : "grok", cost: Math.round((r.seconds / 60) * rate * 100) / 100 };
        });
        const sum = (list, k) => list.reduce((a, r) => a + r[k], 0);
        const per = {};
        for (const p of ["grok", "openai"]) {
          const l = rows.filter((r) => r.provider === p);
          const sec = sum(l, "seconds");
          per[p] = { chats: sum(l, "chats"), minutes: Math.round(sec / 6) / 10, estimatedCost: Math.round(sum(l, "cost") * 100) / 100, ratePerMin: p === "openai" ? s.openaiRatePerMin : s.ratePerMin };
        }
        const sec = sum(rows, "seconds"), chats = sum(rows, "chats"), cost = sum(rows, "cost");
        return send(res, 200, { enabled: true, days, ratePerMin: s.ratePerMin, rows, byProvider: per,
          totals: { chats, minutes: Math.round(sec / 6) / 10, estimatedCost: Math.round(cost * 100) / 100, costPerMinute: sec ? Math.round((cost / (sec / 60)) * 1000) / 1000 : 0 } });
      } catch (e) { log.warn("usage_read_failed", { msg: String(e && e.message).slice(0, 160) }); return send(res, 503, { error: "database_unavailable" }); }
    }

    if (route === "/profiles" && m === "GET") {
      if (!history || !history.listProfiles) return send(res, 200, { enabled: false, profiles: [] });
      try { return send(res, 200, { enabled: true, profiles: await history.listProfiles(300) }); }
      catch (e) { return send(res, 503, { error: "database_unavailable" }); }
    }

    if (route === "/test-token" && m === "POST") return send(res, 200, { token: testTokens.issue(who) });

    if (route === "/logout" && m === "POST") {
      const sid = cookieSid(req); if (sid) sessions.delete(sid);
      return send(res, 200, { ok: true }, { "Set-Cookie": cookie("x", 0) });
    }
    return send(res, 404, { error: "not_found" });
  }

  async function login(req, res) {
    const who = ip(req);
    const f = failures.get(who);
    if (f && f.n >= 8 && f.until > Date.now()) return send(res, 429, { error: "too_many_attempts", problems: ["Too many wrong attempts. Try again in 15 minutes."] });
    const body = await readBody(req);
    const ok = checkLogin(String(body.user || ""), String(body.password || ""));
    if (!ok) {
      const cur = f && f.until > Date.now() ? f : { n: 0, until: 0 };
      cur.n++; cur.until = Date.now() + 15 * 60 * 1000;
      failures.set(who, cur);
      log.warn("admin_login_failed");
      await new Promise((r) => setTimeout(r, 400));
      return send(res, 401, { error: "wrong_login", problems: ["Wrong user name or password."] });
    }
    failures.delete(who);
    const sid = crypto.randomBytes(32).toString("base64url");
    sessions.set(sid, { user: String(body.user), exp: Date.now() + SESSION_HOURS * 3600 * 1000 });
    log.info("admin_login");
    return send(res, 200, { ok: true, user: String(body.user) }, { "Set-Cookie": cookie(sid, SESSION_HOURS * 3600) });
  }

  // Returns true if the request was for /admin.
  function handle(req, res) {
    const url = (req.url || "/").split("?")[0];
    if (url !== "/admin" && !url.startsWith("/admin/")) return false;
    if (!enabled) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); return true; }
    if (allowIps.length && !allowIps.includes(ip(req))) { res.writeHead(403, { "Content-Type": "text/plain" }); res.end("Forbidden"); return true; }
    if (url === "/admin") { res.writeHead(302, { Location: "/admin/" }); res.end(); return true; }
    if (PAGE[url] && req.method === "GET") { servePage(req, res, PAGE[url]); return true; }
    if (!url.startsWith("/admin/api/")) { res.writeHead(404); res.end(); return true; }

    const route = url.slice("/admin/api".length);
    const run = async () => {
      if (req.method !== "GET" && !sameSiteWrite(req)) return send(res, 403, { error: "forbidden" });
      if (route === "/login" && req.method === "POST") return login(req, res);
      const who = currentUser(req);
      if (!who) return send(res, 401, { error: "login_required" });
      return api(req, res, route, who);
    };
    run().catch((e) => {
      if (e && e.status) return send(res, e.status, { error: e.message });
      log.error("admin_error", { msg: String(e && e.message).slice(0, 120) });
      send(res, 500, { error: "server_error" });
    });
    return true;
  }

  return { handle, enabled };
}

module.exports = { createAdmin, hashPassword, verifyPassword, problemsInSettings, cleanKbDoc };
