"use strict";
// Phase 2 migration (safe to run again):
//   1. Copies Nicky's file guides and media (config/kb) into the platform as GLOBAL knowledge.
//   2. Gives every school its in-app assistant agent (Nicky), from today's Nicky prompt and settings.
// Run on the server:  cd /opt/nicky-service && sudo -u nicky node scripts/platform-migrate.js
const path = require("path");
const config = require("../src/config");
const { createPlatform } = require("../src/platform");
const { migrateKb, ensureAllInApp } = require("../src/platform/migrate");

(async () => {
  const env = config.env;
  const p = createPlatform({ env, publicDir: env.publicDir, config, verifySso: () => { throw new Error("no"); }, testTokens: null, voices: { list: async () => ({ ids: [] }) } });
  if (!p.store) { console.error("DATABASE_URL is not set."); process.exit(1); }
  try {
    const mediaDir = env.platformMediaDir || path.join(__dirname, "..", "config", "platform-media");
    const r = await migrateKb({ store: p.store, kbDir: env.kbDir, mediaDir, log: (a, b) => console.log(a, b) });
    console.log(`Guides imported: ${r.guides} (already there: ${r.guidesSkipped}). Media imported: ${r.media} (already there: ${r.mediaSkipped}).`);
    const n = await ensureAllInApp({ store: p.store, agentsApi: p.agentsApi });
    console.log(`In-app assistants created: ${n}.`);
  } finally { await p.store.close(); }
})().catch((e) => { console.error("Failed: " + e.message); process.exit(1); });
