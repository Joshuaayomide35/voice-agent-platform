"use strict";
// Turns the client's knowledge-base export (Markdown docs + nav screenshots +
// 00-navigation-image-index.csv) into Nicky's help-guide folder.
//   node scripts/import-kb.js <outDir> <inDir> [<inDir> ...]
// For each doc: ties it to its CRM page (page id from the file name, plus the
// page address when that address belongs to one page only), removes the
// session-specific links (encID tokens that would not work for anyone else),
// adds the trigger phrases from the CSV for better search, and keeps only the
// screenshots that really exist (served by the agent at /kb-media/...).
const fs = require("fs");
const path = require("path");

const [outDir, ...inDirs] = process.argv.slice(2);
if (!outDir || !inDirs.length) { console.error("usage: node scripts/import-kb.js <outDir> <inDir>..."); process.exit(1); }

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = inDirs.flatMap(walk);
const mds = new Map(), imgs = new Map();
for (const f of files) {
  const b = path.basename(f);
  if (/\.md$/i.test(b) && !b.startsWith("_")) mds.set(b, f);
  if (/\.(png|jpe?g|webp|gif)$/i.test(b) && !/[\\/]raw[\\/]/.test(f)) imgs.set(b, f);
}
const csvFile = files.find((f) => /navigation-image-index\.csv$/i.test(f));

// --- tiny CSV reader (quotes supported) ---
function csv(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
const keywords = new Map(); // "03-staff" -> "add staff, new instructor, ..."
if (csvFile) {
  const rows = csv(fs.readFileSync(csvFile, "utf8"));
  const hd = rows.shift().map((x) => x.trim().toLowerCase());
  const iDoc = hd.indexOf("related kb doc"), iKw = hd.indexOf("keywords/trigger phrases");
  for (const r of rows) {
    const m = /([0-9]{2}-[a-z0-9-]+)\.md/i.exec(r[iDoc] || "");
    if (m && r[iKw]) keywords.set(m[1], r[iKw].trim());
  }
}

const slugOf = (name) => name.replace(/\.md$/i, "").replace(/^S?[A-Z]?\d{2}-/, "").replace(/-settings$/, "");
const pathOf = (txt) => {
  const m = /\*\*URL pattern:\*\*\s*`([^`]+)`/.exec(txt);
  if (!m || !m[1].startsWith("/")) return "";
  return m[1].split("?")[0].replace(/\/+$/, "");
};

// Which page addresses belong to exactly one main doc?
const pathCount = new Map();
for (const [name, f] of mds) {
  if (!/^\d{2}-/.test(name) || name.startsWith("00-")) continue;
  const p = pathOf(fs.readFileSync(f, "utf8"));
  if (p) pathCount.set(p, (pathCount.get(p) || 0) + 1);
}

fs.mkdirSync(path.join(outDir, "img"), { recursive: true });
let written = 0, imgsUsed = new Set(), linksRemoved = 0;
for (const [name, f] of [...mds].sort()) {
  let txt = fs.readFileSync(f, "utf8").replace(/\r/g, "");
  txt = txt.replace(/^---\n[\s\S]*?\n---\n+/, "");                       // YAML front matter
  // Session-specific links (encID): keep the words, drop the link.
  txt = txt.replace(/\[([^\]]*)\]\((https?:\/\/[^)\s]*encID[^)\s]*)\)/gi, (m, t) => { linksRemoved++; return t; });
  txt = txt.replace(/https?:\/\/\S*encID\S*/gi, () => { linksRemoved++; return "(session link removed: use the menu path)"; });
  // Images: keep only the ones that exist; they are served at /kb-media/<file>.
  txt = txt.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => {
    const b = path.basename(src);
    if (/^https:\/\//.test(src)) return m;
    if (!imgs.has(b)) return "";
    imgsUsed.add(b);
    return "![" + alt + "](/kb-media/" + b + ")";
  });
  const isMain = /^\d{2}-/.test(name) && !name.startsWith("00-");
  const isSettings = /^S[A-Z]?\d{2}-/.test(name) && !/^S00-/.test(name);
  const pages = [];
  if (isMain || isSettings) {
    pages.push(slugOf(name));
    const p = pathOf(txt);
    if (isMain && p && pathCount.get(p) === 1) pages.push(p);
  }
  const kw = keywords.get(name.replace(/\.md$/i, ""));
  const head = (pages.length ? "pages: " + pages.join(", ") + "\n" : "");
  const body = kw ? txt.replace(/^(# .+\n)/m, "$1\n**People ask this as:** " + kw + "\n") : txt;
  fs.writeFileSync(path.join(outDir, name), head + body.trim() + "\n");
  written++;
}
for (const b of imgsUsed) fs.copyFileSync(imgs.get(b), path.join(outDir, "img", b));
console.log(JSON.stringify({ guides: written, images: imgsUsed.size, sessionLinksRemoved: linksRemoved, withKeywords: keywords.size }));
