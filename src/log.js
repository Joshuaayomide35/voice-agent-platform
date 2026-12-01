"use strict";
// Structured, content-free logging. Never pass message text, transcripts,
// tokens, user IDs or school IDs to these functions: only event names,
// random session ids, counts, durations and error codes.

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const min = LEVELS[(process.env.LOG_LEVEL || "info").toLowerCase()] || LEVELS.info;

function write(level, event, fields) {
  if (LEVELS[level] < min) return;
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...(fields || {}) });
  (level === "error" || level === "warn" ? process.stderr : process.stdout).write(line + "\n");
}

module.exports = {
  debug: (e, f) => write("debug", e, f),
  info: (e, f) => write("info", e, f),
  warn: (e, f) => write("warn", e, f),
  error: (e, f) => write("error", e, f),
};
