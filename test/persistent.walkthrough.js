"use strict";
// Browser walkthrough of persistent mode: Nicky stays alive while CRM pages change (fake xAI).
//   NICKY_PERSISTENT=1 node scripts/dev-harness.js &   then   node test/persistent.walkthrough.js [screenshotDir]
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUT = process.argv[2] || path.join(__dirname, "..", "dev", "shots");
fs.mkdirSync(OUT, { recursive: true });
const CRM = "http://localhost:4100";
const AGENT_ORIGIN = process.env.AGENT_URL || "http://127.0.0.1:4000";
const results = [];
const check = (name, ok, extra) => { results.push(!!ok); console.log((ok ? "PASS " : "FAIL ") + name + (extra ? "  " + extra : "")); };

async function settle(page, loc) {
  let prev = "", same = 0;
  for (let i = 0; i < 40 && same < 3; i++) { await page.waitForTimeout(100); const t = (await loc.textContent()) || ""; same = t === prev ? same + 1 : 0; prev = t; }
  return prev;
}
async function ask(nicky, page, text, expect) {
  await nicky.locator("#input").fill(text);
  await nicky.locator("#input").press("Enter");
  const bot = nicky.locator(".msg.bot", { hasText: expect }).last();
  await bot.waitFor({ timeout: 8000 });
  return settle(page, bot);
}

(async () => {
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 820 } });
  await ctx.grantPermissions(["microphone"], { origin: AGENT_ORIGIN });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  let sockets = 0;
  page.on("websocket", (ws) => { if (ws.url().startsWith(AGENT_ORIGIN.replace(/^http/, "ws"))) sockets++; });

  await page.goto(CRM + "/admin/dashboard");
  const app = page.frameLocator("#nicky-app-frame");
  await app.locator("h1").waitFor({ timeout: 8000 });
  check("the CRM page shows inside the persistent frame", (await app.locator("h1").textContent()) === "Dashboard");
  check("the page title is kept", /Dashboard/.test(await page.title()));

  // Start a voice chat.
  await page.locator("button.fab").click();
  const nicky = page.frameLocator('iframe[title="Nicky help assistant"]');
  await nicky.locator("#input").waitFor();
  await page.waitForTimeout(800);
  await ask(nicky, page, "Hello Nicky", "Sure");
  await nicky.locator("#btnMic").click();
  await nicky.locator("#voicebar:not([hidden])").waitFor({ timeout: 5000 });
  const nickyFrame = page.frames().find((f) => f.url().startsWith(AGENT_ORIGIN + "/widget"));
  await nickyFrame.evaluate(() => { window.__stillHere = "yes"; });
  const socketsBefore = sockets;

  // The admin clicks a CRM menu link inside the page.
  await app.locator("nav.side a[href='/admin/students']").click();
  await app.locator("h1", { hasText: "Students" }).waitFor({ timeout: 8000 });
  await page.waitForTimeout(1500);
  check("menu click changes the CRM page", true);
  check("the address bar follows the page", page.url().endsWith("/admin/students"), page.url());
  check("the tab title follows the page", /Students/.test(await page.title()), await page.title());
  check("Nicky was NOT reloaded (same chat window)", (await nickyFrame.evaluate(() => window.__stillHere).catch(() => null)) === "yes");
  check("no new connection was opened (same call keeps going)", sockets === socketsBefore, "sockets " + socketsBefore + " -> " + sockets);
  check("voice is still on", (await nicky.locator("#app").getAttribute("data-state")) === "live" && !(await nicky.locator("#voicebar").isHidden()));
  // Clicking inside the CRM minimises the panel (as in normal mode); the call keeps going.
  const live1 = await page.evaluate(() => document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(".wrap").classList.contains("live"));
  check("the button still shows the call is live", live1);
  check("Nicky stays open on the new page", await page.evaluate(() => document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(".wrap").classList.contains("open")));
  const r1 = await ask(nicky, page, "What do you see on my screen?", "I can see");
  check("Nicky reads the new page", /Students/.test(r1), r1.slice(0, 70));
  check("Nicky does not leak typed field values", !/secret typed value/.test(r1));
  await page.screenshot({ path: path.join(OUT, "persistent-1.png") });

  // Nicky opens a page herself: it changes at once, call keeps going.
  await nicky.locator("#input").fill("Please open the dashboard page");
  await nicky.locator("#input").press("Enter");
  await app.locator("h1", { hasText: "Dashboard" }).waitFor({ timeout: 8000 });
  await page.waitForTimeout(1200);
  check("Nicky's open_page changes the page inside the frame", page.url().endsWith("/admin/dashboard"), page.url());
  check("...and her window is still the same one", (await nickyFrame.evaluate(() => window.__stillHere).catch(() => null)) === "yes" && sockets === socketsBefore);

  // Back button.
  await page.goBack();
  await app.locator("h1", { hasText: "Students" }).waitFor({ timeout: 8000 });
  await page.waitForTimeout(1000);
  check("the Back button goes to the previous CRM page", page.url().endsWith("/admin/students"), page.url());
  check("...still without reloading Nicky", (await nickyFrame.evaluate(() => window.__stillHere).catch(() => null)) === "yes");

  // Clicking in the CRM page minimises the panel; the chat keeps running.
  await app.locator("h1").click();
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => { const w = document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(".wrap"); return { open: w.classList.contains("open"), live: w.classList.contains("live") }; });
  check("clicking the CRM page keeps Nicky open, the call keeps going", st.open && st.live, JSON.stringify(st));

  // F5 / Ctrl+R refresh only the CRM page; Nicky stays connected.
  const innerFrame = await (await page.$("#nicky-app-frame")).contentFrame();
  const inner = () => innerFrame;
  const markInner = () => inner().evaluate(() => { window.__mark = 1; });
  const innerReloaded = async () => { await page.waitForTimeout(1500); return (await inner().evaluate(() => window.__mark).catch(() => 1)) !== 1; };
  await page.evaluate(() => { window.__top = 1; });
  await markInner();
  await app.locator("h1").click();
  await page.keyboard.press("F5");
  check("F5 in the CRM page refreshes only the CRM page", await innerReloaded());
  check("...Nicky stays connected (same window, same call)", (await nickyFrame.evaluate(() => window.__stillHere)) === "yes" && sockets === socketsBefore && (await page.evaluate(() => window.__top)) === 1);
  await markInner();
  await nicky.locator("#input").click();
  await page.keyboard.press("Control+r");
  check("Ctrl+R while typing to Nicky refreshes only the CRM page", await innerReloaded());
  check("...and Nicky is still live with the mic on", (await nicky.locator("#app").getAttribute("data-state")) === "live" && !(await nicky.locator("#voicebar").isHidden()) && sockets === socketsBefore);

  // Restart Nicky button: a fresh connection, the CRM page is not touched.
  await markInner();
  await nicky.locator("#btnRestart").click();
  await nicky.locator(".sys", { hasText: "Nicky restarted." }).waitFor({ timeout: 5000 });
  await nicky.locator("#app[data-state='live']").waitFor({ timeout: 8000 });
  await page.waitForTimeout(800);
  check("Restart Nicky makes a new connection", sockets === socketsBefore + 1, "sockets " + sockets);
  check("...voice comes straight back on", !(await nicky.locator("#voicebar").isHidden()));
  check("...and the CRM page was not refreshed", (await inner().evaluate(() => window.__mark)) === 1 && (await page.evaluate(() => window.__top)) === 1);
  const r3 = await ask(nicky, page, "What do you see on my screen?", "I can see");
  check("...and she still answers after the restart", /Students/.test(r3), r3.slice(0, 60));
  await page.screenshot({ path: path.join(OUT, "persistent-2-restart.png") });

  // The browser's own reload button reloads everything; the chat resumes (existing behaviour).
  // During a live call the browser first asks "Reload site?": Cancel keeps Nicky going.
  let asked = 0;
  page.once("dialog", (d) => { asked++; d.dismiss(); });
  await page.evaluate(() => { window.__top = 1; });
  await page.reload({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(800);
  check("reload button during a call: browser asks first, Cancel keeps Nicky", asked === 1 && (await page.evaluate(() => window.__top)) === 1);
  page.once("dialog", (d) => d.accept());
  await page.reload();
  await app.locator("h1", { hasText: "Students" }).waitFor({ timeout: 8000 });
  await page.waitForTimeout(2500);
  const st2 = await page.evaluate(() => { const w = document.querySelector("div[data-nicky-ignore]").shadowRoot.querySelector(".wrap"); return w.classList.contains("live"); });
  check("the browser reload button reloads all, and Nicky carries on", st2 && page.url().endsWith("/admin/students"));

  check("no script errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await browser.close();
  const failed = results.filter((x) => !x).length;
  console.log("\n" + (results.length - failed) + "/" + results.length + " checks passed. Screenshots: " + OUT);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("WALKTHROUGH ERROR:", e.message.split("\n")[0]); process.exit(1); });
