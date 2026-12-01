"use strict";
// Turns an uploaded document into a help guide (Markdown) Nicky can read:
// Word (.docx), plain text (.txt) or Markdown (.md).
const zlib = require("zlib");

// Minimal zip reader (enough for .docx): returns the text of one entry.
function zipEntry(buf, wanted) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error("not a zip");
  let p = buf.readUInt32LE(e + 16);
  const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString("utf8");
    if (name === wanted) {
      const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28);
      const data = buf.slice(start, start + size);
      return (method === 8 ? zlib.inflateRawSync(data) : data).toString("utf8");
    }
    p += 46 + nl + xl + cl;
  }
  return null;
}

const unxml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

// Word document -> Markdown: headings, bullet lists, tables, paragraphs.
function docxToMarkdown(buf) {
  const xml = zipEntry(buf, "word/document.xml");
  if (!xml) throw new Error("not a Word file");
  const body = xml.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, (t) => {
    const rows = [...t.matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)].map((r) => [...r[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((c) => text(c[0]).replace(/\|/g, "/")));
    if (!rows.length) return "";
    const md = ["| " + rows[0].join(" | ") + " |", "|" + rows[0].map(() => " --- ").join("|") + "|", ...rows.slice(1).map((r) => "| " + r.join(" | ") + " |")].join("\n");
    return "<w:p><w:r><w:t>\u0000TABLE" + Buffer.from(md).toString("base64") + "</w:t></w:r></w:p>";
  });
  function text(x) {
    return unxml(x.replace(/<w:tab\/>/g, " ").replace(/<w:br\/>/g, " ").replace(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<[^>]+>/g, (_, t) => t || "")).replace(/\s+/g, " ").trim();
  }
  const out = [];
  for (const m of body.matchAll(/<w:p[ >][\s\S]*?<\/w:p>|<w:p\/>/g)) {
    const p = m[0];
    const t = text(p);
    if (!t) continue;
    if (t.startsWith("\u0000TABLE")) { out.push(Buffer.from(t.slice(6), "base64").toString("utf8")); continue; }
    const style = (/<w:pStyle w:val="([^"]+)"/.exec(p) || [])[1] || "";
    const h = /^(Heading|Titre|berschrift)?(\d)$/i.exec(style.replace(/^Heading/i, "Heading")) || /Heading(\d)/i.exec(style);
    if (/^Title$/i.test(style)) out.push("# " + t);
    else if (h) out.push("#".repeat(Math.min(4, Number(h[h.length - 1]) + 1)) + " " + t);
    else if (/<w:numPr>/.test(p) || /List/i.test(style)) out.push("- " + t);
    else out.push(t);
  }
  return out.join("\n\n").replace(/\n\n(- )/g, "\n$1").trim();
}

// Returns { name, text } for a guide file, or throws for files that are not documents.
function toGuide(fileName, buf) {
  const ext = (/\.([a-z0-9]+)$/i.exec(fileName) || [])[1];
  const e = ext ? ext.toLowerCase() : "";
  const base = String(fileName).replace(/\.[^.]+$/, "");
  const slug = base.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "guide";
  const title = base.replace(/[-_]+/g, " ").trim().slice(0, 120) || "Guide";
  let text;
  if (e === "md") text = buf.toString("utf8");
  else if (e === "txt") text = buf.toString("utf8");
  else if (e === "docx") text = docxToMarkdown(buf);
  else throw Object.assign(new Error("Documents: Word (.docx), text (.txt) or Markdown (.md)."), { status: 400 });
  text = text.replace(/\r\n/g, "\n").trim();
  if (!text) throw Object.assign(new Error(fileName + " has no text."), { status: 400 });
  if (!/^(pages:.*\n)?#\s/m.test(text.split("\n").slice(0, 3).join("\n"))) text = "# " + title + "\n\n" + text;
  return { name: slug + ".md", text: text + "\n" };
}

module.exports = { toGuide, docxToMarkdown, zipEntry };
