"use strict";
// DEMO ONLY: a sample delivery/courier CRM ("DeliveryDesk") with the AI
// assistant button, to show a client how the assistant works in a CRM like hers.
// Plays the CRM's part of the login: /token returns a short-lived signed token.
//
//   DEMO_PRIVATE_KEY_FILE=dev/dev-private.pem AGENT_URL=https://help.example DEMO_PORT=4110 node scripts/demo-courier.js
const http = require("http");
const fs = require("fs");
const crypto = require("crypto");
const { sign } = require("./dev-keys");

const PORT = Number(process.env.DEMO_PORT || 4110);
const AGENT = (process.env.AGENT_URL || "http://127.0.0.1:3010").replace(/\/$/, "");
const ISSUER = process.env.JWT_ISSUER || "courier-demo";
const priv = fs.readFileSync(process.env.DEMO_PRIVATE_KEY_FILE || "dev/dev-private.pem", "utf8");

const I = {
  grid: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z",
  box: "M21 8 12 3 3 8v8l9 5 9-5zM12 12 4.5 7.8M12 12l7.5-4.2M12 12v8.5",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  users: "M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4zM8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm8 2c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4z",
  truck: "M1 4h14v12H1zM15 9h4l3 3v4h-7zM5.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm13 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  stack: "M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
  cash: "M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01",
  chart: "M3 3v18h18M7 15l4-4 3 3 5-6",
};
const PAGES = [
  { id: "dashboard", label: "Dashboard", url: "/app/dashboard", icon: I.grid },
  { id: "telegram", label: "Telegram inbox", url: "/app/telegram", icon: I.send },
  { id: "orders", label: "Orders", url: "/app/orders", icon: I.box },
  { id: "customers", label: "Customers", url: "/app/customers", icon: I.users },
  { id: "couriers", label: "Couriers", url: "/app/couriers", icon: I.truck },
  { id: "inventory", label: "Inventory", url: "/app/inventory", icon: I.stack },
  { id: "cash", label: "Cash settlement", url: "/app/cash", icon: I.cash },
  { id: "reports", label: "Reports", url: "/app/reports", icon: I.chart },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const st = (s) => `<span class="st ${s.toLowerCase().replace(/\s+/g, "-")}">${esc(s)}</span>`;
const table = (cols, rows) => `<table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const kpi = (label, value, note) => `<div class="kpi"><span>${esc(label)}</span><b>${value}</b>${note ? `<small>${esc(note)}</small>` : ""}</div>`;
const btn = (t, light) => `<button class="btn${light ? " light" : ""}" type="button">${esc(t)}</button>`;

const ORDERS = [
  ["#1042", "Customer A", "Tel Aviv", "Brand A", "₪450", "Dana", "Assigned"],
  ["#1041", "Customer B", "Ramat Gan", "Brand B", "₪320", "Avi", "Dispatched"],
  ["#1040", "Customer C", "Holon", "Brand A", "₪180", "Dana", "Delivered"],
  ["#1039", "Customer D", "Tel Aviv", "Brand C", "₪250", "—", "New"],
  ["#1038", "Customer E", "Bat Yam", "Brand B", "₪400", "Avi", "Settled"],
];

const BODY = {
  dashboard: `<div class="grid">${kpi("Today's orders", "28", "+6 vs yesterday")}${kpi("Completed deliveries", "21")}${kpi("Cash to reconcile", "₪7,850")}${kpi("Outstanding orders", "7")}</div>
<div class="two"><div class="card"><h3>Live deliveries</h3>${table(["Order", "City", "Courier", "Status"], ORDERS.slice(0, 4).map((o) => [o[0], o[2], o[5], st(o[6])]))}</div>
<div class="card"><h3>Low stock</h3>${table(["Product", "Brand", "Left"], [["Product 12", "Brand A", '<b class="warn">6</b>'], ["Product 7", "Brand C", '<b class="warn">9</b>']])}<p>${btn("Receive stock", true)}</p></div></div>`,
  telegram: `<div class="card"><p class="hint">Forward delivery messages to your private Telegram bot. They are read automatically and turned into orders.</p>
${table(["Received", "Message", "Extracted", "Result"], [
    ["09:12", "Delivery for Customer A, Tel Aviv, 12 Sample St, 3 items Brand A, ₪450, 050-000-0000", "Customer, phone, address, city, 3 × Brand A, ₪450", st("Imported")],
    ["09:20", "Customer F, Holon, 2 items Brand B, ₪260", "Customer, city, 2 × Brand B, ₪260 — <b>phone missing</b>", st("Needs review") + " " + btn("Review", true)],
    ["09:31", "Customer B, Ramat Gan, Brand B ×1, ₪320, 052-000-0000", "Matched existing customer", st("Imported")],
  ])}</div>`,
  orders: `<div class="card"><div class="bar">${btn("New order")}${btn("Assign courier", true)}${btn("Mark dispatched", true)}${btn("Mark delivered", true)}${btn("Export", true)}</div>
<div class="bar"><label>Status <select><option>All</option><option>New</option><option>Assigned</option><option>Dispatched</option><option>Delivered</option><option>Settled</option></select></label>
<label>City <select><option>All cities</option><option>Tel Aviv</option><option>Ramat Gan</option><option>Holon</option></select></label>
<label>Brand <select><option>All brands</option><option>Brand A</option><option>Brand B</option><option>Brand C</option></select></label></div>
${table(["", "Order", "Customer", "City", "Brand", "Value", "Courier", "Status"], ORDERS.map((o) => ['<input type="checkbox" aria-label="Select">', ...o.slice(0, 6), st(o[6])]))}</div>`,
  customers: `<div class="card"><div class="bar"><input placeholder="Search name, phone or city" aria-label="Search customers">${btn("Add customer")}${btn("Merge", true)}</div>
${table(["Customer", "City", "Orders", "Last order", "Balance"], [["Customer A", "Tel Aviv", "14", "Today", "₪0"], ["Customer B", "Ramat Gan", "9", "Today", "₪120"], ["Customer C", "Holon", "3", "Yesterday", "₪0"]])}</div>`,
  couriers: `<div class="card"><div class="bar">${btn("Add courier")}</div>
${table(["Courier", "Assigned", "Dispatched", "Delivered", "Cash expected"], [["Dana", "3", "2", "6", "₪1,300"], ["Avi", "2", "1", "5", "₪980"], ["Yossi", "1", "0", "4", "₪640"]])}
<p class="hint">Couriers call customers through the business number, so personal numbers stay private.</p></div>`,
  inventory: `<div class="card"><div class="bar">${btn("Receive stock")}${btn("Adjust", true)}${btn("Stock history", true)}</div>
${table(["Product", "Brand", "In stock", "Low-stock limit"], [["Product 3", "Brand A", "85", "20"], ["Product 7", "Brand C", '<b class="warn">9</b>', "15"], ["Product 12", "Brand A", '<b class="warn">6</b>', "10"], ["Product 15", "Brand B", "140", "30"]])}</div>`,
  cash: `<div class="grid">${kpi("Expected today", "₪2,920")}${kpi("Received", "₪1,620")}${kpi("Outstanding", "₪1,300")}</div>
<div class="card"><h3>Courier settlement</h3>${table(["Courier", "Delivered cash orders", "Expected", "Received", ""], [["Dana", "5", "₪1,300", '<input value="" placeholder="₪" aria-label="Received from Dana" style="width:90px">', btn("Confirm", true)], ["Avi", "4", "₪980", "₪980", st("Settled")], ["Yossi", "3", "₪640", "₪640", st("Settled")]])}
<p>${btn("Export", true)}</p></div>`,
  reports: `<div class="card"><div class="bar"><label>From <input type="date" aria-label="From"></label><label>To <input type="date" aria-label="To"></label>
<label>Brand <select><option>All brands</option><option>Brand A</option></select></label><label>City <select><option>All cities</option><option>Tel Aviv</option></select></label>${btn("Export", true)}</div>
<div class="grid">${kpi("Orders this week", "164")}${kpi("Cash collected", "₪41,200")}${kpi("Top city", "Tel Aviv")}${kpi("Top brand", "Brand A")}</div></div>`,
};

function page(id) {
  const cur = PAGES.find((p) => p.id === id);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(cur.label)} | DeliveryDesk</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.5 Inter,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#f3f6f8;color:#1f2a37}
.side{position:fixed;inset:0 auto 0 0;width:232px;background:#0c2b2e;color:#b9d3d0;padding:18px 12px;overflow:auto}
.logo{display:flex;gap:10px;align-items:center;color:#fff;font-weight:700;font-size:17px;padding:0 8px 20px}
.logo i{width:32px;height:32px;border-radius:9px;background:#0f9d8a;display:grid;place-items:center;font-style:normal}
.logo small{display:block;font-weight:400;color:#7fa9a4;font-size:11px}
.side a{display:flex;gap:11px;align-items:center;color:#b9d3d0;text-decoration:none;padding:9px 10px;border-radius:9px;margin-bottom:2px}
.side a:hover{background:#133d41;color:#fff}.side a.on{background:#0f9d8a;color:#fff}
.side svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.top{margin-left:232px;background:#fff;border-bottom:1px solid #e5eaee;padding:14px 28px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.top b{font-size:19px}.banner{background:#e8f7f4;color:#0b6e61;font-size:12.5px;padding:6px 12px;border-radius:8px}
.page-content{margin-left:232px;padding:24px 28px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px;margin-bottom:16px}
.two{display:grid;grid-template-columns:2fr 1fr;gap:16px}
.kpi,.card{background:#fff;border-radius:14px;padding:18px;box-shadow:0 1px 3px rgba(16,40,44,.07)}
.kpi span{color:#6b7a88;font-size:12.5px}.kpi b{display:block;font-size:25px;margin-top:4px}.kpi small{color:#0f9d8a}
.card{margin-bottom:16px}.card h3{margin:0 0 12px;font-size:15px}.hint{color:#5d6d7a;margin-top:0}
.bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #eef2f5;padding:9px 8px;text-align:left;vertical-align:middle}th{color:#6b7a88;font-weight:600;font-size:12.5px}
.btn{background:#0f9d8a;color:#fff;padding:7px 14px;border-radius:9px;border:0;font:inherit;cursor:pointer}.btn.light{background:#eef3f5;color:#1f2a37}
label{font-size:13px;color:#4a5866;display:flex;gap:6px;align-items:center}input,select{font:inherit;padding:7px 10px;border:1px solid #cfd8de;border-radius:9px;background:#fff}
.st{padding:2px 9px;border-radius:999px;font-size:12px;background:#eef3f5}.st.new{background:#eef2ff;color:#3646b5}.st.assigned{background:#fff6e0;color:#8a5a00}
.st.dispatched{background:#e6f4ff;color:#0b5fa5}.st.delivered,.st.imported{background:#e8f7f4;color:#0b6e61}.st.settled{background:#ecebff;color:#4b3fb0}.st.needs-review{background:#fdecec;color:#b42318}
.warn{color:#c2410c}
@media(max-width:820px){.side{display:none}.top,.page-content{margin-left:0;padding-left:14px;padding-right:14px}.banner{display:none}.two{grid-template-columns:1fr}}
</style></head><body>
<nav class="side"><div class="logo"><i>D</i><div>DeliveryDesk<small>Orders · couriers · stock</small></div></div>
${PAGES.map((p) => `<a href="${p.url}" class="${p.id === id ? "on" : ""}"><svg viewBox="0 0 24 24"><path d="${p.icon}"/></svg>${esc(p.label)}</a>`).join("")}</nav>
<div class="top"><b>${esc(cur.label)}</b><span class="banner">Demo CRM with sample data · Ask Noa in English or Hebrew</span></div>
<main class="page-content">${BODY[id]}</main>
<script>
window.NickyConfig = {
  persistent: true,
  accent: "#0f9d8a",
  getToken: () => fetch("/token", { credentials: "same-origin" }).then(r => { if (!r.ok) throw new Error("token " + r.status); return r.text(); }),
  pages: ${JSON.stringify(PAGES.map(({ id, label, url }) => ({ id, label, url })))},
  currentPageId: () => ${JSON.stringify(id)}
};
</script>
<script src="${AGENT}/embed.js" async></script></body></html>`;
}

function uid(req, res) {
  const m = /(?:^|;\s*)demo_uid=([a-f0-9]{16})/.exec(req.headers.cookie || "");
  if (m) return m[1];
  const id = crypto.randomBytes(8).toString("hex");
  res.setHeader("Set-Cookie", "demo_uid=" + id + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000" + (req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""));
  return id;
}

http.createServer((req, res) => {
  const url = (req.url || "/").split("?")[0];
  if (url === "/token") {
    const id = uid(req, res);
    const now = Math.floor(Date.now() / 1000);
    res.writeHead(200, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
    return res.end(sign({ iss: ISSUER, aud: "chat-agent", sub: "demo-" + id, username: "", schoolId: "deliverydesk-demo", iat: now, exp: now + 300 }, priv));
  }
  if (url === "/" || url === "/app" || url === "/app/") { res.writeHead(302, { Location: "/app/dashboard" }); return res.end(); }
  const p = PAGES.find((x) => x.url === url);
  if (!p) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
  uid(req, res);
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache", "X-Frame-Options": "SAMEORIGIN" });
  res.end(page(p.id));
}).listen(PORT, "127.0.0.1", () => console.log("DeliveryDesk demo on 127.0.0.1:" + PORT + " (assistant from " + AGENT + ")"));
