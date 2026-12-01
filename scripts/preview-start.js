"use strict";
// Start command for preview hosting (Render + Supabase). Not used on Azure.
//   1. creates/updates the tables (safe to run again)
//   2. Phase 2 migration: global guides + one in-app assistant per school (safe to run again)
//   3. first Platform Admin from PLATFORM_ADMIN_EMAIL + PLATFORM_ADMIN_PASSWORD (only if that email has no account yet)
//   4. starts the normal service
const path = require("path");
const { execFileSync } = require("child_process");
const config = require("../src/config");
const { setupDatabase } = require("./db-setup");

(async () => {
  const url = config.env.databaseUrl;
  if (!url) { console.error("DATABASE_URL is not set."); process.exit(1); }
  await setupDatabase(url);
  execFileSync(process.execPath, [path.join(__dirname, "platform-migrate.js")], { stdio: "inherit" });

  const email = String(process.env.PLATFORM_ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.PLATFORM_ADMIN_PASSWORD || "");
  if (email && password) {
    const { createStore } = require("../src/platform/store");
    const { hashPassword } = require("../src/admin");
    const store = createStore({ connectionString: url, poolMax: 1 });
    try {
      if (await store.users.byEmail(email)) console.log("platform_admin exists: " + email);
      else if (password.length < 10) console.error("PLATFORM_ADMIN_PASSWORD must be at least 10 characters; admin not created.");
      else {
        const u = await store.platform.addSuperAdmin({ email, name: process.env.PLATFORM_ADMIN_NAME || "" });
        await store.users.setPassword(u.id, hashPassword(password));
        console.log("platform_admin created: " + email);
      }
    } finally { await store.close(); }
  }
  require("../src/server").start();
})().catch((e) => { console.error("Preview start failed: " + e.message); process.exit(1); });
