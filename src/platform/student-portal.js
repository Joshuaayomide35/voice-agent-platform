"use strict";
// Student portal POC: a sample student portal with Nicky for students.
//
// Shows how Nicky works inside the Driving School Software student portal:
// the student sees their lessons, progress and balance, and Nicky (the school's
// "student assistant" agent) answers questions and books, moves or cancels
// lessons on the student's behalf. Sample data only, kept in memory per
// browser, so testers never see each other's changes.
//
// Only on when PREVIEW_MODE=1 or STUDENT_PORTAL_DEMO=1. In the real portal the
// CRM signs a token with portal: "student" and the student's id (see docs).
//   /student-portal            login, then the portal
//   /student-portal/api/*      sample data + the Nicky token
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const log = require("../log");

const PASSWORD = "student-demo-1";
const STUDENTS = {
  ava: { id: "ava", first: "Ava", last: "Martinez", email: "ava@student.demo", program: "Teen Driver Program (30 hours)", hoursTotal: 30, permit: "Learner's permit, issued Aug 2026",
    instructor: "Mark Johnson", roadTest: "Not booked yet (eligible after 20 hours)", balance: 120, paid: 480, price: 600 },
  liam: { id: "liam", first: "Liam", last: "Chen", email: "liam@student.demo", program: "Adult Starter Package (10 hours)", hoursTotal: 10, permit: "Learner's permit, issued Oct 2026",
    instructor: "Sara Miller", roadTest: "Road test prep in progress", balance: 0, paid: 450, price: 450 },
};
const TYPES = ["In-car lesson (1 hour)", "In-car lesson (2 hours)", "Road test prep (1 hour)", "Highway driving (2 hours)"];
const TIMES = ["09:00", "11:00", "14:00", "16:00"];
const PAGES = [
  { id: "home", label: "Home", url: "/student-portal#home" },
  { id: "lessons", label: "My lessons", url: "/student-portal#lessons" },
  { id: "book", label: "Book a lesson", url: "/student-portal#book" },
  { id: "payments", label: "Payments", url: "/student-portal#payments" },
];

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (n) => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d; };
const hoursOf = (type) => (/2 hours/.test(type) ? 2 : 1);

// Fresh sample data for one browser.
function seed(sid) {
  const s = STUDENTS[sid];
  const mk = (day, time, type, status) => ({ id: crypto.randomBytes(4).toString("hex"), date: iso(addDays(day)), time, type, instructor: s.instructor, status });
  const lessons = sid === "ava"
    ? [mk(-21, "14:00", TYPES[0], "Completed"), mk(-14, "14:00", TYPES[1], "Completed"), mk(-9, "16:00", TYPES[1], "Completed"), mk(-4, "11:00", TYPES[1], "Completed"), mk(-2, "14:00", TYPES[0], "Completed"),
       mk(2, "16:00", TYPES[1], "Booked"), mk(6, "14:00", TYPES[0], "Booked")]
    : [mk(-10, "09:00", TYPES[0], "Completed"), mk(-3, "11:00", TYPES[0], "Completed"), mk(-1, "09:00", TYPES[2], "Completed"), mk(3, "09:00", TYPES[2], "Booked")];
  const payments = sid === "ava"
    ? [{ date: iso(addDays(-40)), amount: 300, method: "Card", note: "Deposit" }, { date: iso(addDays(-12)), amount: 180, method: "Card", note: "Installment 2" }]
    : [{ date: iso(addDays(-12)), amount: 450, method: "Bank transfer", note: "Paid in full" }];
  return { student: { ...s }, lessons, payments };
}

function view(st) {
  const done = st.lessons.filter((l) => l.status === "Completed").reduce((a, l) => a + hoursOf(l.type), 0);
  const upcoming = st.lessons.filter((l) => l.status === "Booked").sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const taken = new Set(st.lessons.filter((l) => l.status === "Booked").map((l) => l.date + " " + l.time));
  const slots = [];
  for (let d = 1; d <= 14 && slots.length < 24; d++) {
    const day = addDays(d);
    if (day.getUTCDay() === 0) continue;   // closed on Sundays
    for (const t of TIMES) if (!taken.has(iso(day) + " " + t) && (d * 7 + TIMES.indexOf(t)) % 3 !== 0) slots.push({ date: iso(day), time: t });
  }
  return { student: st.student, hoursDone: done, upcoming, past: st.lessons.filter((l) => l.status !== "Booked").sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)), payments: st.payments, slots, types: TYPES, pages: PAGES };
}

function createStudentPortal({ store, testTokens, ensureStudent, env = {} }) {
  const on = env.previewMode || process.env.STUDENT_PORTAL_DEMO === "1";
  const sessions = new Map();   // cookie -> { sid, data, at }
  const page = fs.readFileSync(path.join(__dirname, "student-portal.html"), "utf8");
  const script = fs.readFileSync(path.join(__dirname, "student-portal.client.js"), "utf8");
  let school = null;

  async function demoSchool() {
    if (school) return school;
    const want = process.env.STUDENT_PORTAL_SCHOOL_ID;
    const r = await store.pool.query("SELECT id, name FROM platform.schools WHERE ($1::uuid IS NULL OR id = $1::uuid) ORDER BY (name = 'Core Driving School') DESC, created_at LIMIT 1", [want || null]);
    school = r.rows[0] || null;
    return school;
  }

  const cookieOf = (req) => { const m = /(?:^|;\s*)sp=([a-f0-9]{32})/.exec(req.headers.cookie || ""); return m ? m[1] : null; };
  const sessionOf = (req) => { const c = cookieOf(req); const s = c && sessions.get(c); if (s) s.at = Date.now(); return s || null; };
  function sweep() { const old = Date.now() - 6 * 3600 * 1000; for (const [k, s] of sessions) if (s.at < old) sessions.delete(k); while (sessions.size > 2000) sessions.delete(sessions.keys().next().value); }

  const json = (res, code, body, headers = {}) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }); res.end(JSON.stringify(body)); };
  const readBody = (req) => new Promise((resolve) => { let b = ""; req.on("data", (c) => { b += c; if (b.length > 20000) req.destroy(); }); req.on("end", () => { try { resolve(JSON.parse(b || "{}")); } catch (_) { resolve({}); } }); });
  const sameSite = (req) => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch (_) { return false; } };

  function find(st, b) {
    const L = st.lessons.filter((l) => l.status === "Booked");
    if (b.lesson_id) return L.find((l) => l.id === b.lesson_id);
    const date = String(b.date || b.lesson_date || "").slice(0, 10);
    const hits = L.filter((l) => l.date === date && (!b.time || l.time === String(b.time).slice(0, 5)));
    return hits.length === 1 ? hits[0] : null;
  }
  const slotFree = (st, date, time) => /^\d{4}-\d{2}-\d{2}$/.test(date) && TIMES.includes(time) && new Date(date + "T12:00:00Z") > new Date() && new Date(date + "T12:00:00Z").getUTCDay() !== 0
    && !st.lessons.some((l) => l.status === "Booked" && l.date === date && l.time === time);

  async function api(req, res, route) {
    const m = req.method;
    if (route === "login" && m === "POST") {
      const b = await readBody(req);
      const sid = String(b.student || "").toLowerCase();
      if (!STUDENTS[sid] || b.password !== PASSWORD) return json(res, 401, { error: "Wrong student or password." });
      sweep();
      const c = crypto.randomBytes(16).toString("hex");
      sessions.set(c, { sid, data: seed(sid), at: Date.now() });
      return json(res, 200, { ok: true }, { "Set-Cookie": `sp=${c}; Path=/student-portal; HttpOnly; SameSite=Lax${process.env.ADMIN_COOKIE_SECURE === "0" ? "" : "; Secure"}; Max-Age=21600` });
    }
    if (route === "school" && m === "GET") { const sc = await demoSchool(); return json(res, 200, { school: sc ? sc.name : "Driving School" }); }
    const s = sessionOf(req);
    if (!s) return json(res, 401, { error: "Please log in." });
    if (route === "logout" && m === "POST") { sessions.delete(cookieOf(req)); return json(res, 200, { ok: true }, { "Set-Cookie": "sp=; Path=/student-portal; Max-Age=0" }); }
    if (route === "me" && m === "GET") { const sc = await demoSchool(); return json(res, 200, { ...view(s.data), school: sc ? sc.name : "Driving School" }); }
    if (route === "reset" && m === "POST") { s.data = seed(s.sid); return json(res, 200, { ok: true }); }

    // Nicky's token: the school's student assistant, for this student.
    if (route === "token" && m === "GET") {
      const sc = await demoSchool();
      if (!sc) return json(res, 503, { error: "No school set up." });
      const agent = await ensureStudent(sc.id, null);
      if (!agent || agent.status !== "active") return json(res, 503, { error: "Nicky is paused for students." });
      res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
      return res.end(testTokens.issue("student-" + s.sid, 10, { agentId: agent.id, platformSchoolId: sc.id, portal: "student", firstName: s.data.student.first }));
    }

    // Nicky's actions (and the portal's own buttons).
    if (m === "POST" && ["book", "reschedule", "cancel"].includes(route)) {
      const b = await readBody(req);
      const st = s.data;
      if (route === "book") {
        const date = String(b.date || "").slice(0, 10), time = String(b.time || "").slice(0, 5);
        const type = TYPES.find((t) => t.toLowerCase().startsWith(String(b.lesson_type || "").toLowerCase().slice(0, 12))) || TYPES[0];
        if (!slotFree(st, date, time)) return json(res, 200, { ok: false, error: `That time isn't available. Open times are ${TIMES.join(", ")}, Monday to Saturday, and you can't book the past.` });
        const l = { id: crypto.randomBytes(4).toString("hex"), date, time, type, instructor: st.student.instructor, status: "Booked" };
        st.lessons.push(l);
        log.info("student_portal_booked", { student: s.sid });
        return json(res, 200, { ok: true, message: `Booked: ${type} on ${date} at ${time} with ${l.instructor}.`, lesson: l });
      }
      const l = find(st, b);
      if (!l) return json(res, 200, { ok: false, error: "I couldn't find that upcoming lesson. Give its date (YYYY-MM-DD) and time." });
      if (route === "cancel") {
        l.status = "Cancelled";
        const late = new Date(l.date + "T" + l.time + ":00Z") - Date.now() < 24 * 3600 * 1000;
        if (late) { st.student.balance += 50; }
        return json(res, 200, { ok: true, message: `Cancelled the ${l.type} on ${l.date} at ${l.time}.` + (late ? " It was less than 24 hours away, so the $50 late cancellation fee was added." : "") });
      }
      const date = String(b.new_date || "").slice(0, 10), time = String(b.new_time || "").slice(0, 5);
      if (!slotFree(st, date, time)) return json(res, 200, { ok: false, error: `That new time isn't available. Open times are ${TIMES.join(", ")}, Monday to Saturday.` });
      const was = l.date + " " + l.time;
      l.date = date; l.time = time;
      return json(res, 200, { ok: true, message: `Moved your ${l.type} from ${was} to ${date} at ${time}.` });
    }
    return json(res, 404, { error: "Not found." });
  }

  function handle(req, res) {
    if (!on) return false;
    const p = (req.url || "").split("?")[0];
    if (p !== "/student-portal" && !p.startsWith("/student-portal/")) return false;
    if (p.startsWith("/student-portal/api/")) {
      if (req.method !== "GET" && !sameSite(req)) { json(res, 403, { error: "Bad origin." }); return true; }
      api(req, res, p.slice("/student-portal/api/".length)).catch((e) => { log.warn("student_portal_error", { code: e.code || e.name }); json(res, 500, { error: "Something went wrong." }); });
      return true;
    }
    if (p === "/student-portal/app.js") { res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" }); res.end(script); return true; }
    if (p === "/student-portal" || p === "/student-portal/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin",
        "Content-Security-Policy": `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-src 'self'; base-uri 'none'; form-action 'none'` });
      res.end(page);
      return true;
    }
    return false;
  }

  return { handle, STUDENTS, PASSWORD, _sessions: sessions };
}

module.exports = { createStudentPortal, PASSWORD, STUDENTS };
