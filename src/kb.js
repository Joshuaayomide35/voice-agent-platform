"use strict";
// Knowledge base: the help guides Nicky reads with her tools.
// Lives on the server in config/kb/ (or KB_DIR). Re-read when files change.
//
// Accepted files:
//   *.json  { "id", "title", "pages": ["page-id"], "content", "faqs": [{ "q", "a" }],
//             "media": [{ "type": "video|image|article", "title", "url" }] }
//           (the demo format { "page", "content", "faqs", "links" } also works)
//   *.md / *.txt  plain text; title = first "# heading" or the file name.
//                 Optional first line "pages: students, calendar" ties it to pages.
const fs = require("fs");
const path = require("path");
const log = require("./log");

const STOP = new Set("a an and are as at be but by can do does for from how i if in into is it its me my of on or our so that the their them then there these this to was we what when where which who why will with you your please want need help".split(" "));
const MAX_CONTENT_RESULT = 6000;
const MAX_CARDS = 6;

const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const stem = (w) => w.length > 4 ? w.replace(/(ing|ed|es|s)$/, "") : w;
function terms(q) {
  return clean(q).toLowerCase().replace(/[^a-z0-9À-ɏ\s]/g, " ").split(" ").filter((w) => w.length > 1 && !STOP.has(w)).map(stem);
}

// Page ids like "student-account/files" (one guide, several tabs) use the guide of "student-account".
const baseId = (id) => { const s = String(id || ""); return s.startsWith("/") ? s : s.split("/")[0]; };

// ---------- media safety ----------
const KB_MEDIA_FILES = require("./kb-media").URL_RE;
// Platform media (database knowledge): /kb-files/<uuid>/<name>.<ext>
const KB_MEDIA_DB = /^\/kb-files\/([0-9a-f-]{36})\/([A-Za-z0-9][A-Za-z0-9._-]{0,119}\.(png|jpe?g|webp|gif|mp4|webm|pdf))$/i;
const KB_MEDIA = { exec: (u) => KB_MEDIA_FILES.exec(u) || KB_MEDIA_DB.exec(u) };
function videoEmbed(url) {
  let m = /^https:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{5,12})(?:[/?#]|$)/i.exec(url);
  if (m) return "https://player.vimeo.com/video/" + m[1];
  m = /^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{6,15})/i.exec(url);
  if (m) return "https://www.youtube-nocookie.com/embed/" + m[1];
  return null;
}
const httpsUrl = (u) => { try { const x = new URL(String(u)); return x.protocol === "https:" ? x.href : null; } catch (_) { return null; } };

// Turns a media entry into a safe card, or null if the URL is not allowed.
function card(media) {
  if (!media || typeof media !== "object") return null;
  const title = clean(media.title).slice(0, 140);
  // Screenshots stored with the guides (config/kb/img), served by the agent itself.
  const own = KB_MEDIA.exec(String(media.url || ""));
  if (own) {
    const e = own[3].toLowerCase();
    if (/^(mp4|webm)$/.test(e)) return { type: "video", title: title || "Video", url: media.url, file: true };
    if (e === "pdf") return { type: "article", title: title || "PDF", url: media.url };
    return { type: "image", title, url: media.url };
  }
  const url = httpsUrl(media.url || media.embed);
  if (!url) return null;
  const type = String(media.type || "article").toLowerCase();
  if (type === "video") {
    const embed = videoEmbed(url) || videoEmbed(httpsUrl(media.embed) || "");
    return embed ? { type: "video", title, embed, url } : { type: "article", title: title || "Video", url };
  }
  if (type === "image") return { type: "image", title, url };
  return { type: "article", title: title || url, url };
}

// ---------- loading ----------
function fromJson(obj, file) {
  const id = clean(obj.id || obj.page || path.basename(file).replace(/\.[^.]+$/, ""));
  const pages = Array.isArray(obj.pages) ? obj.pages.map(clean).filter(Boolean) : obj.page ? [clean(obj.page)] : [];
  const faqs = Array.isArray(obj.faqs) ? obj.faqs.filter((f) => f && f.q && f.a).map((f) => ({ q: clean(f.q), a: clean(f.a) })) : [];
  const media = (Array.isArray(obj.media) ? obj.media : Array.isArray(obj.links) ? obj.links : []).map(card).filter(Boolean);
  return { id, title: clean(obj.title) || id, pages, content: String(obj.content || "").trim(), faqs, media };
}

function fromText(txt, file) {
  let lines = txt.replace(/\r/g, "").split("\n");
  let pages = [];
  if (/^pages\s*:/i.test(lines[0] || "")) { pages = lines[0].split(":")[1].split(",").map(clean).filter(Boolean); lines = lines.slice(1); }
  const h = lines.find((l) => /^#\s+/.test(l));
  const id = path.basename(file).replace(/\.[^.]+$/, "");
  const media = [];
  // Markdown links/images to Vimeo, YouTube or images become cards.
  for (const m of txt.matchAll(/(!?)\[([^\]]*)\]\((https:\/\/[^)\s]+|\/kb-media\/[^)\s]+|\/kb-files\/[^)\s]+)\)/g)) {
    const type = m[1] ? "image" : videoEmbed(m[3]) ? "video" : "article";
    const c = card({ type, title: m[2], url: m[3] });
    if (c) media.push(c);
  }
  const loc = /\*\*(?:Page location|Menu path):\*\*\s*(.+)/i.exec(txt);
  return { id, title: h ? clean(h.replace(/^#\s+/, "")) : id, pages, content: lines.join("\n").trim(), faqs: [], media, location: loc ? clean(loc[1].replace(/\(.*?\)/g, "")) : "" };
}

// Long guides are split at their headings, so a question about one field finds
// that part of the guide instead of only the first paragraph.
function sectionsOf(d) {
  const parts = d.content.split(/\n(?=#{2,4}\s)/);
  return parts.map((text, i) => {
    const head = i === 0 ? d.title : clean((text.match(/^#{2,4}\s+(.+)/) || [])[1] || d.title);
    return { head, text: text.trim(), low: " " + clean(text).toLowerCase().replace(/[^a-z0-9À-ɏ\s]/g, " ").replace(/\s+/g, " ") + " ", terms: terms(text), headTerms: terms(head) };
  }).filter((s) => s.text);
}

// After an answer: the guide whose menu path the answer names best.
const norm = (x) => " " + String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " ";
function pickCards(candidates, answer) {
  const a = norm(answer);
  let best = null, bestScore = 0;
  for (const c of candidates || []) {
    const segs = String(c.location || c.title).split(/>|\/|—|\|/).map((x) => norm(x)).filter((x) => x.trim().length > 2);
    if (!segs.length || !a.includes(segs[segs.length - 1])) continue;   // the page itself must be named
    const score = segs.filter((x) => a.includes(x)).length;
    if (score > bestScore) { best = c; bestScore = score; }
  }
  if (!best) return [];
  const m = best.media;
  return m.filter((x) => x.type !== "article").concat(m.filter((x) => x.type === "article").slice(0, 1)).slice(0, MAX_CARDS);
}

// dir: guides as files (Nicky). source: guides from the platform database,
// a function returning { stamp, items: [{ file, raw }] } (already loaded).
function createKB({ dir, source }) {
  let cache = { stamp: "", docs: [] };

  function stampOf(files) {
    return files.map((f) => { try { const s = fs.statSync(f); return f + ":" + s.mtimeMs + ":" + s.size; } catch (_) { return f; } }).join("|");
  }

  function docs() {
    if (source) return build(source());
    let files = [];
    try {
      // Guides can be sorted into folders (e.g. Students/, Scheduling/, Training/).
      // "img" holds screenshots; names starting with _ or . are skipped.
      const walk = (d, depth) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
        if (e.name.startsWith("_") || e.name.startsWith(".")) return [];
        const full = path.join(d, e.name);
        if (e.isDirectory()) return depth < 4 && e.name !== "img" ? walk(full, depth + 1) : [];
        return /\.(json|md|txt)$/i.test(e.name) ? [full] : [];
      });
      files = walk(dir, 0).sort();
    } catch (_) { return []; }
    const stamp = stampOf(files);
    if (stamp === cache.stamp) return cache.docs;
    return build({ stamp, items: files.map((f) => ({ file: path.relative(dir, f).split(path.sep).join("/"), path: f })) });
  }

  function build({ stamp, items }) {
    if (stamp === cache.stamp) return cache.docs;
    const out = [];
    for (const it of items) {
      const f = it.file;
      try {
        const raw = it.raw !== undefined ? it.raw : fs.readFileSync(it.path, "utf8");
        const d = /\.json$/i.test(f) ? fromJson(JSON.parse(raw), f) : fromText(raw, f);
        d.file = f;
        d.name = path.basename(f);
        d.terms = terms([d.title, d.content, d.faqs.map((x) => x.q + " " + x.a).join(" ")].join(" "));
        d.titleTerms = terms(d.title);
        d.faqTerms = terms(d.faqs.map((x) => x.q).join(" "));
        d.sections = sectionsOf(d);
        out.push(d);
      } catch (e) {
        log.warn("kb_file_invalid", { file: path.basename(f), msg: String(e.message).slice(0, 120) });
      }
    }
    // How rare each word is across all guide sections: rare words matter more.
    const df = new Map(); let nSec = 0;
    for (const d of out) for (const sec of d.sections) { nSec++; for (const w of new Set(sec.terms)) df.set(w, (df.get(w) || 0) + 1); }
    out.idf = (w) => Math.log(1 + nSec / (1 + (df.get(w) || 0)));
    cache = { stamp, docs: out };
    log.info("kb_loaded", { documents: out.length });
    return out;
  }

  // Best paragraph for the snippet.
  function snippet(d, t) {
    const paras = d.content.split(/\n\s*\n|(?<=\.)\s+(?=[A-Z])/).map(clean).filter(Boolean);
    let best = paras[0] || "", score = -1;
    for (const p of paras) {
      const low = p.toLowerCase();
      const s = t.reduce((a, w) => a + (low.includes(w) ? 1 : 0), 0);
      if (s > score) { score = s; best = p; }
    }
    return best.length > 600 ? best.slice(0, 600) + "..." : best;
  }

  // Everyday words admins use, mapped to the words the guides use.
  const SYNONYMS = { instructor: ["staff"], teacher: ["staff"], employee: ["staff"], car: ["vehicle"], truck: ["vehicle"], permission: ["right"], allow: ["right"], allowed: ["right"],
    text: ["sms"], texting: ["sms"], owe: ["balance", "billing"], paid: ["payment", "billing"], logo: ["company"], lesson: ["appointment", "schedul"], book: ["schedul", "appointment"] };
  function search(query, currentPage) {
    const t0 = terms(query);
    const t = t0.concat(...t0.map((w) => (SYNONYMS[w] || []).filter((x) => !t0.includes(x))));
    if (!t.length) return { results: [], cards: [] };
    if (docs().some((d) => d.sections && d.sections.length > 1)) return searchSections(t, currentPage, query);
    const scored = [];
    for (const d of docs()) {
      let s = 0;
      for (const w of t) {
        const n = d.terms.filter((x) => x === w || (w.length > 3 && x.startsWith(w))).length;
        s += Math.min(n, 3);
        if (d.titleTerms.includes(w)) s += 4;
        if (d.faqTerms.includes(w)) s += 2;
      }
      if (s > 0 && currentPage && d.pages.includes(baseId(currentPage))) s += 1;
      if (s > 0) scored.push({ d, s });
    }
    scored.sort((a, b) => b.s - a.s);
    const top = scored.slice(0, 4);
    const results = top.map(({ d }) => {
      const faq = d.faqs.find((f) => terms(f.q).some((w) => t.includes(w)));
      return {
        guide: d.title,
        pages: d.pages,
        text: snippet(d, t),
        ...(faq ? { faq: faq.q + " " + faq.a } : {}),
        media: d.media.map((m) => m.type + ": " + m.title),
      };
    });
    const cards = top.slice(0, 2).flatMap(({ d }) => d.media).slice(0, MAX_CARDS);
    return { results, cards };
  }

  // Section-level search: best matching parts of the guides (max 2 per guide).
  function searchSections(t, currentPage, query) {
    // Word pairs from the question ("new instructor", "bulk sms"): a section with the exact pair is a strong match.
    const words = clean(query).toLowerCase().replace(/[^a-z0-9À-ɏ\s]/g, " ").split(" ").filter((w) => w.length > 1 && !STOP.has(w));
    const pairs = words.slice(1).map((w, i) => " " + words[i] + " " + w.replace(/s$/, ""));
    const scored = [];
    const all = docs(), idf = all.idf || (() => 1);
    // How-to questions: the main page guides come first. Page-settings ("gear") guides
    // win only when the question is about customising; coaching scripts rank a bit lower.
    const aboutSettings = /\b(setting|gear|hide|show|column|default|permission|right|custom|help text)/i.test(query);
    const weight = (d) => (/^S[A-Z]?\d/.test(d.name || "") && !aboutSettings ? 0.6 : /^00-(welcome|discovery|onboarding)/.test(d.name || "") ? 0.7 : 1);
    for (const d of all) {
      const wgt = weight(d);
      const docBonus = t.reduce((a, w) => a + (d.titleTerms.includes(w) ? 2 * idf(w) : 0), 0) + (currentPage && d.pages.includes(baseId(currentPage)) ? 2 : 0);
      for (const sec of d.sections) {
        let s = 0, hits = 0;
        for (const w of t) {
          const n = sec.terms.filter((x) => x === w || (w.length > 3 && x.startsWith(w))).length;
          if (n) hits++;
          s += Math.min(n, 3) * idf(w);
          if (sec.headTerms.includes(w)) s += 2 * idf(w);
        }
        // Sections that match more of the question's words win.
        for (const p of pairs) if (sec.low.includes(p)) s += 6;
        // The question names this exact field or topic (all words of the heading).
        const hw = sec.headTerms.filter((w) => !/^\d/.test(w));
        if (hw.length && hw.length <= 4 && hw.every((w) => t.includes(w))) s += 5 * hw.length;
        if (s > 0) scored.push({ d, sec, s: (s * (0.5 + hits / t.length) + docBonus) * wgt });
      }
    }
    scored.sort((a, b) => b.s - a.s);
    const perDoc = new Map(), top = [];
    for (const x of scored) {
      const n = perDoc.get(x.d) || 0;
      if (n >= 2) continue;
      perDoc.set(x.d, n + 1); top.push(x);
      if (top.length >= 5) break;
    }
    const results = top.map(({ d, sec }) => ({
      guide: d.title,
      section: sec.head,
      pages: d.pages,
      text: sec.text.length > 1500 ? sec.text.slice(0, 1500) + "..." : sec.text,
      media: d.media.map((m) => m.type + ": " + m.title),
    }));
    const docsTop = [...new Set(top.map((x) => x.d))];
    // Videos and screenshots first; at most one page link, so the chat stays tidy.
    // Only one guide's media, so the screenshot fits the answer: the best-ranked
    // page guide whose title matches the question, else the best page guide.
    // Overview docs (00-...) only link to everything, so they never supply cards.
    // Screenshots are not sent now: the chat picks them after Nicky has answered,
    // from the guide whose menu path she actually named (see pickCards).
    const candidates = docsTop.filter((d) => !/^00-/.test(d.name || "") && d.media.length)
      .map((d) => ({ title: d.title, location: d.location || d.title, media: d.media }));
    const cards = [];
    return { results, cards, candidates };
  }

  function pageHelp(pageId) {
    pageId = baseId(pageId);
    const list = docs().filter((d) => pageId && d.pages.includes(pageId));
    if (!list.length) return { found: false, result: { found: false, note: "There is no help guide for this page. Use scan_page to read the screen, or search_site." }, cards: [] };
    let content = list.map((d) => "## " + d.title + "\n" + d.content).join("\n\n");
    if (content.length > MAX_CONTENT_RESULT) content = content.slice(0, MAX_CONTENT_RESULT) + "\n...(trimmed; use search_site for more)";
    const faqs = list.flatMap((d) => d.faqs).slice(0, 12);
    const media = list.flatMap((d) => d.media);
    return {
      found: true,
      result: {
        found: true, guides: list.map((d) => d.title), content, faqs,
        media: media.map((m) => m.type + ": " + m.title),
        note: "The media listed is now shown to the admin in the chat. Mention it briefly; do not read URLs aloud.",
      },
      cards: media.slice(0, MAX_CARDS),
    };
  }

  return { docs, search, pageHelp, pickCards };
}

module.exports = { pickCards, createKB, card, videoEmbed, terms };
