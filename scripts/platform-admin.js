"use strict";
// Creates a platform super admin and prints a link to set the password.
//   node scripts/platform-admin.js you@example.com "Your Name"
//   node scripts/platform-admin.js you@example.com "Your Name" --password 'at-least-10-chars'   (sets it now, no link)
// Needs DATABASE_URL (from .env) and db/platform.sql applied.
const config = require("../src/config");
const { createStore } = require("../src/platform/store");

(async () => {
  const args = process.argv.slice(2);
  const pi = args.indexOf("--password");
  const password = pi >= 0 ? String(args[pi + 1] || "") : "";
  if (pi >= 0) args.splice(pi, 2);
  if (pi >= 0 && password.length < 10) { console.error("The password must be at least 10 characters."); process.exit(1); }
  const [email, name = ""] = args;
  if (!email || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) { console.error('Usage: node scripts/platform-admin.js you@example.com "Your Name"'); process.exit(1); }
  const store = createStore({ connectionString: config.env.databaseUrl });
  if (!store) { console.error("DATABASE_URL is not set."); process.exit(1); }
  try {
    let u = await store.users.byEmail(email);
    if (u && u.role !== "super_admin") { console.error("That email belongs to a school account."); process.exit(1); }
    if (!u) u = await store.platform.addSuperAdmin({ email: email.toLowerCase(), name });
    if (password) {
      await store.users.setPassword(u.id, require("../src/admin").hashPassword(password));
      console.log("Super admin: " + u.email + " (password set, you can sign in now)");
      return;
    }
    const token = await store.tokens.create(u, u.status === "invited" ? "invite" : "reset", 72);
    const base = (config.env.publicUrl || "https://YOUR-DOMAIN").replace(/\/$/, "");
    console.log("Super admin: " + u.email);
    console.log("Set the password here (valid 72 hours, once):");
    console.log(base + "/app/set-password#token=" + token);
  } finally { await store.close(); }
})().catch((e) => { console.error("Failed: " + e.message); process.exit(1); });
