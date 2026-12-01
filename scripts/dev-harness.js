"use strict";
// DEVELOPMENT ONLY: runs the whole thing on one machine.
//   - a fake CRM admin site (http://localhost:4100) that embeds the widget
//   - the agent service (http://127.0.0.1:4000)
//   - a scripted fake xAI, OR the real xAI when XAI_API_KEY is set and --real is passed
//
//   node scripts/dev-harness.js            (fake xAI, no key needed)
//   XAI_API_KEY=... node scripts/dev-harness.js --real
//   DATABASE_URL=postgres://... adds chat history
const http = require("http");
const crypto = require("crypto");
const { WebSocketServer, WebSocket } = require("ws");
const { createService } = require("../src/server");
const { createHistory } = require("../src/history");
const { sign } = require("./dev-keys");
const voices = require("../src/voices");

const AGENT_PORT = Number(process.env.AGENT_PORT || 4000);
const CRM_PORT = Number(process.env.CRM_PORT || 4100);
const REAL = process.argv.includes("--real");
// AGENT_URL: the public address (e.g. behind nginx with HTTPS). Default: the service itself.
const AGENT = process.env.AGENT_URL || "http://127.0.0.1:" + AGENT_PORT;
const CRM = "http://localhost:" + CRM_PORT;

const keys = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const priv = keys.privateKey.export({ type: "pkcs8", format: "pem" });
const pub = keys.publicKey.export({ type: "spki", format: "pem" });
// Lets scripts/demo-crm.js sign tokens for this harness (tests only).
if (process.env.HARNESS_KEY_FILE) require("fs").writeFileSync(process.env.HARNESS_KEY_FILE, priv, { mode: 0o600 });

// ---------- scripted fake xAI ----------
function tone(seconds) {
  const n = Math.floor(24000 * seconds), b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin((i / 24000) * 2 * Math.PI * 330) * 1200 * Math.min(1, i / 2400, (n - i) / 2400)), i * 2);
  return b.toString("base64");
}
function startFakeXai() {
  const wss = new WebSocketServer({ port: 0 });
  wss.on("connection", (ws) => {
    const send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
    let lastUser = "", toolOut = null, n = 0;
    let r = 0;
    const say = (text) => {
      const id = "resp_" + ++r;
      send({ type: "response.created", response: { id } });
      send({ type: "response.output_audio.delta", response_id: id, delta: tone(0.4) });
      const words = text.split(" ");
      words.forEach((w, i) => setTimeout(() => send({ type: "response.output_audio_transcript.delta", response_id: id, delta: (i ? " " : "") + w }), 20 * i));
      setTimeout(() => send({ type: "response.done", response: { id } }), 20 * words.length + 30);
    };
    const call = (name, args) => {
      const id = "resp_" + ++r;
      send({ type: "response.created", response: { id } });
      send({ type: "response.function_call_arguments.done", response_id: id, call_id: "c" + ++n, name, arguments: JSON.stringify(args || {}) });
      send({ type: "response.done", response: { id } });
    };
    ws.on("message", (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.type === "conversation.item.create" && m.item.type === "message") lastUser = m.item.content[0].text.toLowerCase();
      if (m.type === "conversation.item.create" && m.item.type === "function_call_output") toolOut = m.item.output;
      if (m.type === "input_audio_buffer.append") ws.audioChunks = (ws.audioChunks || 0) + 1;
      if (m.type !== "response.create") return;
      if (m.response && m.response.instructions) return say("Hi, I'm Nicky, here to help you with DrivingSchoolSoftware. Are you setting up for the first time, or already using it?");
      if (toolOut) {
        const out = toolOut; toolOut = null;
        let j = {}; try { j = JSON.parse(out); } catch (_) {}
        if (j.text) return say("I can see the " + (j.title || "page") + ". " + j.text.split("\n").slice(0, 2).join(". ").replace(/#\s*/g, "") + ".");
        if (j.opened || j.ok) return say("Done, I've opened " + (j.opened || "it") + " for you.");
        if (j.found === false) return say("There's no help guide for this page yet, but I can read the screen for you.");
        if (j.guides || j.results) return say("Here's what the help guide says. I've put the video and the article in the chat for you.");
        return say("I tried, but that didn't work: " + (j.error || "unknown error"));
      }
      if (/repeat test/.test(lastUser)) {
        // Mimics how the real speech-to-text sometimes repeats one spoken sentence.
        const t = (o, ms) => setTimeout(() => send(o), ms);
        t({ type: "input_audio_buffer.speech_started", item_id: "u1" }, 0);
        t({ type: "conversation.item.input_audio_transcription.updated", item_id: "u1", transcript: "Sure, I wanna" }, 40);
        t({ type: "conversation.item.input_audio_transcription.completed", item_id: "u1", transcript: "Sure, I wanna" }, 80);
        t({ type: "input_audio_buffer.speech_started", item_id: "u2" }, 120);
        t({ type: "conversation.item.input_audio_transcription.updated", item_id: "u2", transcript: "Sure, I wanna check my billing. Do I" }, 160);
        t({ type: "conversation.item.input_audio_transcription.completed", item_id: "u2", transcript: "Sure, I wanna check my billing. Though I'm already on the billing." }, 200);
        t({ type: "conversation.item.input_audio_transcription.completed", item_id: "u2", transcript: "Sure, I wanna check my billing. Though I'm already on the billing page." }, 240);
        t({ type: "conversation.item.input_audio_transcription.completed", item_id: "u3", transcript: "Sure, I wanna check my billing. Though I'm already on the billing page." }, 280);
        return setTimeout(() => say("Got it, one sentence."), 320);
      }
      if (/create a class/.test(lastUser)) return call("run_crm_action", { action: "create_classroom", details: { class_name: "Saturday Teens", location: "Main Office", start_date: "2026-11-21", start_time: "10:00 AM", seats: "20", instructor: "Sara" } });
      if (/screen|see|this page/.test(lastUser)) return call("scan_page");
      if (/video|guide|help/.test(lastUser)) return call("get_page_help");
      if (/open|go to|take me/.test(lastUser)) return call("open_page", { page_id: /dashboard/.test(lastUser) ? "dashboard" : "students" });
      if (/how|where|add/.test(lastUser)) return call("search_site", { query: lastUser });
      return say("Sure. You asked: " + lastUser + ". This is the fake xAI used for testing, so the answer is scripted.");
    });
  });
  return "ws://127.0.0.1:" + wss.address().port;
}

// ---------- fake CRM admin site ----------
const PAGES = [
  { id: "dashboard", label: "Dashboard", url: "/admin/dashboard" },
  { id: "students", label: "Students", url: "/admin/students" },
];
function crmPage(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | DSS Admin</title>
<style>body{margin:0;font:14px/1.5 Arial,sans-serif;background:#eef1f5;color:#333}.side{position:fixed;left:0;top:0;bottom:0;width:200px;background:#2b3643;color:#cfd8e3;padding:16px}
.side a{display:block;color:#cfd8e3;text-decoration:none;padding:8px 6px;border-radius:4px}.side a:hover{background:#364150}
.page-content{margin-left:200px;padding:24px}.portlet{background:#fff;border-radius:6px;padding:16px;margin-bottom:16px;box-shadow:0 1px 2px rgba(0,0,0,.08)}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e6e9ee;padding:8px;text-align:left}.btn{display:inline-block;background:#3598dc;color:#fff;padding:6px 12px;border-radius:4px;text-decoration:none;border:0}
@media(max-width:700px){.side{display:none}.page-content{margin-left:0;padding:12px}}</style></head>
<body><nav class="side"><b>DSS Admin</b><br><br>${PAGES.map((p) => `<a href="${p.url}">${p.label}</a>`).join("")}</nav>
<div class="page-content">${body}</div>
<script>
window.NickyConfig = {
  persistent: ${process.env.NICKY_PERSISTENT === "1" ? "true" : "false"},
  getToken: () => fetch("/token").then(r => r.text()),
  pages: ${JSON.stringify(PAGES)}
};
</script>
<script src="${AGENT}/embed.js" async></script></body></html>`;
}
const CONTENT = {
  "/admin/dashboard": crmPage("Dashboard", `<h1>Dashboard</h1>
<div class="portlet"><h3>Getting started</h3><p>Finish these steps to set up your school.</p>
<label><input type="checkbox" checked> School details</label><br><label><input type="checkbox"> Instructors</label><br><label><input type="checkbox"> Vehicles</label><br>
<a class="btn" href="#">Continue setup</a></div>
<div class="portlet"><h3>Today's lessons</h3><table><thead><tr><th>Time</th><th>Student</th><th>Instructor</th></tr></thead>
<tbody><tr><td>09:00</td><td>Jane Private</td><td>Mark</td></tr><tr><td>11:00</td><td>John Private</td><td>Sara</td></tr></tbody></table></div>`),
  "/admin/students": crmPage("Students", `<h1>Students</h1>
<div class="portlet"><a class="btn" href="#">Add student</a> <button class="btn">Import</button>
<p><label for="q">Search students</label> <input id="q" placeholder="Name or email" value="secret typed value"></p>
<table><thead><tr><th>Name</th><th>Program</th><th>Balance</th></tr></thead><tbody><tr><td>Jane Private</td><td>Teen</td><td>$120</td></tr></tbody></table></div>`),
};

async function main() {
  const upstreamUrl = REAL ? null : startFakeXai();
  if (!REAL) voices._setCacheForTests(["eve", "carina"]);
  const history = process.env.DATABASE_URL ? createHistory({ connectionString: process.env.DATABASE_URL }) : null;
  const svc = createService({
    publicKeyPem: pub,
    env: { jwtIssuer: "dev-crm", ...(REAL ? {} : { xaiKey: "fake" }), ...(process.env.HARNESS_OPENAI === "1" ? { openaiKey: "fake" } : {}) },
    history,
    ...(REAL ? {} : { openUpstream: () => new WebSocket(upstreamUrl), summarize: null }),
  });
  svc.server.listen(AGENT_PORT, "127.0.0.1");

  http.createServer((req, res) => {
    const url = req.url.split("?")[0];
    if (url === "/token") {
      const now = Math.floor(Date.now() / 1000);
      res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
      return res.end(sign({ iss: "dev-crm", aud: "chat-agent", sub: process.env.DEV_USER || "admin-1", username: "maria.lopez", schoolId: "school-1", iat: now, exp: now + 300 }, priv));
    }
    const page = CONTENT[url === "/" ? "/admin/dashboard" : url];
    if (!page) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", ...(process.env.NICKY_XFO ? { "X-Frame-Options": process.env.NICKY_XFO } : {}) });
    res.end(page);
  }).listen(CRM_PORT, "localhost");

  console.log("Fake CRM:  " + CRM + "/admin/dashboard");
  console.log("Agent:     " + AGENT + (REAL ? "  (real xAI)" : "  (fake xAI)"));
}
main();
