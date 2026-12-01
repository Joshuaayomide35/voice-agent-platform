"use strict";
// Serves the widget files: /embed.js (loaded by the CRM page) and /widget/
// (the chat window shown inside an iframe), with strict security headers.
const fs = require("fs");
const path = require("path");

const TYPES = { ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };

// Only these files are served. Nothing else in the folder is reachable.
const FILES = {
  "/embed.js": "embed.js",
  "/widget/": "widget/index.html",
  "/widget/index.html": "widget/index.html",
  "/widget/widget.js": "widget/widget.js",
  "/widget/widget.css": "widget/widget.css",
  "/widget/mic-worklet.js": "widget/mic-worklet.js",
};

function createStatic({ publicDir, settings, kbDir }) {
  const cache = new Map();
  function read(rel) {
    const file = path.join(publicDir, rel);
    const st = fs.statSync(file);
    const hit = cache.get(file);
    if (hit && hit.mtimeMs === st.mtimeMs) return hit;
    const entry = { body: fs.readFileSync(file), mtimeMs: st.mtimeMs, etag: '"' + st.size.toString(16) + "-" + Math.floor(st.mtimeMs).toString(16) + '"' };
    cache.set(file, entry);
    return entry;
  }

  function csp(req) {
    const host = /^[A-Za-z0-9.\-:\[\]]+$/.test(req.headers.host || "") ? req.headers.host : "";
    const allowed = settings().allowedOrigins;
    // Only the CRM (and this service's own pages) may show the chat window.
    const ancestors = allowed.length ? "'self' " + allowed.join(" ") : "*";
    return [
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self'",
      "img-src 'self' https: data: blob:",
      "media-src 'self' blob:",
      "connect-src 'self'" + (host ? " wss://" + host + " ws://" + host : ""),
      "frame-src https://player.vimeo.com https://www.youtube-nocookie.com",
      "frame-ancestors " + ancestors,
      "base-uri 'none'",
      "form-action 'none'",
    ].join("; ");
  }

  // Returns true if it handled the request.
  return function handle(req, res) {
    if (req.method !== "GET" && req.method !== "HEAD") return false;
    const url = (req.url || "/").split("?")[0];

    if (url === "/widget/config.json") {
      // Public look-and-feel only. Nothing secret here.
      const s = settings();
      const body = JSON.stringify({ agentName: s.agentName, ui: s.ui, retentionDays: s.saveHistory ? s.retentionDays : 0, silenceSeconds: s.silenceSeconds });
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff", "Access-Control-Allow-Origin": "*" });
      res.end(req.method === "HEAD" ? undefined : body);
      return true;
    }

    // Pictures, videos and PDFs stored with the help guides (config/kb/img/...).
    if (url.startsWith("/kb-media/") && kbDir && require("./kb-media").serve(req, res, kbDir, url)) return true;

    const rel = FILES[url];
    if (!rel) return false;
    let f;
    try { f = read(rel); } catch (_) { res.writeHead(404); res.end(); return true; }
    const headers = {
      "Content-Type": TYPES[path.extname(rel)] || "application/octet-stream",
      "Cache-Control": "no-cache",
      "ETag": f.etag,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin",
    };
    if (url === "/embed.js") headers["Cross-Origin-Resource-Policy"] = "cross-origin";
    if (rel.endsWith(".html")) {
      headers["Content-Security-Policy"] = csp(req);
      const players = '"https://player.vimeo.com" "https://www.youtube-nocookie.com"';
      headers["Permissions-Policy"] = "microphone=(self), camera=(), geolocation=(), fullscreen=(self " + players + "), autoplay=(self " + players + "), encrypted-media=(self " + players + "), picture-in-picture=(self " + players + ")";
    }
    if (req.headers["if-none-match"] === f.etag) { res.writeHead(304, headers); res.end(); return true; }
    res.writeHead(200, headers);
    res.end(req.method === "HEAD" ? undefined : f.body);
    return true;
  };
}

module.exports = { createStatic };
