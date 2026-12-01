"use strict";
// Contact lists for campaigns: CSV or Excel (.xlsx), read on the server.
// The first row is the header. A phone column is required (phone, mobile,
// number, tel...). A name column is optional. Every other column becomes a
// variable the agent can use ({{column_name}} in the greeting/instructions).
const zlib = require("zlib");

const MAX_ROWS = 20000;

// ---------- CSV ----------
function parseCsv(text) {
  text = String(text).replace(/^﻿/, "");
  const delim = (text.split(/\r?\n/, 1)[0].match(/;/g) || []).length > (text.split(/\r?\n/, 1)[0].match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
      if (rows.length > MAX_ROWS + 1) break;
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

// ---------- XLSX (zip of XML files) ----------
function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("not a zip file");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = {};
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    p += 46 + nameLen + extraLen + commentLen;
    if (!/^xl\/(sharedStrings\.xml|workbook\.xml|worksheets\/sheet\d+\.xml|_rels\/workbook\.xml\.rels)$/.test(name)) continue;
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + csize);
    files[name] = method === 8 ? zlib.inflateRawSync(data, { maxOutputLength: 64 * 1024 * 1024 }) : data;
  }
  return files;
}
const unxml = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, d) => String.fromCharCode(+d)).replace(/&amp;/g, "&");
const colIndex = (ref) => { const letters = /^[A-Z]+/.exec(ref || "A")[0]; let n = 0; for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };

function parseXlsx(buf) {
  const files = unzip(buf);
  const shared = [];
  if (files["xl/sharedStrings.xml"]) {
    for (const si of String(files["xl/sharedStrings.xml"]).match(/<si>[\s\S]*?<\/si>/g) || []) shared.push(unxml((si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map((t) => t.replace(/<[^>]+>/g, "")).join("")));
  }
  // First sheet in workbook order.
  let sheet = "xl/worksheets/sheet1.xml";
  const wb = files["xl/workbook.xml"] && String(files["xl/workbook.xml"]);
  const rels = files["xl/_rels/workbook.xml.rels"] && String(files["xl/_rels/workbook.xml.rels"]);
  if (wb && rels) {
    const rid = (/<sheet [^>]*r:id="([^"]+)"/.exec(wb) || [])[1];
    const target = rid && (new RegExp('<Relationship [^>]*Id="' + rid + '"[^>]*Target="([^"]+)"').exec(rels) || new RegExp('<Relationship [^>]*Target="([^"]+)"[^>]*Id="' + rid + '"').exec(rels) || [])[1];
    if (target) sheet = "xl/" + target.replace(/^\/?xl\//, "").replace(/^\.\//, "");
  }
  const xml = files[sheet] || Object.entries(files).filter(([k]) => /worksheets\/sheet\d+\.xml$/.test(k)).map(([, v]) => v)[0];
  if (!xml) throw new Error("no worksheet");
  const rows = [];
  for (const r of String(xml).match(/<row[^>]*>[\s\S]*?<\/row>/g) || []) {
    const row = [];
    for (const c of r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
      const ref = (/ r="([A-Z]+\d+)"/.exec(c) || [])[1];
      const t = (/ t="([^"]+)"/.exec(c) || [])[1];
      let v = "";
      if (t === "inlineStr") v = unxml(((/<t[^>]*>([\s\S]*?)<\/t>/.exec(c) || [])[1]) || "");
      else {
        const raw = (/<v>([\s\S]*?)<\/v>/.exec(c) || [])[1];
        if (raw != null) v = t === "s" ? shared[Number(raw)] || "" : unxml(raw);
      }
      row[ref ? colIndex(ref) : row.length] = v;
    }
    rows.push(Array.from(row, (x) => (x == null ? "" : x)));
    if (rows.length > MAX_ROWS + 1) break;
  }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

// ---------- phone numbers ----------
// To E.164. Numbers without a country code use defaultCountry ("1" = US/Canada).
function toE164(raw, defaultCountry = "1") {
  let s = String(raw == null ? "" : raw).trim();
  if (/^\d+(\.\d+)?e\+?\d+$/i.test(s)) s = Number(s).toFixed(0);   // Excel scientific notation
  s = s.replace(/[\s().\- ]/g, "");
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (!s.startsWith("+")) {
    s = s.replace(/\D/g, "");
    if (defaultCountry === "1" && s.length === 11 && s.startsWith("1")) s = "+" + s;
    else if (s.length >= 6 && s.length <= 12) s = "+" + defaultCountry + s.replace(/^0+/, "");
    else return null;
  }
  return /^\+[1-9]\d{6,14}$/.test(s) ? s : null;
}

const key = (h) => String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);

// -> { contacts: [{ phone, name, variables }], skipped, problems: [] }
function readContacts(buf, filename, { defaultCountry = "1" } = {}) {
  const isXlsx = /\.xlsx$/i.test(filename || "") || (buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50);
  if (/\.xls$/i.test(filename || "")) throw Object.assign(new Error("Old .xls files are not supported. Save the sheet as .xlsx or CSV."), { status: 400 });
  let rows;
  try { rows = isXlsx ? parseXlsx(buf) : parseCsv(buf.toString("utf8")); }
  catch (e) { throw Object.assign(new Error("Could not read the file. Use CSV or Excel (.xlsx)."), { status: 400 }); }
  if (rows.length < 2) throw Object.assign(new Error("The file needs a header row and at least one contact."), { status: 400 });
  const header = rows[0].map(key);
  const phoneCol = header.findIndex((h) => /^(phone|phone_number|mobile|mobile_number|cell|number|tel|telephone|contact_number)$/.test(h));
  if (phoneCol < 0) throw Object.assign(new Error("No phone column found. Name a column \"phone\"."), { status: 400 });
  const nameCol = header.findIndex((h) => /^(name|full_name|contact_name|student|student_name)$/.test(h));
  const first = header.indexOf("first_name"), last = header.indexOf("last_name");
  const seen = new Set(); const contacts = []; let skipped = 0;
  for (const r of rows.slice(1, MAX_ROWS + 1)) {
    const phone = toE164(r[phoneCol], defaultCountry);
    if (!phone || seen.has(phone)) { skipped++; continue; }
    seen.add(phone);
    const name = String(nameCol >= 0 ? r[nameCol] : [first >= 0 ? r[first] : "", last >= 0 ? r[last] : ""].join(" ")).trim().slice(0, 120);
    const variables = {};
    header.forEach((h, i) => { if (h && i !== phoneCol && i !== nameCol && r[i] != null && String(r[i]).trim() !== "" && Object.keys(variables).length < 30) variables[h] = String(r[i]).trim().slice(0, 300); });
    contacts.push({ phone, name, variables });
  }
  return { contacts, skipped, total: rows.length - 1 };
}

module.exports = { readContacts, parseCsv, parseXlsx, toE164 };
