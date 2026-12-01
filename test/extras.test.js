"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { EventEmitter } = require("events");
const { parse, pick, createSummarizer } = require("../src/summarize");
const { preview } = require("../src/voice-preview");

test("summary: JSON with mood is parsed; frustrated is flagged; junk is safe", () => {
  const r = parse('{"summary":"Stuck on Locations.","mood":"Frustrated","mood_reason":"could not save","needs_attention":false,"topics":["Locations","x"]}');
  assert.equal(r.mood, "frustrated");
  assert.equal(r.needsAttention, true);
  assert.deepEqual(r.topics, ["Locations", "x"]);
  assert.equal(parse('Sure! {"summary":"ok","mood":"happy"} done').mood, "happy");
  assert.deepEqual(parse("Just plain text"), { summary: "Just plain text" });
  assert.equal(parse('{"summary":"a","mood":"angry"}').mood, null);
  assert.equal(parse(""), null);
});

test("summary: model choice (OpenAI first, xAI otherwise, off turns it off)", () => {
  assert.equal(pick({ openaiKey: "o", xaiKey: "x", xaiBase: "https://api.x.ai" }).model, "gpt-4o-mini");
  assert.equal(pick({ xaiKey: "x", xaiBase: "https://api.x.ai" }).model, "grok-3-mini");
  assert.equal(pick({ model: "off", openaiKey: "o" }), null);
  assert.equal(pick({ model: "grok-4", openaiKey: "o", xaiKey: "x", xaiBase: "b" }).url, "b/v1/chat/completions");
  assert.equal(pick({}), null);
});

test("summary: calls the model and returns summary + mood", async () => {
  let sent;
  const fetchImpl = async (url, o) => { sent = { url, body: JSON.parse(o.body) }; return { ok: true, json: async () => ({ choices: [{ message: { content: '{"summary":"Added staff.","mood":"happy","topics":["Staff"]}' } }] }) }; };
  const s = createSummarizer({ openaiKey: "o", fetchImpl });
  const r = await s([{ role: "user", content: "add staff" }, { role: "assistant", content: "done" }]);
  assert.equal(sent.body.model, "gpt-4o-mini");
  assert.deepEqual(sent.body.response_format, { type: "json_object" });
  assert.equal(r.summary, "Added staff.");
  assert.equal(r.mood, "happy");
  assert.equal(await s([{ role: "user", content: "hi" }]), null);
});

function fakeWs(script) {
  const ws = new EventEmitter();
  ws.sent = [];
  ws.close = () => {};
  ws.send = (t) => { const m = JSON.parse(t); ws.sent.push(m); script(m, ws); };
  setTimeout(() => ws.emit("open"), 5);
  return ws;
}

test("voice preview: reads one line and returns a WAV; cached afterwards", async () => {
  let opened = 0;
  const openUpstream = async () => { opened++; return fakeWs((m, ws) => {
    if (m.type === "session.update") setTimeout(() => ws.emit("message", JSON.stringify({ type: "session.updated" })), 2);
    if (m.type === "response.create") setTimeout(() => {
      ws.emit("message", JSON.stringify({ type: "response.output_audio.delta", delta: Buffer.alloc(4800).toString("base64") }));
      ws.emit("message", JSON.stringify({ type: "response.done" }));
    }, 2);
  }); };
  const a = await preview({ provider: "grok", voice: "eve", openUpstream, settings: {} });
  assert.equal(a.slice(0, 4).toString(), "RIFF");
  assert.equal(a.length, 44 + 4800);
  await preview({ provider: "grok", voice: "eve", openUpstream, settings: {} });
  assert.equal(opened, 1, "second time comes from the cache");
});

test("voice preview: provider error is reported", async () => {
  const openUpstream = async () => fakeWs((m, ws) => {
    if (m.type === "session.update") setTimeout(() => ws.emit("message", JSON.stringify({ type: "error", error: { message: "unknown voice" } })), 2);
  });
  await assert.rejects(preview({ provider: "openai", voice: "nope", openUpstream, settings: {} }), /unknown voice/);
});

test("token extras: first name, school name and onboarding status reach Nicky's instructions", () => {
  const { build } = require("../src/instructions");
  const { globalSettings } = require("../src/config");
  const txt = build({ promptTemplate: "Talking to {{admin_name}} from {{school_name}}. {{account_status}} Progress: {{onboarding_progress}}", settings: globalSettings(),
    identity: { sub: "u1", schoolId: "s1", username: "x", level: "new", firstName: "Maria", schoolName: "Core Driving School", onboarding: "Training #2 in progress" }, page: null, pages: [], history: null });
  assert.match(txt, /Talking to Maria from Core Driving School/);
  assert.match(txt, /Progress: Training #2 in progress/);
  assert.match(txt, /Onboarding status from the CRM: Training #2 in progress/);
});

test("login: a second CRM key only works for its own issuer", () => {
  const crypto = require("crypto");
  const { createVerifier } = require("../src/jwt");
  const mk = () => crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const a = mk(), b = mk();
  const pem = (k) => k.publicKey.export({ type: "spki", format: "pem" });
  const sign = (k, claims) => {
    const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const head = enc({ alg: "RS256", typ: "JWT" }) + "." + enc(claims);
    return head + "." + crypto.sign("RSA-SHA256", Buffer.from(head), k.privateKey).toString("base64url");
  };
  const now = Math.floor(Date.now() / 1000);
  const c = (iss) => ({ iss, aud: "chat-agent", sub: "u", schoolId: "s", iat: now, exp: now + 300 });
  const v = createVerifier({ publicKeyPem: pem(a), issuer: "demo", audience: "chat-agent", extraKeys: [{ issuer: "dss-staging", pem: pem(b) }] });
  assert.equal(v(sign(a, c("demo"))).sub, "u");
  assert.equal(v(sign(b, c("dss-staging"))).sub, "u");
  assert.throws(() => v(sign(b, c("demo"))), /bad_signature/);
  assert.throws(() => v(sign(a, c("dss-staging"))), /bad_signature/);
  assert.throws(() => v(sign(b, c("other"))), /bad_signature/);
});

test("kb media: upload into a folder, list, serve with range, delete; bad names refused", async () => {
  const fs = require("fs"), os = require("os"), path = require("path");
  const m = require("../src/kb-media");
  const kb = fs.mkdtempSync(path.join(os.tmpdir(), "kbm-"));
  const a = m.save(kb, "Account Management", "My Screen 1.PNG", Buffer.from("png-bytes"));
  assert.equal(a.url, "/kb-media/Account-Management/my-screen-1.png");
  assert.equal(m.save(kb, "Account Management", "My Screen 1.PNG", Buffer.from("x")).name, "my-screen-1-2.png", "never overwrites");
  const v = m.save(kb, "Account Management", "intro.mp4", Buffer.alloc(1000, 7));
  assert.equal(v.kind, "video");
  assert.throws(() => m.save(kb, "", "hack.exe", Buffer.from("x")), /Only pictures/);
  assert.equal(m.list(kb, "Account Management").length, 3);
  const call = (url, headers = {}) => new Promise((resolve) => {
    const chunks = [];
    const res = new (require("stream").Writable)({ write(c, _e, cb) { chunks.push(c); cb(); } });
    res.writeHead = (s, h) => { res.s = s; res.h = h; };
    const origEnd = res.end.bind(res);
    res.end = (b) => { if (b) chunks.push(Buffer.from(b)); origEnd(); };
    res.on("finish", () => resolve({ s: res.s, h: res.h, body: Buffer.concat(chunks) }));
    if (!m.serve({ method: "GET", headers }, res, kb, url)) resolve({ s: "unhandled" });
  });
  const r1 = await call(a.url);
  assert.equal(r1.s, 200); assert.equal(r1.h["Content-Type"], "image/png"); assert.equal(r1.body.toString(), "png-bytes");
  const r2 = await call(v.url, { range: "bytes=10-19" });
  assert.equal(r2.s, 206); assert.equal(r2.body.length, 10); assert.equal(r2.h["Content-Range"], "bytes 10-19/1000");
  assert.equal((await call("/kb-media/../x.png")).s, "unhandled");
  assert.equal((await call("/kb-media/Account-Management/../../etc.png")).s, "unhandled");
  assert.equal(m.remove(kb, "Account Management", "intro.mp4"), true);
  assert.equal(m.list(kb, "Account Management").length, 2);
  // a guide linking to them gets the right cards
  const { createKB } = require("../src/kb");
  fs.writeFileSync(path.join(kb, "g.md"), "# Locations\n\n![Map](/kb-media/Account-Management/my-screen-1.png)\n[Walkthrough](/kb-media/Account-Management/intro.mp4)\n[Form](/kb-media/form.pdf)\n");
  const d = createKB({ dir: kb }).docs()[0];
  assert.deepEqual(d.media.map((x) => x.type + (x.file ? "-file" : "")), ["image", "video-file", "article"]);
});

test("alert: a frustrated admin posts one message to the team webhook (Slack-style text)", async () => {
  const { Session } = require("../src/session");
  let sent = null;
  const fake = { id: "s1", convId: "c1", settings: { alertWebhook: "https://hooks.example.com/x" }, identity: { firstName: "Maria", schoolId: "42", sub: "u9" },
    d: { fetchImpl: async (url, o) => { sent = { url, body: JSON.parse(o.body) }; return { status: 200 }; } } };
  await Session.prototype.alertTeam.call(fake, { summary: "Stuck on Locations.", mood: "frustrated", moodReason: "It would not save." }, 300);
  assert.equal(sent.url, "https://hooks.example.com/x");
  assert.match(sent.body.text, /Maria \(school 42\) seems frustrated\. It would not save\. Summary: Stuck on Locations\./);
  assert.equal(sent.body.minutes, 5);
  sent = null;
  await Session.prototype.alertTeam.call({ ...fake, settings: { alertWebhook: "" } }, { summary: "x" }, 1);
  assert.equal(sent, null, "no webhook set = nothing sent");
});

test("documents: Word becomes a Markdown guide; txt gets a title; other files refused", () => {
  const { toGuide } = require("../src/kb-docs");
  const g = toGuide("Add Location.docx", require("fs").readFileSync(require("path").join(__dirname, "fixtures-add-location.docx")));
  assert.equal(g.name, "add-location.md");
  assert.match(g.text, /^# Adding a Location/);
  assert.match(g.text, /## Steps/);
  assert.match(g.text, /- Click Add New/);
  assert.match(g.text, /\| Name \| Office name \|/);
  assert.equal(toGuide("Fees FAQ.txt", Buffer.from("Late fees are set under Fees.")).text, "# Fees FAQ\n\nLate fees are set under Fees.\n");
  assert.throws(() => toGuide("x.exe", Buffer.from("x")), /Documents/);
  assert.throws(() => toGuide("bad.docx", Buffer.from("not a zip")), /zip/);
});

test("training progress: steps come from the prompt; the bar follows the profile", () => {
  const { trainingSteps, progressOf } = require("../src/builtin-tools");
  const steps = trainingSteps("| T1-01 Welcome & agenda | x |\n| T1-02 Structure | y |\nT1-03 Portals: say this\n| T2-01 Fees | z |\n| T1-01 Welcome & agenda | again |");
  assert.deepEqual(steps.map((s) => s.id), ["T1-01", "T1-02", "T1-03", "T2-01"]);
  assert.deepEqual(progressOf(steps, { steps_completed: ["T1-01"] }), { training: 1, done: 1, total: 3, next: "Structure", started: true });
  assert.equal(progressOf(steps, {}).started, false);
  assert.deepEqual(progressOf(steps, { trainings_completed: ["Training #1"] }), { training: 2, done: 0, total: 1, next: "Fees", started: true });
  assert.equal(progressOf([], { steps_completed: ["T1-01"] }), null);
});
