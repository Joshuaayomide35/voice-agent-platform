"use strict";
// TEST LINK ONLY: a small sample CRM admin site with the Nicky button, so the
// client can try Nicky before the real CRM is connected. It also plays the
// CRM's part of the login: /token returns a short-lived signed token.
// Each browser gets its own random test user (cookie), so chat history is per tester.
//
//   DEMO_PRIVATE_KEY_FILE=dev/dev-private.pem AGENT_URL=https://agent.example DEMO_PORT=4100 node scripts/demo-crm.js
const http = require("http");
const fs = require("fs");
const crypto = require("crypto");
const { sign } = require("./dev-keys");

const PORT = Number(process.env.DEMO_PORT || 4100);
const AGENT = (process.env.AGENT_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const ISSUER = process.env.JWT_ISSUER || "dev-crm";
const priv = fs.readFileSync(process.env.DEMO_PRIVATE_KEY_FILE || "dev/dev-private.pem", "utf8");

// The real Driving School Software menu (from the client's help-guide index),
// so page names, ids and screenshots match the guides. Ids = the guides' page ids.
const GROUP_ICON = {
  Dashboard: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z",
  Students: "M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4zM8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm8 2c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4z",
  "Student Account": "M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z",
  Scheduling: "M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14z",
  Classroom: "M4 4h16v12H4zM2 20h20",
  Communication: "M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z",
  "Account Management": "M12 2l9 4v6c0 5-3.8 9.7-9 11-5.2-1.3-9-6-9-11V6z",
  Configuration: "M19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3h-4l-.3 2.6a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1L11 21h4l.3-2.6a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM13 15a3 3 0 1 1 3-3 3 3 0 0 1-3 3z",
  AI: "M12 2l2.4 7.4H22l-6 4.6 2.3 7.4L12 17l-6.3 4.4L8 14 2 9.4h7.6z",
  Invoice: "M6 2h9l5 5v15H6zM14 2v6h6",
};
const REAL = JSON.parse(fs.readFileSync(require("path").join(__dirname, "demo-crm-pages.json"), "utf8"));
const PAGES = [{ id: "dashboard", label: "Dashboard", menu: "Dashboard", group: "Dashboard", url: "/admin/dashboard" }]
  .concat(REAL.map((p) => ({ ...p, url: "/admin/" + p.id })));
const GROUPS = [...new Set(PAGES.map((p) => p.group))];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function page(id, body) {
  const cur = PAGES.find((p) => p.id === id);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(cur.label)} | Driving School Software (sample)</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.5 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#eef1f5;color:#2d3748}
.side{position:fixed;left:0;top:0;bottom:0;width:220px;background:#1e2a38;color:#c3cfdd;padding:18px 12px;overflow-y:auto}
.side summary{display:flex;gap:10px;align-items:center;padding:9px 10px;border-radius:8px;cursor:pointer;list-style:none;color:#c3cfdd}.side summary::-webkit-details-marker{display:none}.side summary:hover{background:#2a3a4d;color:#fff}
.side a.sub{padding:6px 10px 6px 38px;font-size:13px}.crumb{color:#718096;font-size:12.5px;margin-bottom:12px}
.logo{color:#fff;font-weight:700;font-size:16px;padding:0 10px 18px}.logo small{display:block;font-weight:400;color:#8a9bb0;font-size:11px}
.side a{display:flex;gap:10px;align-items:center;color:#c3cfdd;text-decoration:none;padding:9px 10px;border-radius:8px;margin-bottom:2px}
.side a:hover{background:#2a3a4d;color:#fff}.side a.on{background:#2f6fdb;color:#fff}.side svg{width:18px;height:18px;fill:currentColor}
.top{margin-left:220px;background:#fff;border-bottom:1px solid #e2e8f0;padding:14px 26px;display:flex;justify-content:space-between;align-items:center}
.top b{font-size:18px}.banner{background:#fff7e6;color:#8a5a00;font-size:12.5px;padding:6px 12px;border-radius:8px}
.page-content{margin-left:220px;padding:24px 26px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:16px}
.kpi,.portlet{background:#fff;border-radius:12px;padding:18px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.kpi span{color:#718096;font-size:12.5px}.kpi b{display:block;font-size:24px;margin-top:4px}
.portlet{margin-bottom:16px}.portlet h3{margin:0 0 12px;font-size:15px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #edf2f7;padding:9px 8px;text-align:left}th{color:#718096;font-weight:600;font-size:12.5px}
.btn{display:inline-block;background:#2f6fdb;color:#fff;padding:7px 14px;border-radius:8px;text-decoration:none;border:0;font:inherit;cursor:pointer}
.btn.light{background:#edf2f7;color:#2d3748}label{font-weight:600;font-size:13px}input,select{font:inherit;padding:7px 10px;border:1px solid #cbd5e0;border-radius:8px}
.form{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px 20px;max-width:860px}.form-group{display:flex;flex-direction:column;gap:5px}.form-group.inline{flex-direction:row;align-items:center;gap:10px}
.form-group input:not([type=checkbox]),.form-group select,.form-group textarea{width:100%}textarea{font:inherit;padding:7px 10px;border:1px solid #cbd5e0;border-radius:8px}.form .actions{grid-column:1/-1}.req{color:#e53e3e}
.msg{padding:10px 14px;border-radius:10px;margin-bottom:14px}.msg.ok{background:#e6fffa;color:#22543d}.msg.err{background:#fff5f5;color:#9b2c2c}.btn.danger{background:#e53e3e}
.check{display:flex;gap:8px;align-items:center;margin:6px 0;font-weight:400}.tag{background:#e6fffa;color:#2c7a7b;padding:2px 8px;border-radius:999px;font-size:12px}
@media(max-width:760px){.side{display:none}.top,.page-content{margin-left:0;padding-left:14px;padding-right:14px}.banner{display:none}}
</style></head><body>
<nav class="side"><div class="logo">Driving School Software<small>Admin · sample for testing Nicky</small></div>
${GROUPS.map((g) => {
  const list = PAGES.filter((p) => p.group === g);
  if (g === "Dashboard") return `<a href="/admin/dashboard" class="${id === "dashboard" ? "on" : ""}"><svg viewBox="0 0 24 24"><path d="${GROUP_ICON[g]}"/></svg>Dashboard</a>`;
  return `<details${list.some((p) => p.id === id) ? " open" : ""}><summary><svg viewBox="0 0 24 24"><path d="${GROUP_ICON[g] || GROUP_ICON.Configuration}"/></svg>${esc(g)}</summary>${list.map((p) => `<a href="${p.url}" class="sub ${p.id === id ? "on" : ""}">${esc(p.label.replace(/^(Student Account|SMS Settings|SMS|Staff Mobile) - /, ""))}</a>`).join("")}</details>`;
}).join("")}</nav>
<div class="top"><b>${esc(cur.label)}</b><span class="banner">Sample admin page for testing Nicky. Not real data.</span></div>
<div class="page-content">${body}</div>
<script>
window.NickyConfig = {
  persistent: true,   // Nicky stays put while the CRM pages change (no reload)
  getToken: () => fetch("/token", { credentials: "same-origin" }).then(r => { if (!r.ok) throw new Error("token " + r.status); return r.text(); }),
  pages: ${JSON.stringify(PAGES.map(({ id, label, url }) => ({ id, label, url })))},
  currentPageId: () => ${JSON.stringify(id)},
  // DEMO of tasks Nicky can do in the CRM. In the real CRM, run() calls the CRM's
  // own API with the admin's login, so the CRM's permissions decide what is allowed.
  actions: [{
    name: "create_classroom",
    label: "Create a classroom class",
    description: "Adds a new class under Classroom > Class List.",
    fields: [
      { name: "class_name", label: "Class name", required: true },
      { name: "location", label: "Location", required: true, options: ["Main Office", "North Branch"] },
      { name: "start_date", label: "Start date (YYYY-MM-DD)", required: true },
      { name: "start_time", label: "Start time, e.g. 6:00 PM", required: true },
      { name: "seats", label: "Number of seats", required: true },
      { name: "instructor", label: "Instructor or teacher" }
    ],
    run: (d) => fetch("/api/classrooms", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then((r) => r.json())
      .then((r) => { if (r.ok && location.pathname === "/admin/classroom") setTimeout(() => location.reload(), 1500); return r; })
  }, {
    name: "add_staff",
    label: "Add a staff member",
    description: "Adds an instructor, teacher or office person under Account Management > Staff.",
    fields: [
      { name: "first_name", label: "First name", required: true },
      { name: "last_name", label: "Last name", required: true },
      { name: "staff_type", label: "Staff type", required: true, options: ["Instructor", "Teacher", "Office", "Manager"] },
      { name: "email", label: "Email" },
      { name: "phone", label: "Phone" }
    ],
    run: (d) => save("staff", d)
  }, {
    name: "add_location",
    label: "Add a location",
    description: "Adds an office or meeting point under Account Management > Locations.",
    fields: [
      { name: "name", label: "Location name", required: true },
      { name: "address", label: "Street address", required: true },
      { name: "city", label: "City", required: true },
      { name: "phone", label: "Phone" }
    ],
    run: (d) => save("locations", d)
  }, {
    name: "add_vehicle",
    label: "Add a vehicle",
    description: "Adds a car under Account Management > Vehicles > Vehicle List.",
    fields: [
      { name: "vehicle_name", label: "Vehicle name or number", required: true },
      { name: "make_model", label: "Make and model", required: true },
      { name: "plate", label: "License plate", required: true },
      { name: "transmission", label: "Transmission", options: ["Automatic", "Manual"] }
    ],
    run: (d) => save("vehicles", d)
  }]
};
</script>
<script>
function save(kind, d) {
  return fetch("/api/records/" + kind, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
    .then((r) => r.json())
    .then((r) => { const here = { staff: "/admin/staff", locations: "/admin/locations", vehicles: "/admin/vehicle-list" }[kind]; if (r.ok && location.pathname === here) setTimeout(() => location.reload(), 1500); return r; });
}
</script>
<script src="${AGENT}/embed.js" async></script></body></html>`;
}

const BODY = {
  dashboard: `<div class="grid"><div class="kpi"><span>Active students</span><b>128</b></div><div class="kpi"><span>Lessons today</span><b>14</b></div><div class="kpi"><span>Unpaid balances</span><b>$2,340</b></div><div class="kpi"><span>New enrollments (7 days)</span><b>9</b></div></div>
<div class="portlet"><h3>Today's lessons</h3><table><thead><tr><th>Time</th><th>Student</th><th>Instructor</th><th>Type</th></tr></thead>
<tbody><tr><td>09:00</td><td>Sample Student A</td><td>Mark</td><td>In-car</td></tr><tr><td>11:00</td><td>Sample Student B</td><td>Sara</td><td>Classroom</td></tr><tr><td>14:30</td><td>Sample Student C</td><td>Mark</td><td>Road test prep</td></tr></tbody></table></div>`,
  students: `<div class="portlet"><p><a class="btn" href="#">Add student</a> <button class="btn light">Import from CSV</button> <button class="btn light">Export</button></p>
<p><label for="q">Search students</label><br><input id="q" placeholder="Name, email or phone" style="width:320px;max-width:100%"> <select aria-label="Program"><option>All programs</option><option>Teen</option><option>Adult</option><option>Defensive driving</option></select></p>
<table><thead><tr><th>Name</th><th>Program</th><th>Progress</th><th>Balance</th><th>Status</th></tr></thead><tbody>
<tr><td>Sample Student A</td><td>Teen</td><td>12 / 30 h</td><td>$120</td><td><span class="tag">Active</span></td></tr>
<tr><td>Sample Student B</td><td>Adult</td><td>4 / 10 h</td><td>$0</td><td><span class="tag">Active</span></td></tr></tbody></table></div>`,
  schedule: `<div class="portlet"><p><a class="btn" href="#">New lesson</a> <button class="btn light">Block time</button> <button class="btn light">Instructor availability</button></p>
<p><label for="d">Date</label> <input id="d" type="date"> <label for="i">Instructor</label> <select id="i"><option>All instructors</option><option>Mark</option><option>Sara</option></select></p>
<table><thead><tr><th>Time</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th></tr></thead><tbody>
<tr><td>09:00</td><td>In-car</td><td></td><td>Classroom</td><td></td><td>In-car</td></tr><tr><td>11:00</td><td></td><td>Road test</td><td></td><td>In-car</td><td></td></tr></tbody></table></div>`,
  billing: `<div class="grid"><div class="kpi"><span>Collected this month</span><b>$18,450</b></div><div class="kpi"><span>Outstanding</span><b>$2,340</b></div></div>
<div class="portlet"><h3>Payments</h3><p><a class="btn" href="#">Record payment</a> <button class="btn light">Send reminders</button> <button class="btn light">Refund</button></p>
<table><thead><tr><th>Date</th><th>Student</th><th>Amount</th><th>Method</th></tr></thead><tbody><tr><td>Oct 28</td><td>Sample Student A</td><td>$250</td><td>Card</td></tr></tbody></table></div>`,
};

// Real pages: a simple sample screen with the menu path, the usual buttons and a sample list.
// ---------- working sample screens: every page has a list, + ADD NEW, Edit, Delete and Save ----------
// Data is kept in memory per tester (lost on restart). Field names match Nicky's actions.
const F = (name, label, o = {}) => ({ name, label, type: "text", ...o });
const STATUS = F("status", "Status", { type: "select", options: ["Active", "Inactive"], def: "Active" });
const ENT = {
  staff: { add: "+ ADD NEW", one: "staff member",
    fields: [F("first_name", "First Name", { required: true }), F("last_name", "Last Name", { required: true }),
      F("staff_type", "Staff Type", { type: "select", options: ["Instructor", "Teacher", "Office", "Manager"], required: true }),
      F("email", "Email", { type: "email" }), F("phone", "Phone", { type: "tel" }), F("hire_date", "Hire Date", { type: "date" }),
      F("active", "Active", { type: "checkbox", def: "Yes" }), F("notes", "Notes", { type: "textarea" })],
    cols: ["first_name", "last_name", "staff_type", "email", "phone"],
    seed: [{ first_name: "Sara", last_name: "Miller", staff_type: "Instructor", email: "sara@example.com", phone: "555-0101", active: "Yes" }, { first_name: "Tom", last_name: "Reed", staff_type: "Office", email: "tom@example.com", phone: "555-0102", active: "Yes" }] },
  locations: { add: "+ ADD NEW", one: "location",
    fields: [F("name", "Location Name", { required: true }), F("address", "Street Address", { required: true }), F("city", "City", { required: true }),
      F("state", "State", { type: "select", options: ["TN", "GA", "NC", "KY", "AL"] }), F("zip", "Zip Code"), F("phone", "Phone", { type: "tel" }), STATUS],
    cols: ["name", "address", "city", "state", "phone", "status"],
    seed: [{ name: "Main Office", address: "100 Main St", city: "Knoxville", state: "TN", phone: "555-0100", status: "Active" }] },
  "vehicle-list": { add: "+ ADD NEW", one: "vehicle",
    fields: [F("vehicle_name", "Vehicle Name", { required: true }), F("make_model", "Make and Model", { required: true }), F("plate", "License Plate", { required: true }),
      F("year", "Year", { type: "number" }), F("transmission", "Transmission", { type: "select", options: ["Automatic", "Manual"] }), STATUS],
    cols: ["vehicle_name", "make_model", "plate", "year", "transmission", "status"],
    seed: [{ vehicle_name: "Car 1", make_model: "Toyota Corolla", plate: "ABC-1234", year: "2023", transmission: "Automatic", status: "Active" }] },
  classroom: { add: "+ NEW CLASS", one: "class",
    fields: [F("class_name", "Class Name", { required: true }), F("location", "Location", { type: "select", options: ["Main Office", "North Branch", "Online"], required: true }),
      F("start_date", "Start Date", { type: "date", required: true }), F("start_time", "Start Time", { required: true, placeholder: "6:00 PM" }),
      F("seats", "Seats", { type: "number", required: true }), F("instructor", "Instructor")],
    cols: ["class_name", "location", "start_date", "start_time", "seats", "instructor"],
    seed: [{ class_name: "Sample Teen Class", location: "Main Office", start_date: "2026-11-10", start_time: "6:00 PM", seats: "20", instructor: "Sara" }] },
  fees: { add: "+ ADD NEW", one: "fee",
    fields: [F("fee_name", "Fee Name", { required: true }), F("amount", "Amount ($)", { type: "number", required: true }),
      F("fee_type", "Fee Type", { type: "select", options: ["Late cancellation", "No show", "Registration", "Other"], required: true }), F("taxable", "Taxable", { type: "checkbox" }), STATUS],
    cols: ["fee_name", "amount", "fee_type", "taxable", "status"],
    seed: [{ fee_name: "No Show Fee", amount: "50", fee_type: "No show", taxable: "No", status: "Active" }] },
  discounts: { add: "+ ADD NEW", one: "discount",
    fields: [F("discount_name", "Discount Name", { required: true }), F("code", "Promo Code"), F("percent", "Percent Off", { type: "number", required: true }), F("expires", "Expiry Date", { type: "date" }), STATUS],
    cols: ["discount_name", "code", "percent", "expires", "status"],
    seed: [{ discount_name: "Sibling Discount", code: "SIB10", percent: "10", status: "Active" }] },
  "high-schools": { add: "+ ADD NEW", one: "high school",
    fields: [F("school_name", "School Name", { required: true }), F("school_type", "School Type", { type: "select", options: ["High School", "Homeschool", "Already Graduated", "College / University", "Other"], required: true }), F("city", "City"), STATUS],
    cols: ["school_name", "school_type", "city", "status"],
    seed: [{ school_name: "Central High", school_type: "High School", city: "Knoxville", status: "Active" }] },
  "how-did-you-hear": { add: "+ ADD NEW", one: "source",
    fields: [F("source_name", "Source Name", { required: true }), STATUS],
    cols: ["source_name", "status"],
    seed: [{ source_name: "Google", status: "Active" }, { source_name: "Friend or family", status: "Active" }] },
  "student-leads": { add: "+ ADD LEAD", one: "lead",
    fields: [F("first_name", "First Name", { required: true }), F("last_name", "Last Name", { required: true }), F("phone", "Phone", { type: "tel", required: true }), F("email", "Email", { type: "email" }),
      F("interest", "Interested In", { type: "select", options: ["Teen package", "Adult lessons", "Road test", "Classroom"] }), F("notes", "Notes", { type: "textarea" })],
    cols: ["first_name", "last_name", "phone", "email", "interest"],
    seed: [{ first_name: "Jane", last_name: "Private", phone: "555-0199", email: "jane@example.com", interest: "Teen package" }] },
  "new-student-enrollment": { add: "+ ENROLL STUDENT", one: "student",
    fields: [F("first_name", "First Name", { required: true }), F("last_name", "Last Name", { required: true }), F("dob", "Date of Birth", { type: "date", required: true }),
      F("phone", "Phone", { type: "tel", required: true }), F("email", "Email", { type: "email" }), F("package", "Package", { type: "select", options: ["Teen package", "Adult 6 hours", "Road test only"], required: true }),
      F("location", "Location", { type: "select", options: ["Main Office", "North Branch"] }), F("permit", "Has Permit", { type: "checkbox" })],
    cols: ["first_name", "last_name", "dob", "phone", "package", "location"],
    seed: [{ first_name: "John", last_name: "Sample", dob: "2009-04-12", phone: "555-0155", package: "Teen package", location: "Main Office", permit: "Yes" }] },
};
// Every other page: a simple working list, so nothing is a dead end.
const GENERIC = { add: "+ ADD NEW", one: "record",
  fields: [F("name", "Name", { required: true }), F("description", "Description", { type: "textarea" }), STATUS],
  cols: ["name", "description", "status"], seed: [{ name: "Sample record A", description: "", status: "Active" }, { name: "Sample record B", description: "", status: "Active" }] };
const entOf = (pageId) => ENT[pageId] || GENERIC;
const API_PAGE = { staff: "staff", locations: "locations", vehicles: "vehicle-list", classrooms: "classroom" };

const STORE = new Map();
function rowsOf(who, pageId) {
  const k = who + "|" + pageId;
  if (!STORE.has(k)) STORE.set(k, entOf(pageId).seed.map((r) => ({ ...r })));
  return STORE.get(k);
}
function cleanRow(ent, d) {
  const r = {};
  for (const f of ent.fields) {
    let v = d[f.name];
    if (v == null && f.def && !("_form" in d)) v = f.def;      // Nicky's actions: use the default (e.g. Active)
    if (f.type === "checkbox") v = v && !/^(no|false|off|0)$/i.test(String(v)) ? "Yes" : "No";
    r[f.name] = String(v == null ? "" : v).trim().slice(0, 200);
  }
  return r;
}
function problems(ent, r) {
  const out = ent.fields.filter((f) => f.required && !r[f.name]).map((f) => f.label + " is required.");
  for (const f of ent.fields) {
    const v = r[f.name]; if (!v) continue;
    if (f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) out.push(f.label + " must be a date like 2026-11-20.");
    if (f.type === "number" && !/^\d+(\.\d+)?$/.test(v)) out.push(f.label + " must be a number.");
    if (f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) out.push(f.label + " must be an email address.");
    if (f.type === "select" && !f.options.includes(v)) out.push(f.label + " must be one of: " + f.options.join(", ") + ".");
  }
  return out;
}
function input(f, v) {
  const id = "f_" + f.name, req = f.required ? " required" : "";
  const val = v == null ? (f.def || "") : v;
  if (f.type === "select") return `<select id="${id}" name="${f.name}"${req}><option value="">Select</option>${f.options.map((o) => `<option${o === val ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  if (f.type === "checkbox") return `<input type="checkbox" id="${id}" name="${f.name}" value="Yes"${val === "Yes" ? " checked" : ""}>`;
  if (f.type === "textarea") return `<textarea id="${id}" name="${f.name}" rows="3">${esc(val)}</textarea>`;
  return `<input type="${f.type}" id="${id}" name="${f.name}" value="${esc(val)}"${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ""}${req}>`;
}
function formBody(p, ent, row, idx, errs) {
  const editing = idx != null;
  return `<div class="crumb">${esc(p.menu)}</div><div class="portlet"><h3>${editing ? "Edit " : "Add "}${esc(ent.one)}</h3>
${errs && errs.length ? `<div class="msg err" role="alert"><b>Not saved.</b> ${errs.map(esc).join(" ")}</div>` : ""}
<form method="post" action="${p.url}" novalidate class="form"><input type="hidden" name="_form" value="1">
${editing ? `<input type="hidden" name="_idx" value="${idx}">` : ""}
${ent.fields.map((f) => `<div class="form-group${f.type === "checkbox" ? " inline" : ""}"><label for="f_${f.name}">${esc(f.label)}${f.required ? ' <span class="req">*</span>' : ""}</label>${input(f, row && row[f.name])}</div>`).join("\n")}
<div class="actions"><button type="submit" class="btn">Save</button> <a class="btn light" href="${p.url}">Cancel</a></div></form></div>`;
}
function listBody(p, ent, rows, note) {
  const label = (n) => (ent.fields.find((f) => f.name === n) || {}).label || n;
  return `<div class="crumb">${esc(p.menu)}</div>
${note ? `<div class="msg ok" role="status">${esc(note)}</div>` : ""}
<div class="portlet"><h3>${esc(p.label)}</h3>
<p><a class="btn" href="${p.url}?add=1">${esc(ent.add)}</a> <button class="btn light" type="button" title="Page settings">⚙ Settings</button> <button class="btn light" type="button">Export</button></p>
<table><thead><tr>${ent.cols.map((c) => `<th>${esc(label(c))}</th>`).join("")}<th>Action</th></tr></thead><tbody>
${rows.length ? rows.map((r, i) => `<tr>${ent.cols.map((c) => `<td>${c === "status" && r[c] ? `<span class="tag">${esc(r[c])}</span>` : esc(r[c] || "—")}</td>`).join("")}<td><a href="${p.url}?edit=${i}">Edit</a> · <a href="${p.url}?delete=${i}">Delete</a></td></tr>`).join("\n") : `<tr><td colspan="${ent.cols.length + 1}">Nothing here yet. Click ${esc(ent.add)}.</td></tr>`}</tbody></table>
<p class="crumb" style="margin-top:14px">${rows.length} ${esc(ent.one)}${rows.length === 1 ? "" : "s"}. Sample screen for testing Nicky: try "add a ${esc(ent.one)} for me" or "what can I do on this page?"</p></div>`;
}
function deleteBody(p, ent, row, idx) {
  const name = ent.cols.slice(0, 2).map((c) => row[c]).filter(Boolean).join(" ");
  return `<div class="crumb">${esc(p.menu)}</div><div class="portlet"><h3>Delete ${esc(ent.one)}</h3>
<p>Are you sure you want to delete <b>${esc(name)}</b>? This cannot be undone.</p>
<form method="post" action="${p.url}"><input type="hidden" name="_delete" value="${idx}">
<button type="submit" class="btn danger">Yes, delete</button> <a class="btn light" href="${p.url}">Cancel</a></form></div>`;
}

function uid(req, res) {
  const m = /(?:^|;\s*)demo_uid=([a-f0-9]{16})/.exec(req.headers.cookie || "");
  if (m) return m[1];
  const id = crypto.randomBytes(8).toString("hex");
  res.setHeader("Set-Cookie", "demo_uid=" + id + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000" + (req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""));
  return id;
}


function readBody(req) {
  return new Promise((resolve) => {
    let b = ""; req.on("data", (c) => { b += c; if (b.length > 2e4) req.destroy(); });
    req.on("end", () => {
      if (/json/.test(req.headers["content-type"] || "")) { try { return resolve(JSON.parse(b || "{}") || {}); } catch (_) { return resolve({}); } }
      resolve(Object.fromEntries(new URLSearchParams(b)));
    });
  });
}
const html = (res, code, body, extra) => { res.writeHead(code, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Frame-Options": "SAMEORIGIN", ...(extra || {}) }); res.end(body); };

http.createServer(async (req, res) => {
  const full = new URL(req.url || "/", "http://x"), url = full.pathname, q = full.searchParams;
  // Nicky's actions (run_crm_action) save into the same lists as the forms.
  const api = /^\/api\/(?:records\/)?(staff|locations|vehicles|classrooms)$/.exec(url);
  if (api && req.method === "POST") {
    const who = uid(req, res), pageId = API_PAGE[api[1]], ent = entOf(pageId);
    const r = cleanRow(ent, await readBody(req)), errs = problems(ent, r);
    res.writeHead(errs.length ? 400 : 200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    if (errs.length) return res.end(JSON.stringify({ ok: false, error: errs.join(" ") }));
    const list = rowsOf(who, pageId); if (list.length >= 60) list.shift();
    list.push(r);
    return res.end(JSON.stringify({ ok: true, created: r, note: "It now shows in the list on that page." }));
  }
  if (url === "/token") {
    const id = uid(req, res);
    const now = Math.floor(Date.now() / 1000);
    res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
    return res.end(sign({ iss: ISSUER, aud: "chat-agent", sub: "tester-" + id, username: "", schoolId: "demo-school", iat: now, exp: now + 300 }, priv));
  }
  if (url === "/" || url === "/admin" || url === "/admin/") { res.writeHead(302, { Location: "/admin/dashboard" }); return res.end(); }
  const p = PAGES.find((x) => x.url === url);
  if (!p) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
  const who = uid(req, res);
  if (p.id === "dashboard") return html(res, 200, page(p.id, BODY.dashboard));
  const ent = entOf(p.id), rows = rowsOf(who, p.id);
  if (req.method === "POST") {
    const d = await readBody(req);
    if (d._delete != null) {
      const i = Number(d._delete);
      if (rows[i]) rows.splice(i, 1);
      res.writeHead(303, { Location: p.url + "?msg=deleted" }); return res.end();
    }
    const r = cleanRow(ent, d), errs = problems(ent, r), idx = d._idx != null && rows[Number(d._idx)] ? Number(d._idx) : null;
    if (errs.length) return html(res, 200, page(p.id, formBody(p, ent, r, idx, errs)));
    if (idx != null) rows[idx] = r; else { if (rows.length >= 60) rows.shift(); rows.push(r); }
    res.writeHead(303, { Location: p.url + "?msg=saved" }); return res.end();
  }
  if (q.has("add")) return html(res, 200, page(p.id, formBody(p, ent, null, null, null)));
  if (q.has("edit") && rows[Number(q.get("edit"))]) return html(res, 200, page(p.id, formBody(p, ent, rows[Number(q.get("edit"))], Number(q.get("edit")), null)));
  if (q.has("delete") && rows[Number(q.get("delete"))]) return html(res, 200, page(p.id, deleteBody(p, ent, rows[Number(q.get("delete"))], Number(q.get("delete")))));
  const note = q.get("msg") === "saved" ? "Saved successfully." : q.get("msg") === "deleted" ? "Deleted." : "";
  html(res, 200, page(p.id, listBody(p, ent, rows, note)));
}).listen(PORT, "127.0.0.1", () => console.log("Sample CRM on 127.0.0.1:" + PORT + " (Nicky from " + AGENT + ")"));
