"use strict";
// Pictures, videos and PDFs that belong to the help guides.
// Stored in config/kb/img/ (shared) or config/kb/img/<Folder-slug>/ (one guide
// folder), served at /kb-media/<file> or /kb-media/<Folder-slug>/<file>.
const fs = require("fs");
const path = require("path");

const TYPES = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
  mp4: "video/mp4", webm: "video/webm", pdf: "application/pdf",
};
const MAX_BYTES = 50 * 1024 * 1024;
const FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
// /kb-media/<file> or /kb-media/<slug>/<file>
const URL_RE = /^\/kb-media\/(?:([A-Za-z0-9_-]{1,60})\/)?([A-Za-z0-9][A-Za-z0-9._-]{0,119}\.(png|jpe?g|webp|gif|mp4|webm|pdf))$/i;

const slug = (folder) => String(folder || "").trim().replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const ext = (f) => (/\.([A-Za-z0-9]+)$/.exec(f) || [])[1] ? /\.([A-Za-z0-9]+)$/.exec(f)[1].toLowerCase() : "";
const kindOf = (f) => { const e = ext(f); return /^(mp4|webm)$/.test(e) ? "video" : e === "pdf" ? "pdf" : TYPES[e] ? "image" : null; };

// A safe file name from what the admin uploaded ("My Screen 1.PNG" -> "my-screen-1.png").
function cleanName(name) {
  const e = ext(name);
  if (!TYPES[e]) return null;
  const base = String(name).slice(0, -(e.length + 1)).toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "file";
  return base + "." + (e === "jpeg" ? "jpg" : e);
}

function dirFor(kbDir, folder) {
  const s = slug(folder);
  return s ? path.join(kbDir, "img", s) : path.join(kbDir, "img");
}

function list(kbDir, folder) {
  const d = dirFor(kbDir, folder), s = slug(folder);
  let names = [];
  try { names = fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile() && FILE_RE.test(e.name) && kindOf(e.name)).map((e) => e.name); } catch (_) {}
  return names.sort().map((n) => {
    const st = fs.statSync(path.join(d, n));
    return { name: n, kind: kindOf(n), url: "/kb-media/" + (s ? s + "/" : "") + n, size: st.size, updated: st.mtime };
  });
}

function save(kbDir, folder, name, buf) {
  const n = cleanName(name);
  if (!n) throw Object.assign(new Error("Only pictures (PNG, JPG, WEBP, GIF), videos (MP4, WEBM) and PDF files."), { status: 400 });
  if (!buf.length) throw Object.assign(new Error("The file is empty."), { status: 400 });
  const d = dirFor(kbDir, folder);
  fs.mkdirSync(d, { recursive: true });
  // Never overwrite silently: add -2, -3 ...
  let final = n, i = 2;
  while (fs.existsSync(path.join(d, final))) final = n.replace(/(\.[a-z0-9]+)$/, "-" + i++ + "$1");
  fs.writeFileSync(path.join(d, final), buf);
  const s = slug(folder);
  return { name: final, kind: kindOf(final), url: "/kb-media/" + (s ? s + "/" : "") + final, size: buf.length };
}

function remove(kbDir, folder, name) {
  if (!FILE_RE.test(name) || !kindOf(name)) return false;
  const f = path.join(dirFor(kbDir, folder), name);
  const bin = path.join(kbDir, "img", "_deleted");
  if (!fs.existsSync(f)) return false;
  fs.mkdirSync(bin, { recursive: true });
  fs.renameSync(f, path.join(bin, Date.now() + "-" + (slug(folder) ? slug(folder) + "--" : "") + name)); // kept for undo
  return true;
}

// Serves /kb-media/... with Range support (Safari needs it for video).
function serve(req, res, kbDir, url) {
  const m = URL_RE.exec(url);
  if (!m) return false;
  const file = path.join(kbDir, "img", m[1] || "", m[2]);
  let st;
  try { st = fs.statSync(file); } catch (_) { res.writeHead(404); res.end(); return true; }
  const type = TYPES[m[3].toLowerCase()];
  const base = { "Content-Type": type, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
  if (type === "application/pdf") base["Content-Disposition"] = "inline";
  const r = /^bytes=(\d*)-(\d*)$/.exec((req.headers && req.headers.range) || "");
  if (r && (r[1] || r[2])) {
    let start = r[1] ? Number(r[1]) : Math.max(0, st.size - Number(r[2]));
    let end = r[1] && r[2] ? Math.min(Number(r[2]), st.size - 1) : st.size - 1;
    if (start > end || start >= st.size) { res.writeHead(416, { "Content-Range": "bytes */" + st.size }); res.end(); return true; }
    res.writeHead(206, { ...base, "Content-Range": "bytes " + start + "-" + end + "/" + st.size, "Content-Length": end - start + 1 });
    if (req.method === "HEAD") return res.end(), true;
    fs.createReadStream(file, { start, end }).pipe(res);
    return true;
  }
  res.writeHead(200, { ...base, "Content-Length": st.size });
  if (req.method === "HEAD") return res.end(), true;
  if (st.size <= 2 * 1024 * 1024) res.end(fs.readFileSync(file));   // pictures: one go
  else fs.createReadStream(file).pipe(res);                          // videos: streamed
  return true;
}

module.exports = { list, save, remove, serve, slug, cleanName, kindOf, URL_RE, MAX_BYTES };
