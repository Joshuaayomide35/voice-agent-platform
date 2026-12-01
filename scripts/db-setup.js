"use strict";
// Creates or updates the database tables (db/schema.sql + db/platform.sql).
// Safe to run again. For hosted Postgres like Supabase where psql and the
// Azure role setup are not used.
//   DATABASE_URL=postgres://... node scripts/db-setup.js
const fs = require("fs");
const path = require("path");
const config = require("../src/config");
const { pgOptions } = require("../src/pg-options");

async function setupDatabase(connectionString, log = console.log) {
  const { Client } = require("pg");
  const client = new Client({ ...pgOptions(connectionString), connectionTimeoutMillis: Math.max(10000, Number(process.env.DB_CONNECT_TIMEOUT_MS) || 0) });
  await client.connect();
  try {
    for (const f of ["schema.sql", "platform.sql"]) {
      await client.query(fs.readFileSync(path.join(__dirname, "..", "db", f), "utf8"));
      log("db_setup " + f + " ok");
    }
  } finally { await client.end(); }
}

if (require.main === module) {
  const url = config.env.databaseUrl;
  if (!url) { console.error("DATABASE_URL is not set."); process.exit(1); }
  setupDatabase(url).catch((e) => { console.error("Database setup failed: " + e.message); process.exit(1); });
}

module.exports = { setupDatabase };
