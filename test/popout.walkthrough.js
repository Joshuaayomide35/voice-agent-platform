"use strict";
// Browser walkthrough of the pop-out window and in-page page changes (fake xAI).
//   node scripts/dev-harness.js &   then   node test/popout.walkthrough.js [screenshotDir]
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUT = process.argv[2] || path.join(__dirname, "..", "dev", "shots");
fs.mkdirSync(OUT, { recursive: true });
const CRM = "http://localhost:4100";
const AGENT_ORIGIN = process.env.AGENT_URL || "http://127.0.0.1:4000";
const results = [];
const check = (name, ok, extra) => { results.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (extra ? "  " + extra : "")); };
const shadow = (page, sel) => page.evaluate((s) => !!document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(s), sel);

async function askIn(frameOrPage, page, text, expect, timeout = 8000) {
  const before = await frameOrPage.locator(".msg.bot").count();
  await frameOrPage.locator("#input").fill(text);
  await frameOrPage.locator("#input").press("Enter");
  const bot = frameOrPage.locator(".msg.bot", { hasText: expect }).last();
  await bot.waitFor({ timeout });
  let prev = "", same = 0;
  for (let i = 0; i < 40 && same < 3; i++) { await page.waitForTimeout(100); const t = (await bot.textContent()) || ""; same = t === prev ? same + 1 : 0; prev = t; }
  return { text: prev, newCount: (await frameOrPage.locator(".msg.bot").count()) - before };
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 820 }, ignoreHTTPSErrors: true });
  await ctx.grantPermissions(["microphone"], { origin: AGENT_ORIGIN });
  const page = await ctx.newPage();
  const errors = [];
  const watch = (p) => { p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); }); };
  watch(page);

  // ---------- 1. In-page: Nicky finishes her sentence before opening a page ----------
  await page.goto(CRM + "/admin/dashboard");
  await page.locator("button.fab").click();
  const frame = page.frameLocator('iframe[title="Nicky help assistant"]');
  await frame.locator("#input").waitFor();
  await page.waitForTimeout(800);
  await askIn(frame, page, "Hello Nicky", "Sure");
  await frame.locator("#input").fill("Please open the students page");
  await frame.locator("#input").press("Enter");
  await page.waitForURL("**/admin/students", { timeout: 15000 });
  await frame.locator(".msg.old").first().waitFor({ timeout: 10000 });
  const oldTexts = (await frame.locator(".msg.old").allTextContents()).join(" | ");
  check("open_page waits until Nicky has finished her sentence", /Done, I've opened Students for you\./.test(oldTexts), oldTexts.slice(-80));

  // ---------- 2. Pop out ----------
  await frame.locator("#btnMic").click();
  await frame.locator("#voicebar:not([hidden])").waitFor({ timeout: 5000 });
  const [popup] = await Promise.all([ctx.waitForEvent("page"), frame.locator("#btnPop").click()]);
  watch(popup);
  await popup.waitForLoadState();
  await popup.locator("#btnTalk").waitFor();
  await page.waitForTimeout(800);
  check("pop-out opens Nicky in her own window", /popout=1/.test(popup.url()));
  check("the in-page panel closes and the button shows she is popped out", (await shadow(page, ".wrap.popped")) && !(await shadow(page, ".wrap.open")));
  check("pop-out offers to continue talking (one click unlocks sound and mic)", /Continue talking/.test(await popup.locator("#btnTalk").textContent()));
  await popup.locator("#btnTalk").click();
  await popup.locator(".msg.old").first().waitFor({ timeout: 8000 });
  check("pop-out shows the earlier messages", (await popup.locator(".msg.old").count()) > 0);
  await popup.locator("#voicebar:not([hidden])").waitFor({ timeout: 8000 });
  check("pop-out: microphone is on", true);
  await popup.setViewportSize({ width: 420, height: 720 });
  await popup.screenshot({ path: path.join(OUT, "popout-1.png") });

  const r1 = await askIn(popup, popup, "What do you see on my screen?", "I can see");
  check("pop-out reads the CRM screen", /Students/.test(r1.text), r1.text.slice(0, 70));

  // ---------- 3. The admin clicks a CRM menu link: Nicky's window keeps going ----------
  await page.click("nav.side a[href='/admin/dashboard']");
  await page.waitForURL("**/admin/dashboard");
  await page.waitForTimeout(2200); // the pop-out says hello to the new page
  check("pop-out stays connected while the CRM page changes", (await popup.locator("#app").getAttribute("data-state")) === "live");
  check("voice keeps running in the pop-out (mic still on)", !(await popup.locator("#voicebar").isHidden()));
  check("the CRM page does not open a second chat", !(await shadow(page, ".wrap.open")));
  const r2 = await askIn(popup, popup, "What do you see on my screen?", "I can see");
  check("pop-out knows the new CRM page", /Dashboard/.test(r2.text), r2.text.slice(0, 70));

  // ---------- 4. Nicky opens a page from the pop-out: CRM tab changes right away ----------
  await popup.locator("#input").fill("Please open the students page");
  await popup.locator("#input").press("Enter");
  await page.waitForURL("**/admin/students", { timeout: 8000 });
  await page.waitForTimeout(1800);
  check("open_page from the pop-out changes the CRM page and the chat continues", (await popup.locator("#app").getAttribute("data-state")) === "live");

  // ---------- 5. Dock back into the page ----------
  const closed = popup.waitForEvent("close");
  await popup.locator("#btnMin").click();
  await closed;
  await page.waitForFunction(() => document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(".wrap.open.live"), null, { timeout: 10000 });
  check("dock back: the pop-out closes and the chat continues in the page", !(await shadow(page, ".wrap.popped")));
  await page.screenshot({ path: path.join(OUT, "popout-2-docked.png") });

  // ---------- 6. Closing the pop-out window by hand ----------
  const [popup2] = await Promise.all([ctx.waitForEvent("page"), frame.locator("#btnPop").click()]);
  await popup2.waitForLoadState();
  await page.waitForTimeout(2000);
  await popup2.close();
  await page.waitForTimeout(2000);
  check("closing the pop-out by hand frees the button again", !(await shadow(page, ".wrap.popped")));
  await page.locator("button.fab").click();
  await page.waitForTimeout(500);
  check("the button then opens Nicky in the page as normal", await shadow(page, ".wrap.open"));

  check("no script errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed. Screenshots: " + OUT);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("WALKTHROUGH ERROR:", e.message.split("\n")[0]); process.exit(1); });
