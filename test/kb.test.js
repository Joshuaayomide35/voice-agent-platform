"use strict";
// Knowledge base, server-side help tools, and widget file serving.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nicky-kb-"));
const kbDir = path.join(tmp, "kb");
fs.mkdirSync(kbDir);
fs.writeFileSync(path.join(kbDir, "students.json"), JSON.stringify({
  id: "add-student", title: "Adding a new student", pages: ["students"],
  content: "Open Students and click Add student.\n\nFill in the name and program, then save.",
  faqs: [{ q: "Can I import students?", a: "Yes, use Import and upload a CSV." }],
  media: [
    { type: "video", title: "Add a student", url: "https://vimeo.com/123456789" },
    { type: "video", title: "YouTube one", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    { type: "image", title: "Form", url: "https://example.com/form.png" },
    { type: "image", title: "Not https", url: "http://example.com/x.png" },
    { type: "article", title: "Bad scheme", url: "javascript:alert(1)" },
  ],
}));
fs.writeFileSync(path.join(kbDir, "calendar.md"), "pages: calendar\n# Scheduling lessons\nOpen the calendar and click New lesson.\n[Calendar video](https://youtu.be/abcdefghijk)\n![Calendar](https://example.com/cal.png)");
fs.writeFileSync(path.join(kbDir, "_notes.md"), "ignored file");
fs.writeFileSync(path.join(kbDir, "broken.json"), "{ not json");

const settingsFile = path.join(tmp, "settings.json");
fs.writeFileSync(settingsFile, JSON.stringify({ voice: "eve", greeting: "", silenceSeconds: 0, allowedOrigins: ["https://crm.example.com"], ui: { accent: "#ff0000", title: "Nicky" } }));
process.env.SETTINGS_FILE = settingsFile;
process.env.ENV_FILE = path.join(tmp, "none.env");

const { WebSocketServer, WebSocket } = require("ws");
const { createKB, videoEmbed } = require("../src/kb");
const { createService } = require("../src/server");
const { sign } = require("../scripts/dev-keys");
const voices = require("../src/voices");

const kb = createKB({ dir: kbDir });

test("kb: loads JSON and Markdown, skips _ files and broken files", () => {
  const ids = kb.docs().map((d) => d.id).sort();
  assert.deepEqual(ids, ["add-student", "calendar"]);
});

test("kb: only safe media becomes cards; videos become player embeds", () => {
  const h = kb.pageHelp("students");
  assert.equal(h.found, true);
  const types = h.cards.map((c) => c.type + ":" + (c.embed || c.url));
  assert.deepEqual(types, [
    "video:https://player.vimeo.com/video/123456789",
    "video:https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    "image:https://example.com/form.png",
  ]);
  assert.ok(h.result.content.includes("Add student"));
  assert.equal(h.result.faqs.length, 1);
});

test("kb: markdown links and images become cards", () => {
  const h = kb.pageHelp("calendar");
  assert.deepEqual(h.cards.map((c) => c.type), ["video", "image"]);
  assert.equal(videoEmbed("https://youtu.be/abcdefghijk"), "https://www.youtube-nocookie.com/embed/abcdefghijk");
});

test("kb: search ranks the right guide and returns a short snippet", () => {
  const r = kb.search("how do I add a student", "dashboard");
  assert.equal(r.results[0].guide, "Adding a new student");
  assert.ok(r.results[0].text.length <= 603);
  assert.equal(kb.search("zzzz qqqq").results.length, 0);
});

test("kb: page without a guide says so", () => {
  const h = kb.pageHelp("nowhere");
  assert.equal(h.found, false);
  assert.equal(h.cards.length, 0);
});

test("kb: file changes are picked up without restart", async () => {
  await new Promise((r) => setTimeout(r, 20));
  fs.writeFileSync(path.join(kbDir, "new.json"), JSON.stringify({ id: "refunds", title: "Refunds", pages: ["billing"], content: "Refund a payment from Billing." }));
  assert.ok(kb.docs().some((d) => d.id === "refunds"));
});

// ---------- through the service ----------
const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const priv = keys.privateKey.export({ type: "pkcs8", format: "pem" });
const pub = keys.publicKey.export({ type: "spki", format: "pem" });
const now = () => Math.floor(Date.now() / 1000);
const token = () => sign({ iss: "dss", aud: "chat-agent", sub: "u1", schoolId: "s1", iat: now(), exp: now() + 300 }, priv);
const up = [];
const mock = new WebSocketServer({ port: 0 });
mock.on("connection", (ws) => ws.on("message", (b) => {
  const m = JSON.parse(b.toString()); up.push(m);
  if (m.type === "conversation.item.create" && m.item.role === "user") {
    ws.send(JSON.stringify({ type: "response.created" }));
    ws.send(JSON.stringify({ type: "response.function_call_arguments.done", call_id: "k1", name: "get_page_help", arguments: "{}" }));
    ws.send(JSON.stringify({ type: "response.function_call_arguments.done", call_id: "k2", name: "search_site", arguments: JSON.stringify({ query: "import students" }) }));
    ws.send(JSON.stringify({ type: "response.done" }));
  }
}));

let svc, base;
test.before(async () => {
  voices._setCacheForTests(["eve"]);
  svc = createService({ publicKeyPem: pub, env: { jwtIssuer: "dss", xaiKey: "k", publicDir: path.join(__dirname, "..", "public") }, kb, history: null, summarize: null, openUpstream: () => new WebSocket("ws://127.0.0.1:" + mock.address().port) });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  base = "127.0.0.1:" + svc.server.address().port;
});
test.after(async () => { await svc.close(); mock.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

test("help tools run on the server: answers go to the model, cards go to the widget", async () => {
  const ws = new WebSocket("ws://" + base + "/ws", { origin: "https://crm.example.com" });
  const got = [];
  ws.on("message", (d) => got.push(JSON.parse(d.toString())));
  await new Promise((r) => ws.on("open", r));
  ws.send(JSON.stringify({ type: "auth", token: token(), page: { id: "students", title: "Students", brief: "" }, pages: [{ id: "students", label: "Students" }, { id: "x<script>", label: "<b>Bad</b>" }], greet: false }));
  await new Promise((r) => setTimeout(r, 300));
  const su = up.find((m) => m.type === "session.update");
  assert.ok(su.session.tools.every((t) => !("runs" in t)), "our 'runs' field is not sent to xAI");
  assert.ok(su.session.instructions.includes("- students: Students"));
  assert.ok(!su.session.instructions.includes("<script>") && !su.session.instructions.includes("<b>"));

  ws.send(JSON.stringify({ type: "user.text", text: "help" }));
  await new Promise((r) => setTimeout(r, 400));
  assert.ok(!got.some((m) => m.type === "tool.call"), "server tools are not sent to the widget");
  assert.ok(got.some((m) => m.type === "tool.activity" && m.name === "get_page_help"));
  const cards = got.find((m) => m.type === "kb.cards");
  assert.equal(cards.cards[0].embed, "https://player.vimeo.com/video/123456789");
  const outs = up.filter((m) => m.item && m.item.type === "function_call_output");
  assert.deepEqual(outs.map((o) => o.item.call_id).sort(), ["k1", "k2"]);
  assert.ok(JSON.parse(outs.find((o) => o.item.call_id === "k2").item.output).results[0].guide === "Adding a new student");
  const lastOut = up.lastIndexOf(outs[outs.length - 1]);
  assert.equal(up.slice(lastOut).filter((m) => m.type === "response.create").length, 1, "exactly one answer after both tools");
  ws.send(JSON.stringify({ type: "tool.result", call_id: "k1", output: "fake" }));
  await new Promise((r) => setTimeout(r, 100));
  assert.ok(got.some((m) => m.type === "error" && m.code === "unknown_call"), "widget cannot answer a server tool");
  ws.close();
});

test("widget files are served with strict headers; nothing else is reachable", async () => {
  const h = await fetch("http://" + base + "/widget/");
  assert.equal(h.status, 200);
  const csp = h.headers.get("content-security-policy");
  assert.ok(csp.includes("frame-ancestors 'self' https://crm.example.com"));
  assert.ok(csp.includes("script-src 'self'") && !csp.includes("unsafe"));
  assert.ok(h.headers.get("permissions-policy").includes("microphone=(self)"));
  const e = await fetch("http://" + base + "/embed.js");
  assert.equal(e.status, 200);
  assert.match(e.headers.get("content-type"), /javascript/);
  for (const p of ["/widget/../src/server.js", "/src/server.js", "/config/settings.json", "/.env", "/widget/widget.js.map"]) {
    assert.equal((await fetch("http://" + base + p)).status, 404, p);
  }
  const c = await (await fetch("http://" + base + "/widget/config.json")).json();
  assert.equal(c.ui.accent, "#ff0000");
  assert.deepEqual(Object.keys(c).sort(), ["agentName", "retentionDays", "silenceSeconds", "ui"]);
});

test("history list endpoint needs a token", async () => {
  assert.equal((await fetch("http://" + base + "/history/list")).status, 401);
  const r = await fetch("http://" + base + "/history/list", { headers: { Authorization: "Bearer " + token() } });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).enabled, false);
});

test("long Markdown guides: search finds the right section, screenshots become cards", async () => {
  const { createKB } = require("../src/kb");
  const d = fs.mkdtempSync(path.join(tmp, "big-"));
  fs.mkdirSync(path.join(d, "img"));
  fs.writeFileSync(path.join(d, "img", "NAV-03-staff.png"), Buffer.from([137, 80, 78, 71]));
  const filler = Array.from({ length: 40 }, (_, i) => "### 3." + i + " Field " + i + "\nSome text about field number " + i + ".").join("\n\n");
  fs.writeFileSync(path.join(d, "03-staff.md"), "pages: staff, /CentralizeAdmin/Staff/Staff\n# Staff\n\n![How to get here](/kb-media/NAV-03-staff.png)\n\n## 1. Purpose\nCreate instructor accounts.\n\n" + filler + "\n\n### 3.99 Badge Number\nThe badge number printed on the instructor ID card.\n");
  const kb = createKB({ dir: d });
  const r = kb.search("what is the badge number");
  assert.equal(r.results[0].section, "3.99 Badge Number");
  assert.match(r.results[0].text, /ID card/);
  // the screenshot is chosen after the answer, from the guide the answer names
  assert.deepEqual(kb.pickCards(r.candidates, "Open the Staff page, then look for Badge Number.")[0], { type: "image", title: "How to get here", url: "/kb-media/NAV-03-staff.png" });
  assert.deepEqual(kb.pickCards(r.candidates, "I'm not sure about that one."), []);
  assert.equal(kb.pageHelp("/CentralizeAdmin/Staff/Staff").found, true);
  // served by the agent, and nothing outside the img folder
  const { createStatic } = require("../src/static");
  const serve = createStatic({ publicDir: path.join(__dirname, "..", "public"), settings: () => ({ ui: {} }), kbDir: d });
  const call = (url) => new Promise((resolve) => { const res = { writeHead: (s, h) => { res.s = s; res.h = h; }, end: () => resolve(res) }; if (!serve({ method: "GET", url }, res)) resolve({ s: "unhandled" }); });
  assert.equal((await call("/kb-media/NAV-03-staff.png")).s, 200);
  assert.equal((await call("/kb-media/../03-staff.md")).s, "unhandled");
  assert.equal((await call("/kb-media/nope.png")).s, 404);
});

test("guides can be sorted into folders (img/ and _hidden are skipped)", () => {
  const { createKB } = require("../src/kb");
  const d = fs.mkdtempSync(path.join(tmp, "folders-"));
  fs.mkdirSync(path.join(d, "Students")); fs.mkdirSync(path.join(d, "img")); fs.mkdirSync(path.join(d, "_drafts"));
  fs.writeFileSync(path.join(d, "Students", "14-new-student-enrollment.md"), "pages: new-student-enrollment\n# New Student Enrollment\nEnroll a student here.\n");
  fs.writeFileSync(path.join(d, "top.md"), "# Top guide\nHello.\n");
  fs.writeFileSync(path.join(d, "img", "x.md"), "# not a guide\n");
  fs.writeFileSync(path.join(d, "_drafts", "draft.md"), "# draft\n");
  const kb = createKB({ dir: d });
  assert.deepEqual(kb.docs().map((x) => x.file).sort(), ["Students/14-new-student-enrollment.md", "top.md"]);
  assert.equal(kb.pageHelp("new-student-enrollment").found, true);
});
