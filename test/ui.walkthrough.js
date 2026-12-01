"use strict";
// Browser walkthrough of the widget against scripts/dev-harness.js (fake xAI).
//   node scripts/dev-harness.js &   then   node test/ui.walkthrough.js [screenshotDir]
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUT = process.argv[2] || path.join(__dirname, "..", "dev", "shots");
fs.mkdirSync(OUT, { recursive: true });
const CRM = "http://localhost:4100";
const AGENT_ORIGIN = process.env.AGENT_URL || "http://127.0.0.1:4000";
const results = [];
const check = (name, ok, extra) => { results.push({ name, ok: !!ok }); console.log((ok ? "PASS " : "FAIL ") + name + (extra ? "  " + extra : "")); };

(async () => {
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 820 }, ignoreHTTPSErrors: true });
  await ctx.grantPermissions(["microphone"], { origin: AGENT_ORIGIN });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto(CRM + "/admin/dashboard");
  const fab = page.locator("button.fab");
  await fab.waitFor();
  await page.screenshot({ path: path.join(OUT, "1-closed.png") });
  check("launcher button is shown", await fab.isVisible());

  await fab.click();
  const frame = page.frameLocator('iframe[title="Nicky help assistant"]');
  await frame.locator("#btnTalk").waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, "2-open-welcome.png") });
  check("welcome screen with suggestions", (await frame.locator(".chip").count()) === 3);

  const ask = async (text, expect, timeout = 6000) => {
    await frame.locator("#input").fill(text);
    await frame.locator("#input").press("Enter");
    const bot = frame.locator(".msg.bot", { hasText: expect }).last();
    await bot.waitFor({ timeout });
    // wait until the answer has finished streaming in
    let prev = "", same = 0;
    for (let i = 0; i < 40 && same < 3; i++) { await page.waitForTimeout(100); const t = (await bot.textContent()) || ""; same = t === prev ? same + 1 : 0; prev = t; }
    return prev;
  };

  const seen = await ask("What do you see on my screen?", "I can see");
  check("scan_page reads the CRM screen through the embed script", /Dashboard/.test(seen), JSON.stringify(seen.slice(0, 90)));
  const scanText = await page.evaluate(() => { const w = window; return document.title; });
  check("student rows are NOT sent by default", !/Jane Private/.test(seen));

  await ask("Show me the help video", "help guide says");
  const vids = await frame.locator(".card .vid iframe").count();
  const arts = await frame.locator("a.card").count();
  check("get_page_help shows the video and article cards", vids === 1 && arts === 1, "videos=" + vids + " articles=" + arts);
  check("video uses the Vimeo player", /player\.vimeo\.com\/video\/76979871/.test(await frame.locator(".card .vid iframe").getAttribute("src")));
  await page.screenshot({ path: path.join(OUT, "3-cards.png") });

  await ask("How do I add a student?", "help guide says");
  check("search_site answers from the help guides", true);

  // clicking the page keeps Nicky open (only her minimise button closes her)
  await page.mouse.click(400, 400);
  await page.waitForTimeout(350);
  const stillOpen = await page.locator(".panel").evaluate((e) => getComputedStyle(e).visibility !== "hidden");
  check("clicking the page keeps Nicky open", stillOpen);
  check("live dot shows while the chat is running", await page.locator(".wrap.live").count() === 1);
  // drag the window by its header: it moves and remembers the spot
  const box0 = await page.locator(".panel").boundingBox();
  const head = await frame.locator(".who").boundingBox();
  await page.mouse.move(head.x + 20, head.y + 10); await page.mouse.down();
  await page.mouse.move(head.x - 280, head.y - 40, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(300);
  const box1 = await page.locator(".panel").boundingBox();
  check("the window can be dragged around the screen", box1.x < box0.x - 200, Math.round(box0.x) + " -> " + Math.round(box1.x));
  const saved = await page.evaluate(() => { try { return localStorage.getItem("nicky-pos"); } catch (_) { return null; } });
  check("...and remembers where it was put", !!saved);
  await frame.locator(".who").dblclick(); await page.waitForTimeout(300);
  const box2 = await page.locator(".panel").boundingBox();
  check("double-click on the header puts it back", Math.abs(box2.x - box0.x) < 3);

  // history sheet
  await frame.locator("#btnHistory").click();
  await frame.locator("details.conv").first().waitFor({ timeout: 5000 });
  await page.screenshot({ path: path.join(OUT, "4-history.png") });
  check("previous chats are listed", (await frame.locator("details.conv").count()) >= 1);
  await frame.locator("#btnBack").click();

  // voice with a fake microphone
  await frame.locator("#btnMic").click();
  await frame.locator("#voicebar:not([hidden])").waitFor({ timeout: 5000 });
  await page.waitForTimeout(800);
  const status = await frame.locator("#statusText").textContent();
  check("microphone starts and the voice bar shows", /Listening|Speaking/.test(status), status);
  await page.screenshot({ path: path.join(OUT, "5-voice.png") });
  await frame.locator("#btnMute").click();
  check("mic can be muted", (await frame.locator("#btnMute").getAttribute("aria-pressed")) === "true");
  await frame.locator("#btnMute").click();
  await frame.locator("#btnMic").click();

  // open_page reloads the site; the chat comes back
  await ask("Please open the students page", "Done", 6000);
  await page.waitForURL("**/admin/students", { timeout: 8000 });
  const frame2 = page.frameLocator('iframe[title="Nicky help assistant"]');
  await frame2.locator(".divider").first().waitFor({ timeout: 8000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, "6-after-navigation.png") });
  check("after open_page the chat reopens with the earlier messages", (await frame2.locator(".msg.old").count()) > 0);
  const seen2 = await (async () => {
    await frame2.locator("#input").fill("What do you see on this page?");
    await frame2.locator("#input").press("Enter");
    const b = frame2.locator(".msg.bot", { hasText: "I can see" }).last();
    await b.waitFor({ timeout: 6000 });
    return b.textContent();
  })();
  check("typed field values are NOT sent by default", !/secret typed value/.test(seen2));

  // What a real admin does: click a menu link in the CRM in the middle of a (voice) chat.
  await frame2.locator("#btnMic").click();
  await frame2.locator("#voicebar:not([hidden])").waitFor({ timeout: 5000 });
  await page.click("nav.side a[href='/admin/dashboard']");
  await page.waitForURL("**/admin/dashboard");
  const frame3 = page.frameLocator('iframe[title="Nicky help assistant"]');
  await frame3.locator(".msg.old").first().waitFor({ timeout: 8000 });
  await page.waitForFunction(() => document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(".wrap.open.live"), null, { timeout: 8000 });
  check("clicking a CRM menu link mid-chat: the chat reopens and carries on", (await frame3.locator(".msg.old").count()) > 0);
  await frame3.locator("#input").fill("What do you see on my screen?");
  await frame3.locator("#input").press("Enter");
  await frame3.locator(".msg.bot", { hasText: "Dashboard" }).last().waitFor({ timeout: 6000 });
  check("Nicky knows the new page after the menu click", true);
  await frame3.locator("#voicebar:not([hidden])").waitFor({ timeout: 6000 });
  check("the microphone comes back on by itself after the page change", true);
  await frame3.locator("#btnMic").click();
  const frame2b = frame3;

  // delete my history
  await frame2.locator("#btnHistory").click();
  await frame2.locator("#btnDelete").click();
  await frame2.locator("#btnConfirmDelete").click();
  await frame2.locator(".empty", { hasText: "No previous chats" }).waitFor({ timeout: 5000 });
  check("delete my history empties the list", true);
  await frame2.locator("#btnBack").click();

  // end chat
  await frame2.locator("#btnMic").click();
  await frame2.locator("#btnEnd").waitFor();
  await frame2.locator("#btnEnd").click();
  await frame2.locator(".sys", { hasText: "Chat ended" }).waitFor({ timeout: 5000 });
  check("End button ends the chat", true);

  // mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
  const mp = await m.newPage();
  await mp.goto(CRM + "/admin/dashboard");
  await mp.locator("button.fab").click();
  const mf = mp.frameLocator('iframe[title="Nicky help assistant"]');
  await mf.locator("#btnTalk").waitFor();
  await mp.waitForTimeout(400);
  await mp.screenshot({ path: path.join(OUT, "7-mobile.png") });
  const box = await mp.locator(".panel").boundingBox();
  check("mobile: floating card, not full screen", box && box.x >= 9 && box.width <= 372 && box.height < 844 * 0.8, JSON.stringify(box));

  // dark mode
  const d = await browser.newContext({ viewport: { width: 1366, height: 820 }, colorScheme: "dark", ignoreHTTPSErrors: true });
  const dp = await d.newPage();
  await dp.goto(CRM + "/admin/dashboard");
  await dp.locator("button.fab").click();
  await dp.frameLocator('iframe[title="Nicky help assistant"]').locator("#btnTalk").waitFor();
  await dp.waitForTimeout(400);
  await dp.screenshot({ path: path.join(OUT, "8-dark.png") });

  const real = errors.filter((e) => !/vimeo|player|Failed to load resource|ERR_|net::/i.test(e));
  check("no script errors", real.length === 0, real.slice(0, 3).join(" | "));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed. Screenshots: " + OUT);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("WALKTHROUGH ERROR:", e.message); process.exit(1); });
