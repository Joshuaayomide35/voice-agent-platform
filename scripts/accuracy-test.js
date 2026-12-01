"use strict";
// Accuracy test: asks the running Nicky (real Grok/OpenAI) the questions in
// scripts/accuracy-questions.json, one fresh chat per question, and writes a report.
//   cd /opt/nicky-service && sudo -u nicky node scripts/accuracy-test.js [report-file]
// Uses the test login key (dev/dev-private.pem), so the questions are asked as a
// test admin of school "accuracy-test". Costs a few minutes of voice usage.
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");
const { env } = require("../src/config");
const { sign } = require("./dev-keys");

const ROOT = path.join(__dirname, "..");
const OUT = process.argv[2] || path.join(ROOT, "accuracy-report.txt");
const QUESTIONS = JSON.parse(fs.readFileSync(path.join(__dirname, "accuracy-questions.json"), "utf8"));
const priv = fs.readFileSync(process.env.ACCURACY_KEY_FILE || path.join(ROOT, "dev", "dev-private.pem"), "utf8");
const URL = process.env.ACCURACY_URL || "ws://127.0.0.1:" + env.port + env.wsPath;
const ISSUER = process.env.ACCURACY_ISSUER || env.jwtIssuer;

// The CRM pages the test pretends to have (ids match the guides' page ids).
const PAGES = [
  ["dashboard", "Dashboard"], ["staff", "Staff"], ["locations", "Locations"], ["vehicle-list", "Vehicle List"],
  ["company-info", "Company Info"], ["new-student-enrollment", "New Student Enrollment"], ["integrate-payment", "Integrate Payment"],
].map(([id, label]) => ({ id, label }));

function ask(item, n) {
  return new Promise((resolve) => {
    const now = Math.floor(Date.now() / 1000);
    const token = sign({ iss: ISSUER, aud: env.jwtAudience, sub: "accuracy-" + Date.now() + "-" + n, username: "", schoolId: "accuracy-test", iat: now, exp: now + 600 }, priv);
    const page = PAGES.find((p) => p.id === item.page) || PAGES[0];
    const ws = new WebSocket(URL, { origin: (require("../src/config").globalSettings().allowedOrigins || [])[0] });
    const r = { q: item.q, answer: "", tools: [], cards: [], provider: "", ms: 0, error: "" };
    const t0 = Date.now();
    let asked = false, quietTimer = null, answering = false, pendingTools = 0;
    const finish = (err) => { if (err) r.error = err; clearTimeout(quietTimer); clearTimeout(hard); try { ws.close(); } catch (_) {} r.ms = Date.now() - t0; resolve(r); };
    const hard = setTimeout(() => finish(r.answer ? "" : "no answer in 45 s"), 45000);
    const quiet = () => { clearTimeout(quietTimer); quietTimer = setTimeout(() => { if (!answering && !pendingTools && r.answer) finish(); }, 3500); };
    ws.on("error", (e) => finish("connection: " + e.message));
    ws.on("open", () => ws.send(JSON.stringify({ type: "auth", token, greet: false, page: { id: page.id, title: page.label, brief: "(accuracy test: no screen text)" }, pages: PAGES })));
    ws.on("message", (raw) => {
      let m; try { m = JSON.parse(raw.toString()); } catch (_) { return; }
      switch (m.type) {
        case "ready":
          r.provider = (m.agent && m.agent.voice) || "";
          if (!asked) { asked = true; ws.send(JSON.stringify({ type: "user.text", text: item.q })); }
          break;
        case "response.created": answering = true; break;
        case "response.output_audio_transcript.delta": case "response.audio_transcript.delta":
        case "response.output_text.delta": case "response.text.delta":
          r.answer += m.delta || ""; break;
        case "response.done": answering = false; r.answer += r.answer && !/\s$/.test(r.answer) ? " " : ""; quiet(); break;
        case "tool.activity": r.tools.push(m.name); break;
        case "kb.cards": (m.cards || []).forEach((c) => r.cards.push(c.type + ":" + (c.title || c.url))); break;
        case "tool.call": {
          r.tools.push(m.name + " (page)");
          pendingTools++;
          const out = m.name === "scan_page" ? { page: page.id, title: page.label, text: "# " + page.label + "\n(accuracy test: the screen text is not available)" } : { ok: true, opened: "page" };
          ws.send(JSON.stringify({ type: "tool.result", call_id: m.call_id, output: out }));
          pendingTools--;
          break;
        }
        case "error": r.error = (m.message || m.code || "error").slice(0, 200); break;
        case "session.ended": if (!r.answer) finish("session ended: " + m.reason); break;
      }
    });
  });
}

function grade(item, r) {
  const a = r.answer.toLowerCase();
  const hits = item.expect.filter((k) => a.includes(k.toLowerCase()));
  if (r.error && !r.answer) return ["FAIL", "no answer (" + r.error + ")"];
  if (item.mode === "decline") return hits.length ? ["PASS", "declined / pointed to support"] : ["CHECK", "should decline or point to support"];
  if (hits.length === item.expect.length) return ["PASS", "mentions " + hits.join(", ")];
  if (hits.length) return ["PARTIAL", "mentions " + hits.join(", ") + "; missing " + item.expect.filter((k) => !hits.includes(k)).join(", ")];
  return ["FAIL", "does not mention " + item.expect.join(" / ")];
}

(async () => {
  console.log("Asking Nicky " + QUESTIONS.length + " questions (one fresh chat each). This takes a few minutes...\n");
  const lines = [], tally = { PASS: 0, PARTIAL: 0, CHECK: 0, FAIL: 0 };
  for (let i = 0; i < QUESTIONS.length; i++) {
    const item = QUESTIONS[i];
    const r = await ask(item, i);
    const [verdict, why] = grade(item, r);
    tally[verdict]++;
    const short = r.answer.replace(/\s+/g, " ").trim();
    console.log(String(i + 1).padStart(2) + ". " + verdict.padEnd(7) + " " + item.q + "  [" + (r.ms / 1000).toFixed(1) + " s]");
    lines.push("Q" + (i + 1) + " [" + verdict + "] " + item.q + "\n   page: " + item.page + " | tools: " + (r.tools.join(", ") || "none") + " | cards: " + (r.cards.join(", ") || "none") + " | " + (r.ms / 1000).toFixed(1) + " s" +
      "\n   check: " + why + "\n   answer: " + short + (r.error ? "\n   error: " + r.error : "") + "\n");
    await new Promise((res) => setTimeout(res, 800));
  }
  const summary = "RESULT: " + tally.PASS + " pass, " + tally.PARTIAL + " partial, " + tally.CHECK + " to check, " + tally.FAIL + " fail (of " + QUESTIONS.length + ")";
  fs.writeFileSync(OUT, "NICKY ACCURACY TEST  " + new Date().toISOString() + "\n" + summary + "\n\n" + lines.join("\n"));
  console.log("\n" + summary + "\nFull report: " + OUT);
  process.exit(0);
})();
