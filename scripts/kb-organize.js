"use strict";
// Sorts help guides that sit loose in the knowledge base folder into folders
// that match the CRM menu (from each guide's "Page location" line).
// Safe to run again: only loose guides are moved; folders, img/ and Training/ stay.
//   node scripts/kb-organize.js <kb folder>          (default config/kb)
//   node scripts/kb-organize.js <kb folder> --dry    show what would move
const fs = require("fs");
const path = require("path");

const dir = path.resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : path.join(__dirname, "..", "config", "kb"));
const dry = process.argv.includes("--dry");

// Menu area -> folder name (letters, numbers, spaces, - and _ only).
const FOLDER = {
  "account management": "Account Management", configuration: "Configuration", communication: "Communication",
  scheduling: "Scheduling", "student account": "Students", "advanced search": "Students", "new student enrollment": "Students",
  "student leads": "Students", classroom: "Classroom", invoice: "Invoicing", "report center": "Reports", help: "Help", ai: "AI",
};

function folderFor(file, text) {
  if (/^(00-|S00-)/.test(file)) return "Start Here";
  const m = text.match(/\*\*Page location:\*\*\s*([^>\n]+)/);
  if (!m) return null;
  return FOLDER[m[1].trim().toLowerCase()] || null;
}

let moved = 0, skipped = [];
for (const f of fs.readdirSync(dir)) {
  const full = path.join(dir, f);
  if (!fs.statSync(full).isFile() || !/\.(md|json)$/i.test(f)) continue;
  const to = folderFor(f, fs.readFileSync(full, "utf8"));
  if (!to) { skipped.push(f); continue; }
  const dest = path.join(dir, to, f);
  console.log((dry ? "would move " : "moved ") + f + "  ->  " + to + "/");
  if (!dry) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.renameSync(full, dest); }
  moved++;
}
console.log("\n" + moved + " guides " + (dry ? "to move" : "moved") + (skipped.length ? "; left where they are: " + skipped.join(", ") : "") + ".");
