"use strict";
// Creates a platform super admin and prints a link to set the password.
//   node scripts/platform-admin.js you@example.com "Your Name"
// Needs DATABASE_URL (from .env) and db/platform.sql applied.
const config = require("../src/config");
const { createStore } = require("../src/platform/store");

(async () => {
  const [email, name = ""] = process.argv.slice(2);
  if (!email || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) { console.error('Usage: node scripts/platform-admin.js you@example.com "Your Name"'); process.exit(1); }
  const store = createStore({ connectionString: config.env.databaseUrl });
  if (!store) { console.error("DATABASE_URL is not set."); process.exit(1); }
  try {
    let u = await store.users.byEmail(email);
    if (u && u.role !== "super_admin") { console.error("That email belongs to a school account."); process.exit(1); }
    if (!u) u = await store.platform.addSuperAdmin({ email: email.toLowerCase(), name });
    const token = await store.tokens.create(u, u.status === "invited" ? "invite" : "reset", 72);
    const base = (config.env.publicUrl || "https://YOUR-DOMAIN").replace(/\/$/, "");
    console.log("Super admin: " + u.email);
    console.log("Set the password here (valid 72 hours, once):");
    console.log(base + "/app/set-password#token=" + token);
  } finally { await store.close(); }
})().catch((e) => { console.error("Failed: " + e.message); process.exit(1); });
