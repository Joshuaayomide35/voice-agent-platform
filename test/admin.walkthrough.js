"use strict";
// Browser walkthrough of the settings page (temporary config copy, fake xAI).
//   node test/admin.walkthrough.js [screenshotDir]      (DATABASE_URL optional, for the usage chart)
const fs = require("fs");
const os = require("os");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const OUT = process.argv[2] || path.join(ROOT, "dev", "shots");
fs.mkdirSync(OUT, { recursive: true });

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "nicky-adminui-"));
const cfg = path.join(tmp, "config");
fs.cpSync(path.join(ROOT, "config"), cfg, { recursive: true, filter: (s) => !s.includes("backups") });
process.env.SETTINGS_FILE = path.join(cfg, "settings.json");
process.env.PROMPT_FILE = path.join(cfg, "prompt.txt");
process.env.TOOLS_FILE = path.join(cfg, "tools.json");
process.env.KB_DIR = path.join(cfg, "kb");
process.env.ENV_FILE = path.join(tmp, "none.env");
process.env.ADMIN_COOKIE_SECURE = "0"; // plain http in this test

const crypto = require("crypto");
const { chromium } = require("playwright");
const { WebSocketServer, WebSocket } = require("ws");
const { createService } = require("../src/server");
const { createHistory } = require("../src/history");
const voices = require("../src/voices");

const results = [];
const check = (name, ok, extra) => { results.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (extra ? "  " + extra : "")); };

(async () => {
  voices._setCacheForTests(["ara", "carina", "eve", "leo", "rex", "sal"]);
  const mock = new WebSocketServer({ port: 0 });
  mock.on("connection", (ws) => ws.on("message", (b) => {
    const m = JSON.parse(b.toString());
    const send = (o) => ws.send(JSON.stringify(o));
    if (m.type === "session.update" && /voice sample/.test(JSON.stringify(m))) send({ type: "session.updated" });
    if (m.type === "response.create") {
      send({ type: "response.created", response: { id: "r" + Date.now() } });
      send({ type: "response.output_audio.delta", delta: Buffer.alloc(9600).toString("base64") });
      send({ type: "response.output_audio_transcript.delta", delta: m.response ? "Hi, I'm Nicky. How can I help?" : "This is a test answer from the fake xAI." });
      send({ type: "response.done" });
    }
  }));
  const history = process.env.DATABASE_URL ? createHistory({ connectionString: process.env.DATABASE_URL }) : null;
  if (history) {
    const c1 = await history.startConversation({ schoolId: "school-42", userId: "maria" });
    await history.addMessage({ conversationId: c1, schoolId: "school-42", userId: "maria", role: "user", content: "It won't save the location, this is so annoying" });
    await history.addMessage({ conversationId: c1, schoolId: "school-42", userId: "maria", role: "assistant", content: "I hear you. Let's check the required fields together." });
    await history.setSummary({ conversationId: c1, schoolId: "school-42", userId: "maria", summary: "Tried to add a second location but it would not save.", mood: "frustrated", moodReason: "Location kept failing to save.", topics: ["Locations"] });
    for (let i = 0; i < 12; i++) for (let k = 0; k < (i % 4) + 1; k++) await history.recordUsage({ schoolId: k % 2 ? "school-17" : "school-42", seconds: 60 + i * 30 }).catch(() => {});
  }
  const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
  const svc = createService({
    publicKeyPem: pub, history, summarize: null, purgeOnStart: false,
    env: { xaiKey: "fake", adminForTests: { user: "anatolij", password: "correct horse battery" } },
    openUpstream: () => new WebSocket("ws://127.0.0.1:" + mock.address().port),
  });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;

  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 860 } })).newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("response", (r) => { if (r.status() >= 500) console.log("HTTP", r.status(), r.url()); });

  await page.goto(base + "/admin/");
  await page.locator("#lUser").waitFor();
  await page.fill("#lUser", "anatolij");
  await page.fill("#lPass", "wrong password");
  await page.click("#loginForm button");
  await page.locator("#lErr", { hasText: "Wrong" }).waitFor();
  check("wrong password shows a clear message", true);
  await page.fill("#lPass", "correct horse battery");
  await page.click("#loginForm button");
  await page.locator(".hero").first().waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, "admin-1-overview.png"), fullPage: true });
  check("overview shows status" + (history ? " and usage" : ""), (await page.locator(".check").count()) >= 5 && (await page.locator(".pill").count()) >= 4);

  // Every section opens and shows something, with no errors.
  const opened = [];
  for (const sec of ["assistant", "memory", "look", "contacts", "prompt", "kb", "schools", "security", "conversations", "profiles", "test", "overview"]) {
    await page.click("nav button[data-s=" + sec + "]");
    await page.waitForTimeout(500);
    const n = await page.locator("#content .card, #content .hero, #content .kbwrap").count();
    opened.push(sec + ":" + n);
    await page.screenshot({ path: path.join(OUT, "admin-sec-" + sec + ".png"), fullPage: true });
  }
  check("every settings section opens with content", opened.every((x) => !x.endsWith(":0")), opened.join(" "));
  await page.click("nav button[data-s=assistant]");
  await page.locator("#f_voice").waitFor();
  const opts = await page.locator("#f_voice option").allTextContents();
  check("voice is a dropdown with the xAI voices", opts.includes("Carina") && opts.includes("Eve"), opts.join(","));
  const [pr] = await Promise.all([page.waitForResponse((r) => r.url().endsWith("/voice-preview")), page.locator(".voice-pick .listen").first().click()]);
  check("Listen plays a voice sample", pr.status() === 200 && (pr.headers()["content-type"] || "").includes("audio/wav"), String(pr.status()));
  check("OpenAI voice also has a Listen button", (await page.locator(".voice-pick .listen").count()) === 2);
  await page.selectOption("#f_voice", "ara");
  await page.fill("#f_silenceSeconds", "25");
  check("unsaved changes bar appears", await page.locator("#savebar").isVisible());
  await page.screenshot({ path: path.join(OUT, "admin-2-assistant.png"), fullPage: true });
  await page.click("#save");
  await page.locator("#toast.show", { hasText: /aved/ }).waitFor();
  const saved = JSON.parse(fs.readFileSync(process.env.SETTINGS_FILE, "utf8"));
  check("settings saved to the file", saved.voice === "ara" && saved.silenceSeconds === 25);
  if (history) {
    await page.click("nav button[data-s=conversations]");
    await page.locator(".conv.flag").first().waitFor({ timeout: 5000 });
    check("conversations show summary, mood and a needs-attention flag", /frustrated/i.test(await page.locator(".conv.flag").first().innerText()));
    await page.locator(".conv.flag").first().locator("button", { hasText: "Show full chat" }).click();
    await page.locator(".conv .log", { hasText: "so annoying" }).waitFor();
    check("full chat opens", true);
    await page.screenshot({ path: path.join(OUT, "admin-conversations.png"), fullPage: true });
    await page.locator(".conv.flag").first().locator("button", { hasText: "Mark as handled" }).click();
    await page.waitForTimeout(600);
    check("mark as handled clears the flag", (await page.locator(".conv.flag").count()) === 0);
    await page.click("nav button[data-s=assistant]");
  }
  check("save bar hides after saving", !(await page.locator("#savebar").isVisible()));

  await page.click("nav button[data-s=security]");
  await page.locator("textarea[aria-label='Allowed websites']").fill("not-a-website");
  await page.click("#save");
  await page.locator(".problems").first().waitFor();
  check("invalid input is explained, not saved", /Not a website address/.test(await page.locator(".problems").first().textContent()));
  await page.click("#discard");

  await page.click("nav button[data-s=prompt]");
  await page.locator("textarea.code").waitFor();
  await page.screenshot({ path: path.join(OUT, "admin-3-prompt.png") });
  await page.locator("textarea.code").press("End");
  await page.locator(".chip", { hasText: "{{support_contact}}" }).click();
  await page.click("text=Save prompt");
  await page.locator("#toast.show").waitFor();
  check("prompt saved with an inserted placeholder", fs.readFileSync(process.env.PROMPT_FILE, "utf8").includes("{{support_contact}}"));

  await page.click("nav button[data-s=kb]");
  await page.locator(".kbwrap").waitFor();
  check("knowledge base shows folders on the left", (await page.locator(".kbside .kbitem").count()) >= 1);
  await page.screenshot({ path: path.join(OUT, "admin-4-kb.png") });
  // + -> Add Knowledge Base pop-up with a Word file, a picture and a text with a picture
  await page.click("button[aria-label='Add knowledge base']");
  const modal = page.locator(".modal");
  await modal.locator("input[aria-label='Knowledge Base Name']").fill("Scheduling");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  await modal.locator(".addwrap > button").click();
  check("Add menu has Upload files and Add text only", (await modal.locator(".addmenu button").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()).join("|") === "⬆ Upload files Up to 50MB|T Add text");
  await modal.locator(".addwrap input[type=file]").setInputFiles([
    { name: "Add Location.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: fs.readFileSync(path.join(__dirname, "fixtures-add-location.docx")) },
    { name: "Time Slots Screen.png", mimeType: "image/png", buffer: png }]);
  if (await modal.locator(".addmenu").isHidden()) await modal.locator(".addwrap > button").click();
  await modal.locator(".addmenu button", { hasText: "Add text" }).click();
  await modal.locator("input[aria-label='Text title']").fill("Booking a lesson");
  await modal.locator("textarea[aria-label='Text']").fill("Open Scheduling, then Manage Time Slots, and pick a free slot.");
  await modal.locator(".textform input[type=file]").setInputFiles({ name: "slot.png", mimeType: "image/png", buffer: png });
  await modal.locator(".textform button", { hasText: /^Add$/ }).click();
  check("pop-up lists the 3 items", (await modal.locator(".pending > .pitem").count()) === 3);
  await page.screenshot({ path: path.join(OUT, "admin-4b-add-kb.png") });
  await modal.locator("button", { hasText: /^Save$/ }).click();
  await page.locator(".kbmainhead h2", { hasText: "Scheduling" }).waitFor();
  const K = path.join(cfg, "kb");
  check("Word file became a guide Nicky can read", /# Adding a Location[\s\S]*Click Add New[\s\S]*\| Name \| Office name \|/.test(fs.readFileSync(path.join(K, "Scheduling", "add-location.md"), "utf8")));
  check("picture stored in the folder", fs.existsSync(path.join(K, "img", "Scheduling", "time-slots-screen.png")));
  const txt = fs.readFileSync(path.join(K, "Scheduling", "booking-a-lesson.md"), "utf8");
  check("text saved with its picture", /^# Booking a lesson/.test(txt) && /!\[slot\]\(\/kb-media\/Scheduling\/slot\.png\)/.test(txt));
  await page.locator(".kbrow.file img").first().waitFor();
  check("files show as pictures, not text", await page.locator(".kbrow.file img").first().evaluate((i) => i.complete && i.naturalWidth > 0));
  await page.screenshot({ path: path.join(OUT, "admin-5-kb-folder.png") });
  // open the text guide: picture shows as a preview, text has no image code
  await page.locator(".kbrow", { hasText: "Booking a lesson" }).click();
  await page.locator(".attgrid .att img").waitFor();
  check("guide editor shows the picture as a preview", !(await page.locator("textarea[aria-label='Guide text']").inputValue()).includes("kb-media"));
  await page.screenshot({ path: path.join(OUT, "admin-5b-guide.png") });
  await page.locator("textarea[aria-label='Guide text']").fill("# Booking a lesson\n\nOpen Scheduling, then Manage Time Slots.");
  await page.click("text=Save guide");
  await page.locator(".kbmainhead h2", { hasText: "Scheduling" }).waitFor();
  check("saving keeps the picture", /slot\.png/.test(fs.readFileSync(path.join(K, "Scheduling", "booking-a-lesson.md"), "utf8")));
  // + Add -> Add text inside the folder
  await page.locator(".kbmainhead .addwrap > button").click();
  await page.locator(".kbmainhead .addmenu button", { hasText: "Add text" }).click();
  await page.fill("input[aria-label='Title']", "Adding a new student");
  await page.fill("textarea[aria-label='Guide text']", "Open Students and click Add student.");
  await page.click("text=Save guide");
  await page.locator(".kbrow", { hasText: "Adding a new student" }).waitFor();
  check("new text guide created in the folder", fs.existsSync(path.join(K, "Scheduling", "adding-a-new-student.md")));

  await page.click("nav button[data-s=test]");
  await page.click("text=Open test chat");
  const frame = page.frameLocator('iframe[title="Nicky help assistant"]');
  await frame.locator("#input").waitFor();
  await frame.locator("#input").fill("Hello Nicky");
  await frame.locator("#input").press("Enter");
  await frame.locator(".msg.bot", { hasText: "test answer" }).waitFor({ timeout: 8000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, "admin-6-try-nicky.png") });
  check("test chat works inside the settings page", true);
  const fabBg = await page.locator("button.fab").evaluate((e) => getComputedStyle(e).backgroundColor);
  check("chat button is styled even under the strict CSP", fabBg !== "rgba(0, 0, 0, 0)" && fabBg !== "rgb(239, 239, 239)", fabBg);

  const mob = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await mob.goto(base + "/admin/");
  await mob.fill("#lUser", "anatolij"); await mob.fill("#lPass", "correct horse battery"); await mob.click("#loginForm button");
  await mob.locator(".hero").first().waitFor();
  await mob.screenshot({ path: path.join(OUT, "admin-7-mobile.png") });

  // 401 (wrong password) and 400 (the invalid address) are expected answers in this walkthrough.
  const real = errors.filter((e) => !/Failed to load resource: the server responded with a status of (400|401)/.test(e));
  check("no script or CSP errors", real.length === 0, real.slice(0, 3).join(" | "));
  await browser.close(); await svc.close(); mock.close(); if (history) await history.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  const failed = results.filter((x) => !x).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed. Screenshots: " + OUT);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("WALKTHROUGH ERROR:", e.message); process.exit(1); });
