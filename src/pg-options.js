"use strict";
// Pool options shared by chat history and the platform store.
// Azure (local Postgres) is unchanged: no SSL settings unless asked for.
// Hosted Postgres (Supabase, Render, Neon...) needs SSL:
//   DATABASE_SSL=require    encrypted, server certificate not checked (Supabase default CA is not in Node's list)
//   DATABASE_SSL=verify     encrypted and certificate checked (DATABASE_SSL_CA=/path/to/ca.pem optional)
//   DATABASE_SSL=off        never use SSL
// Not set: SSL "require" is turned on by itself for *.supabase.co / *.supabase.com hosts.
const fs = require("fs");

function sslMode(connectionString) {
  const m = String(process.env.DATABASE_SSL || "").trim().toLowerCase();
  if (m) return m;
  try {
    const h = new URL(connectionString).hostname;
    if (/(^|\.)supabase\.(co|com)$/.test(h)) return "require";
  } catch (_) {}
  return "";
}

function pgOptions(connectionString) {
  const mode = sslMode(connectionString);
  const timeout = Number(process.env.DB_CONNECT_TIMEOUT_MS) || 3000;
  if (!mode || mode === "default") return { connectionString, connectionTimeoutMillis: timeout };
  // pg reads sslmode from the URL and it would override our ssl object, so drop it.
  let cs = connectionString;
  try { const u = new URL(connectionString); u.searchParams.delete("sslmode"); cs = u.toString(); } catch (_) {}
  if (mode === "off" || mode === "disable") return { connectionString: cs, ssl: false, connectionTimeoutMillis: timeout };
  if (mode === "verify" || mode === "verify-full") {
    const ssl = { rejectUnauthorized: true };
    if (process.env.DATABASE_SSL_CA) ssl.ca = fs.readFileSync(process.env.DATABASE_SSL_CA, "utf8");
    return { connectionString: cs, ssl, connectionTimeoutMillis: timeout };
  }
  return { connectionString: cs, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: timeout };
}

module.exports = { pgOptions, sslMode };
