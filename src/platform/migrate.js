"use strict";
// Moves Nicky's file knowledge base (config/kb) into the platform database as
// GLOBAL guides + media, and gives every school its in-app assistant (Nicky).
// Safe to run again: guides and files already imported are skipped.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { cleanName, kindOf } = require("../kb-media");

const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", webm: "video/webm", pdf: "application/pdf" };

async function migrateKb({ store, kbDir, mediaDir, log = () => {} }) {
  const out = { guides: 0, guidesSkipped: 0, media: 0, mediaSkipped: 0 };
  const existingDocs = new Set((await store.kb.listGlobal()).map((d) => (d.folder + "/" + d.name).toLowerCase()));
  const existingMedia = new Map((await store.media.list(null)).map((m) => [(m.folder + "/" + m.filename).toLowerCase(), m]));

  // 1) media: config/kb/img/<folder>/<file>
  const urlMap = new Map();
  const imgDir = path.join(kbDir, "img");
  const walkImg = (d, folder) => {
    let entries = []; try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return []; }
    return entries.flatMap((e) => {
      if (e.name.startsWith("_") || e.name.startsWith(".")) return [];
      if (e.isDirectory()) return folder ? [] : walkImg(path.join(d, e.name), e.name);
      return kindOf(e.name) ? [{ folder, name: e.name, full: path.join(d, e.name) }] : [];
    });
  };
  for (const f of walkImg(imgDir, "")) {
    const oldUrl = "/kb-media/" + (f.folder ? f.folder + "/" : "") + f.name;
    const key0 = (f.folder + "/" + (cleanName(f.name) || f.name)).toLowerCase();
    let m = existingMedia.get(key0);
    if (m) out.mediaSkipped++;
    else {
      const clean = cleanName(f.name);
      if (!clean) continue;
      const id = crypto.randomUUID();
      const ext = clean.split(".").pop();
      const key = "global/" + id + "." + ext;
      fs.mkdirSync(path.join(mediaDir, "global"), { recursive: true });
      fs.copyFileSync(f.full, path.join(mediaDir, key));
      m = await store.media.create(null, { id, folder: f.folder, filename: clean, mime: MIME[ext], size: fs.statSync(f.full).size, storageKey: key }, null);
      out.media++;
    }
    urlMap.set(oldUrl, `/kb-files/${m.id}/${m.filename}`);
  }

  // 2) guides: config/kb/**.md|json|txt (not img/, not _ files)
  const walk = (d, rel) => {
    let entries = []; try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return []; }
    return entries.flatMap((e) => {
      if (e.name.startsWith("_") || e.name.startsWith(".")) return [];
      const full = path.join(d, e.name);
      if (e.isDirectory()) return e.name === "img" ? [] : walk(full, rel ? rel + "/" + e.name : e.name);
      return /\.(md|json|txt)$/i.test(e.name) ? [{ folder: rel, name: e.name, full }] : [];
    });
  };
  const rewrite = (text) => text.replace(/\/kb-media\/[A-Za-z0-9_\/.-]+/g, (u) => urlMap.get(u) || u);
  for (const f of walk(kbDir, "")) {
    const k = (f.folder + "/" + f.name).toLowerCase();
    if (existingDocs.has(k)) { out.guidesSkipped++; continue; }
    const content = rewrite(fs.readFileSync(f.full, "utf8"));
    if (content.length > 400000) { log("skipped_too_long", f.name); continue; }
    await store.kb.createGlobal({ folder: f.folder, name: f.name, format: /\.json$/i.test(f.name) ? "json" : /\.txt$/i.test(f.name) ? "txt" : "md", content }, null);
    out.guides++;
  }
  return out;
}

async function ensureAllInApp({ store, agentsApi }) {
  let made = 0;
  for (const s of await store.platform.schools()) {
    const had = await store.agents.inAppAssistant(s.id);
    if (!had) { await agentsApi.ensureInApp(s.id, null); made++; }
  }
  return made;
}

module.exports = { migrateKb, ensureAllInApp };
