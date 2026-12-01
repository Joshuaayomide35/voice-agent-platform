"use strict";
// Settings page (/admin): login, protection, saving with backups, KB editor, test chats.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nicky-admin-"));
const cfgDir = path.join(tmp, "config");
fs.mkdirSync(path.join(cfgDir, "kb"), { recursive: true });
fs.writeFileSync(path.join(cfgDir, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", greeting: "", silenceSeconds: 0 }, null, 2));
fs.writeFileSync(path.join(cfgDir, "prompt.txt"), "You are {{admin_name}}'s helper. Be kind and short.\n");
fs.copyFileSync(path.join(__dirname, "..", "config", "tools.json"), path.join(cfgDir, "tools.json"));
process.env.SETTINGS_FILE = path.join(cfgDir, "settings.json");
process.env.PROMPT_FILE = path.join(cfgDir, "prompt.txt");
process.env.TOOLS_FILE = path.join(cfgDir, "tools.json");
process.env.KB_DIR = path.join(cfgDir, "kb");
process.env.ENV_FILE = path.join(tmp, "none.env");

const crypto = require("crypto");
const { WebSocketServer, WebSocket } = require("ws");
const { createService } = require("../src/server");
const { hashPassword, verifyPassword } = require("../src/admin");
const config = require("../src/config");
const voices = require("../src/voices");

const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
const up = [];
const mock = new WebSocketServer({ port: 0 });
mock.on("connection", (ws) => ws.on("message", (b) => up.push(JSON.parse(b.toString()))));

let svc, base, off, offBase;
test.before(async () => {
  voices._setCacheForTests(["eve", "ara", "carina"]);
  const common = { publicKeyPem: pub, history: null, summarize: null, openUpstream: () => new WebSocket("ws://127.0.0.1:" + mock.address().port) };
  svc = createService({ ...common, env: { xaiKey: "k", adminForTests: { user: "anatolij", password: "correct horse battery" } } });
  off = createService({ ...common, env: { xaiKey: "k" } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  await new Promise((r) => off.server.listen(0, "127.0.0.1", r));
  base = "http://127.0.0.1:" + svc.server.address().port;
  offBase = "http://127.0.0.1:" + off.server.address().port;
});
test.after(async () => { await svc.close(); await off.close(); mock.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

let cookie = "";
const W = { "X-Nicky-Admin": "1", "Content-Type": "application/json" };
async function call(p, method = "GET", body, headers = {}) {
  const r = await fetch(base + "/admin/api" + p, { method, headers: { ...(method === "GET" ? {} : W), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (_) {}
  return { status: r.status, body: j, headers: r.headers };
}

test("password hashing works and rejects wrong passwords", () => {
  const hsh = hashPassword("a long secret pass");
  assert.ok(hsh.startsWith("scrypt$"));
  assert.ok(verifyPassword("a long secret pass", hsh));
  assert.ok(!verifyPassword("a long secret pasS", hsh));
  assert.ok(!verifyPassword("x", "garbage"));
});

test("settings page is off unless a password is configured", async () => {
  assert.equal((await fetch(offBase + "/admin/")).status, 404);
  assert.equal((await fetch(offBase + "/admin/api/settings")).status, 404);
});

test("page is served with strict headers and cannot be framed", async () => {
  const r = await fetch(base + "/admin/");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("x-frame-options"), "DENY");
  assert.match(r.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.ok(!/unsafe/.test(r.headers.get("content-security-policy")));
});

test("everything needs a login", async () => {
  for (const p of ["/settings", "/prompt", "/kb", "/usage", "/status"]) assert.equal((await call(p)).status, 401, p);
  assert.equal((await call("/test-token", "POST")).status, 401);
});

test("wrong password is refused; repeated attempts are blocked", async () => {
  const bad = await call("/login", "POST", { user: "anatolij", password: "nope" });
  assert.equal(bad.status, 401);
  assert.ok(!bad.headers.get("set-cookie"));
});

test("changes without the page's header or from another site are refused", async () => {
  const r1 = await fetch(base + "/admin/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user: "anatolij", password: "correct horse battery" }) });
  assert.equal(r1.status, 403);
  const r2 = await fetch(base + "/admin/api/login", { method: "POST", headers: { ...W, Origin: "https://evil.example" }, body: JSON.stringify({ user: "anatolij", password: "correct horse battery" }) });
  assert.equal(r2.status, 403);
});

test("login sets a safe session cookie", async () => {
  const r = await call("/login", "POST", { user: "anatolij", password: "correct horse battery" });
  assert.equal(r.status, 200);
  const sc = r.headers.get("set-cookie");
  assert.match(sc, /HttpOnly/); assert.match(sc, /SameSite=Strict/); assert.match(sc, /Secure/); assert.match(sc, /Path=\/admin/);
  cookie = sc.split(";")[0];
  assert.equal((await call("/me")).body.user, "anatolij");
});

test("settings: invalid values are explained, valid ones saved with a backup and used by the next chat", async () => {
  const cur = (await call("/settings")).body.settings;
  const bad = await call("/settings", "PUT", { settings: { ...cur, silenceSeconds: 9999, allowedOrigins: ["not a site"], ui: { accent: "blue" } } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.problems.length, 3);

  const ok = await call("/settings", "PUT", { settings: { ...cur, voice: "carina", silenceSeconds: 20, allowedOrigins: ["https://app.example.com"], ui: { title: "Nicky", accent: "#ff6600" } } });
  assert.equal(ok.status, 200);
  assert.equal(config.globalSettings().voice, "carina");
  assert.equal(config.globalSettings().silenceSeconds, 20);
  const backups = fs.readdirSync(path.join(cfgDir, "backups"));
  assert.ok(backups.some((f) => f.startsWith("settings--")));
});

test("prompt: save, empty refused, backup kept", async () => {
  assert.equal((await call("/prompt", "PUT", { prompt: "  " })).status, 400);
  const p = (await call("/prompt")).body;
  assert.ok(p.placeholders.includes("support_contact"));
  assert.equal((await call("/prompt", "PUT", { prompt: "You are Nicky. Always answer in two sentences. {{support_contact}}" })).status, 200);
  assert.match(config.prompt(), /two sentences/);
  assert.ok(fs.readdirSync(path.join(cfgDir, "backups")).some((f) => f.startsWith("prompt--")));
});

test("knowledge base: create, list, edit, validation, delete with backup", async () => {
  const g = { title: "Adding a student", pages: ["students"], content: "Open Students, click Add.", faqs: [{ q: "Import?", a: "Yes, CSV." }], media: [{ type: "video", title: "How to", url: "https://vimeo.com/123456789" }] };
  assert.equal((await call("/kb/add-student.json", "PUT", { guide: g })).status, 200);
  const list = (await call("/kb")).body.guides;
  assert.equal(list[0].title, "Adding a student");
  assert.equal(list[0].media, 1);
  assert.equal((await call("/kb/add-student.json")).body.guide.faqs[0].a, "Yes, CSV.");

  const bad = await call("/kb/x.json", "PUT", { guide: { title: "", content: "", media: [{ type: "video", url: "http://insecure" }] } });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.problems.length, 3);

  for (const name of ["..%2Fsettings.json", "Bad Name.json", "a.exe"]) assert.equal((await call("/kb/" + name, "PUT", { text: "x" })).status, 400, name);
  assert.notEqual((await call("/kb/%2E%2E", "PUT", { text: "x" })).status, 200, "dot-dot never writes");
  assert.equal((await call("/kb/notes.md", "PUT", { text: "pages: calendar\n# Calendar\nOpen it." })).status, 200);

  // guides in a folder, and capital letters (the client's "S03-..." files)
  assert.equal((await call("/kb/" + encodeURIComponent("Students/S14-enroll.md"), "PUT", { text: "pages: enroll\n# Enroll\nSteps." })).status, 200);
  assert.ok(fs.existsSync(path.join(cfgDir, "kb", "Students", "S14-enroll.md")));
  assert.ok((await call("/kb")).body.guides.some((x) => x.file === "Students/S14-enroll.md" && x.title === "Enroll"));
  assert.equal((await call("/kb/" + encodeURIComponent("Students/S14-enroll.md"), "DELETE")).status, 200);
  for (const name of ["img/x.md", "a/b/c.md", "Students/../x.md"]) assert.equal((await call("/kb/" + encodeURIComponent(name), "PUT", { text: "x" })).status, 400, name);

  assert.equal((await call("/kb/add-student.json", "DELETE")).status, 200);
  assert.ok(!fs.existsSync(path.join(cfgDir, "kb", "add-student.json")));
  assert.ok(fs.readdirSync(path.join(cfgDir, "backups")).some((f) => f.startsWith("kb-add-student--")));
});

test("try Nicky: test token opens a real chat that is marked as a test", async () => {
  const t = (await call("/test-token", "POST")).body.token;
  assert.ok(t);
  // Browsers send the page address; the chat window lives on this service's own address.
  const ws = new WebSocket(base.replace("http", "ws") + "/ws", { origin: base });
  const got = [];
  ws.on("message", (d) => got.push(JSON.parse(d.toString())));
  await new Promise((r) => ws.on("open", r));
  ws.send(JSON.stringify({ type: "auth", token: t, greet: false }));
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(got.some((m) => m.type === "ready"));
  const su = up.filter((m) => m.type === "session.update").pop();
  assert.equal(su.session.voice, "carina", "uses the settings saved a moment ago");
  assert.match(su.session.instructions, /two sentences/, "uses the prompt saved a moment ago");
  ws.close();
  // A token made up by someone else with the same issuer name is refused.
  const parts = t.split(".");
  const forged = parts[0] + "." + Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(parts[1], "base64url")), sub: "x" })).toString("base64url") + "." + parts[2];
  const ws2 = new WebSocket(base.replace("http", "ws") + "/ws", { origin: base });
  const got2 = [];
  ws2.on("message", (d) => got2.push(JSON.parse(d.toString())));
  await new Promise((r) => ws2.on("open", r));
  ws2.send(JSON.stringify({ type: "auth", token: forged }));
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(got2.find((m) => m.type === "session.ended").code, "bad_signature");
});

test("logout ends the session", async () => {
  assert.equal((await call("/logout", "POST")).status, 200);
  assert.equal((await call("/settings")).status, 401);
});

test("login attempts are rate limited", async () => {
  cookie = "";
  let last;
  for (let i = 0; i < 9; i++) last = await call("/login", "POST", { user: "anatolij", password: "wrong" + i });
  assert.equal(last.status, 429);
  const right = await call("/login", "POST", { user: "anatolij", password: "correct horse battery" });
  assert.equal(right.status, 429, "blocked for 15 minutes even with the right password");
});
