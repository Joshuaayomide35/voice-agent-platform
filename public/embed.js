/*!
 * Nicky help assistant: embed script.
 * Add to the CRM admin pages:
 *
 *   <script>
 *     window.NickyConfig = {
 *       getToken: () => fetch("/api/nicky-token", { credentials: "same-origin" }).then(r => r.text()),
 *       pages: [{ id: "dashboard", label: "Dashboard", url: "/admin/dashboard" }, ...],
 *       currentPageId: () => "dashboard"          // optional; default: match location to pages[].url
 *     };
 *   </script>
 *   <script src="https://agent.yourdomain.com/embed.js" async></script>
 *
 * Optional NickyConfig keys: navigate(id) for single-page apps, scanRoot (CSS
 * selector of the main content), includeFieldValues / includeTableRows (both
 * false by default so typed values and student rows are not sent to the AI),
 * accent, position ("right" | "left"), zIndex.
 */
(function () {
  "use strict";
  if (window.__nickyLoaded) return;
  window.__nickyLoaded = true;

  // ---------- Persistent mode, inner page ----------
  // In persistent mode the CRM pages load inside a full-screen frame and Nicky
  // lives outside it, so she never reloads. This copy of the script is running
  // INSIDE that frame: it only reports to the shell (outside) and stops here.
  var shellParent = null;
  try { if (window.top !== window && window.parent.__nickyShell === true) shellParent = window.parent; } catch (_) {}
  if (shellParent) {
    window.__nickyInner = true;
    var tell = function (what) { try { shellParent.__nickyFromInner && shellParent.__nickyFromInner(what, window); } catch (_) {} };
    // Clicks in the CRM: let the shell minimise Nicky ("click outside").
    document.addEventListener("pointerdown", function () { tell("pointer"); }, true);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") tell("escape");
      // F5 / Ctrl+R: refresh only this CRM page; Nicky (outside) stays connected.
      if (ev.key === "F5" || ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === "r" || ev.key === "R"))) { ev.preventDefault(); tell("reload"); }
    }, true);
    // Links and forms to OTHER websites leave the frame and open in the whole tab.
    document.addEventListener("click", function (ev) {
      var a = ev.target && ev.target.closest && ev.target.closest("a[href]");
      if (a && a.origin && a.origin !== location.origin && !a.target) a.target = "_top";
    }, true);
    document.addEventListener("submit", function (ev) {
      var f = ev.target;
      try { if (f && f.action && new URL(f.action, location.href).origin !== location.origin && !f.target) f.target = "_top"; } catch (_) {}
    }, true);
    // Single-page apps inside the frame: report route changes.
    ["pushState", "replaceState"].forEach(function (k) {
      var orig = history[k];
      if (typeof orig === "function") history[k] = function () { var r = orig.apply(this, arguments); tell("route"); return r; };
    });
    window.addEventListener("popstate", function () { tell("route"); });
    window.addEventListener("hashchange", function () { tell("route"); });
    tell("ready");
    return;
  }

  var script = document.currentScript;
  var AGENT = script ? new URL(script.src).origin : "";
  if (!AGENT) { console.warn("[Nicky] could not work out the agent address"); return; }
  var cfg = window.NickyConfig || {};
  var accent = /^#[0-9a-fA-F]{3,8}$/.test(cfg.accent || "") ? cfg.accent : "#2563eb";
  var side = cfg.position === "left" ? "left" : "right";
  var Z = Number(cfg.zIndex) || 2147483000;
  var REOPEN_KEY = "nicky-reopen";

  // ---------- DOM (inside a shadow root so CRM styles cannot break it) ----------
  var host = document.createElement("div");
  host.setAttribute("data-nicky-ignore", "");
  host.style.cssText = "all:initial;position:fixed;z-index:" + Z + ";" + side + ":0;bottom:0;width:0;height:0;";
  var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
  // Styles go in through CSSOM (adoptedStyleSheets), which a strict
  // Content-Security-Policy on the CRM does not block. <style> is the fallback.
  var CSS =
    ":host{all:initial}" +
    "*{box-sizing:border-box}" +
    ".fab{position:fixed;" + side + ":20px;bottom:20px;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:" + accent + ";color:#fff;" +
    "box-shadow:0 6px 20px rgba(0,0,0,.22);display:flex;align-items:center;justify-content:center;transition:transform .18s ease,box-shadow .18s ease;-webkit-tap-highlight-color:transparent}" +
    ".fab:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,0,0,.26)}" +
    ".fab:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px " + accent + "}" +
    ".fab svg{width:28px;height:28px}" +
    ".fab .x{display:none}.open .fab .x{display:block}.open .fab .c{display:none}" +
    ".dot{position:absolute;top:4px;" + (side === "right" ? "right" : "left") + ":4px;width:14px;height:14px;border-radius:50%;background:#16a34a;border:2px solid #fff;display:none}" +
    ".live .dot{display:block;animation:p 1.6s infinite}" +
    "@keyframes p{0%{box-shadow:0 0 0 0 rgba(22,163,74,.6)}70%{box-shadow:0 0 0 10px rgba(22,163,74,0)}100%{box-shadow:0 0 0 0 rgba(22,163,74,0)}}" +
    ".tip{position:fixed;" + side + ":90px;bottom:32px;background:#111827;color:#fff;font:500 13px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:8px 12px;border-radius:10px;" +
    "white-space:nowrap;opacity:0;transform:translateY(4px);transition:opacity .15s,transform .15s;pointer-events:none}" +
    ".fab:hover+.tip{opacity:1;transform:none}.open .tip{display:none}" +
    ".tip.show{opacity:1;transform:none;pointer-events:auto;cursor:pointer;background:" + accent + ";box-shadow:0 8px 24px rgba(0,0,0,.25);padding:10px 14px;font-size:14px}" +
    ".panel{position:fixed;" + side + ":20px;bottom:92px;width:400px;height:min(640px,calc(100vh - 120px));border-radius:18px;overflow:hidden;background:#fff;" +
    "box-shadow:0 18px 50px rgba(0,0,0,.28);opacity:0;transform:translateY(16px) scale(.98);transform-origin:bottom " + side + ";pointer-events:none;visibility:hidden;" +
    "transition:opacity .2s ease,transform .2s ease,visibility 0s linear .2s}" +
    ".open .panel{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .2s ease,transform .2s ease}" +
    "iframe{width:100%;height:100%;border:0;display:block;background:#fff}" +
    "@media (max-width:520px){.panel{left:10px;right:10px;width:auto;bottom:86px;height:min(72vh,calc(100vh - 110px))}.fab{" + side + ":14px;bottom:14px;width:56px;height:56px}.tip{display:none}}" +
    "@media (prefers-reduced-motion:reduce){.panel,.fab{transition:none}.live .dot{animation:none}}" +
    // Image viewer: guide screenshots open large on top of the page (no new tab).
    ".lb{position:fixed;inset:0;z-index:2;background:rgba(10,14,30,.82);display:flex;align-items:center;justify-content:center;padding:56px 24px 24px;opacity:0;transition:opacity .18s;font:14px/1.4 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
    ".lb.show{opacity:1}.lb .box{max-width:min(1100px,96vw);max-height:calc(100vh - 90px);overflow:auto;border-radius:14px;background:#fff;box-shadow:0 20px 60px rgba(0,0,0,.45)}" +
    ".lb img{display:block;max-width:min(1100px,96vw);max-height:calc(100vh - 90px);cursor:zoom-in}.lb.zoom img{max-width:none;max-height:none;width:auto;cursor:zoom-out}" +
    ".lb .cap{position:fixed;left:24px;right:80px;top:16px;color:#fff;font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".lb .x{position:fixed;top:12px;right:16px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:22px;cursor:pointer}.lb .x:hover{background:rgba(255,255,255,.28)}" +
    ".lb .hint{position:fixed;bottom:12px;left:0;right:0;text-align:center;color:#cbd5e1;font-size:12.5px}" +
    ".lb .vbox{width:min(1200px,94vw,calc((100vh - 110px) * 16 / 9));aspect-ratio:16/9;background:#000;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.45)}" +
    ".lb .vbox iframe,.lb .vbox video{width:100%;height:100%;border:0;display:block;background:#000}";
  var supportsSheets = false;
  try { if (root.adoptedStyleSheets !== undefined && typeof CSSStyleSheet === "function") { var sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); root.adoptedStyleSheets = [sheet]; supportsSheets = true; } } catch (_) {}
  root.innerHTML =
    (supportsSheets ? "" : "<style>" + CSS + "</style>") +
    "<div class='wrap'>" +
    "<div class='panel' role='dialog' aria-label='Nicky help assistant'></div>" +
    "<button class='fab' type='button' aria-label='Open Nicky help assistant' aria-expanded='false'>" +
    "<svg class='c' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z'/><path d='M8.5 11h.01M12 11h.01M15.5 11h.01'/></svg>" +
    "<svg class='x' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.4' stroke-linecap='round'><path d='M6 9l6 6 6-6'/></svg>" +
    "<span class='dot' aria-hidden='true'></span></button>" +
    "<div class='tip'>Need help? Ask Nicky</div>" +
    "</div>";
  var wrap = root.querySelector(".wrap");
  var panel = root.querySelector(".panel");
  var fab = root.querySelector(".fab");
  var frame = null;
  var frameReady = false;
  var outbox = [];
  var isOpen = false;
  var chatLive = false, chatVoice = false, chatSpeaking = false;   // reported by the chat window

  // Pop-out: Nicky in her own window (survives CRM page changes).
  var POP_KEY = "nicky-popped";
  var popupWin = null;
  var popped = false;
  try { popped = sessionStorage.getItem(POP_KEY) === "1"; } catch (_) {}
  function setPopped(v) {
    popped = v;
    try { v ? sessionStorage.setItem(POP_KEY, "1") : sessionStorage.removeItem(POP_KEY); } catch (_) {}
    wrap.classList.toggle("popped", v);
    fab.setAttribute("aria-label", v ? "Show Nicky's window" : isOpen ? "Minimise Nicky help assistant" : "Open Nicky help assistant");
  }

  // Remember the chat when the page changes, so it continues on the next page.
  function rememberChat(force) {
    if (popped) return;                       // the pop-out window carries on by itself
    if (!force && !chatLive && !isOpen) return;
    try { sessionStorage.setItem(REOPEN_KEY, JSON.stringify({ t: Date.now(), open: isOpen || force, live: chatLive, voice: chatVoice })); } catch (_) {}
  }
  window.addEventListener("pagehide", function () { rememberChat(false); });

  function mount() { if (!host.isConnected) (document.body || document.documentElement).appendChild(host); }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);

  function ensureFrame() {
    if (frame) return;
    frame = document.createElement("iframe");
    frame.title = "Nicky help assistant";
    frame.allow = "microphone; autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write";
    frame.setAttribute("allowfullscreen", "");
    // Optional welcome line and suggestion chips from the host page (e.g. the student portal).
    var q = [];
    if (/^#[0-9a-fA-F]{3,8}$/.test(cfg.accent || "")) q.push("accent=" + encodeURIComponent(cfg.accent));
    if (typeof cfg.welcome === "string" && cfg.welcome) q.push("welcome=" + encodeURIComponent(cfg.welcome.slice(0, 300)));
    if (Array.isArray(cfg.suggestions)) cfg.suggestions.slice(0, 4).forEach(function (s) { if (typeof s === "string" && s) q.push("chip=" + encodeURIComponent(s.slice(0, 80))); });
    frame.src = AGENT + "/widget/" + (q.length ? "?" + q.join("&") : "");
    panel.appendChild(frame);
  }

  function post(msg) {
    if (frame && frameReady && frame.contentWindow) frame.contentWindow.postMessage(msg, AGENT);
    else outbox.push(msg);
  }

  function open(reason) {
    ensureFrame();
    isOpen = true;
    wrap.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    fab.setAttribute("aria-label", "Minimise Nicky help assistant");
    post({ nicky: "opened", reason: reason || "user" });
    sendPage();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    wrap.classList.remove("open");
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-label", "Open Nicky help assistant");
    post({ nicky: "minimised" });
  }
  fab.addEventListener("click", function () {
    if (popped && popupWin && !popupWin.closed) { try { popupWin.focus(); } catch (_) {} return; }
    if (popped) setPopped(false);
    isOpen ? close() : open("user");
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) close(); });
  // Click anywhere outside the assistant: minimise it (the chat keeps running).
  // Click outside: Nicky stays open by default (NickyConfig.closeOnOutsideClick: true to minimise).
  var closeOnOutside = cfg.closeOnOutsideClick === true;
  document.addEventListener("pointerdown", function (e) {
    if (!isOpen || !closeOnOutside) return;
    var path = e.composedPath ? e.composedPath() : [];
    if (path.indexOf(host) === -1) close();
  }, true);

  // ---------- pages ----------
  var pages = Array.isArray(cfg.pages) ? cfg.pages.filter(function (p) { return p && p.id; }) : [];

  // The CRM page Nicky is looking at: this window normally, or the page inside
  // the frame in persistent mode. Uses that page's own NickyConfig if it has one.
  var appFrame = null;
  function view() {
    if (appFrame) {
      try {
        var w = appFrame.contentWindow;
        if (w && w.document && w.location.href) return { win: w, doc: w.document, loc: w.location, cfg: w.NickyConfig || cfg };
      } catch (_) {}
    }
    return { win: window, doc: document, loc: location, cfg: cfg };
  }
  // How well a page address fits the current address: -1 = not this page.
  // Same path (any case) and every ?key=value of the page address also in the
  // current one; more matching keys = better (many pages share one path and
  // differ only by ?sm=...&tab=...; extra keys such as session ids are ignored).
  function pageScore(url, loc) {
    try {
      var u = new URL(url, loc.href);
      if (u.origin !== loc.origin || u.pathname.replace(/\/$/, "").toLowerCase() !== loc.pathname.replace(/\/$/, "").toLowerCase()) return -1;
      var cur = {}, n = 0, ok = true;
      new URLSearchParams(loc.search).forEach(function (v, k) { cur[k.toLowerCase()] = String(v).toLowerCase(); });
      u.searchParams.forEach(function (v, k) { if (cur[k.toLowerCase()] === String(v).toLowerCase()) n++; else ok = false; });
      return ok ? n : -1;
    } catch (_) { return -1; }
  }
  function samePath(url, loc) { return pageScore(url, loc) >= 0; }
  function currentPageId() {
    var v = view();
    try { if (typeof v.cfg.currentPageId === "function") { var id = v.cfg.currentPageId(); if (id) return String(id); } } catch (_) {}
    var best = -1, found = null;
    for (var i = 0; i < pages.length; i++) {
      if (!pages[i].url) continue;
      var sc = pageScore(pages[i].url, v.loc);
      if (sc > best) { best = sc; found = pages[i]; }
    }
    return found ? String(found.id) : v.loc.pathname;
  }

  // ---------- screen reader for the scan_page tool ----------
  var SKIP = "script,style,noscript,svg,canvas,iframe,template,[data-nicky-ignore],[aria-hidden='true'],.sr-only,.visually-hidden";
  var BLOCK = { p: 1, div: 1, li: 1, section: 1, article: 1, header: 1, footer: 1, tr: 1, dd: 1, dt: 1, form: 1, fieldset: 1, nav: 1, aside: 1, main: 1, ul: 1, ol: 1 };
  function clean(t) { return String(t || "").replace(/\s+/g, " ").trim(); }
  function visible(el) {
    if (!el || el.nodeType !== 1) return true;
    var s = (el.ownerDocument.defaultView || window).getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && !(el.offsetWidth === 0 && el.offsetHeight === 0 && el.getClientRects().length === 0);
  }
  function labelFor(el) {
    var id = el.id && el.ownerDocument.querySelector("label[for='" + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id) + "']");
    return clean((id && id.textContent) || el.getAttribute("aria-label") || el.getAttribute("placeholder") || el.name || "");
  }
  function scan() {
    var v = view(), doc = v.doc, vcfg = v.cfg;
    var out = [], buf = [], showValues = vcfg.includeFieldValues === true, showRows = vcfg.includeTableRows === true;
    function push(t) { t = clean(t); if (t && out[out.length - 1] !== t) out.push(t.length > 300 ? t.slice(0, 300) + "..." : t); }
    function flush() { push(buf.join(" ")); buf = []; }
    function emit(t) { flush(); push(t); }
    var rootEl = (vcfg.scanRoot && doc.querySelector(vcfg.scanRoot)) || doc.querySelector("main,[role=main],.page-content") || doc.body;
    (function walk(n, depth) {
      if (out.join("\n").length > 7000 || depth > 60) return;
      if (n.nodeType === 3) { buf.push(n.nodeValue); return; }
      if (n.nodeType !== 1) return;
      if (n === host || n.matches(SKIP) || !visible(n)) return;
      var tag = n.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag) || n.getAttribute("role") === "heading") { emit("# " + n.textContent); return; }
      if (n.getAttribute("role") === "tablist" || n.classList.contains("nav-tabs")) {
        var tabs = [].map.call(n.querySelectorAll("a,button,[role=tab]"), function (a) { return clean(a.textContent) + (a.getAttribute("aria-selected") === "true" || (a.parentElement && a.parentElement.classList.contains("active")) || a.classList.contains("active") ? " (shown)" : ""); }).filter(Boolean);
        emit("Tabs: " + tabs.join(" | ")); return;
      }
      if (n.getAttribute("role") === "dialog" || n.classList.contains("modal")) emit("== Popup window ==");
      if (tag === "table") {
        var th = [].map.call(n.querySelectorAll("thead th, tr:first-child th"), function (x) { return clean(x.textContent); }).filter(Boolean);
        var rows = n.querySelectorAll("tbody tr");
        emit("Table" + (th.length ? " with columns: " + th.join(" | ") : "") + " (" + rows.length + " rows)");
        var acts = [];
        [].slice.call(rows, 0, 3).forEach(function (tr) {
          [].forEach.call(tr.querySelectorAll("a, button, input[type=button], input[type=submit], [role=button]"), function (x) {
            var t = clean(x.getAttribute("aria-label") || x.title || x.value || x.textContent);
            if (t && t.length < 30 && acts.indexOf(t) < 0 && acts.length < 8) acts.push(t);
          });
        });
        if (acts.length) emit("Each row has these actions: " + acts.join(", ") + " (to use one: click_on with that name and near = a word from that row, e.g. the person's name)");
        if (showRows) [].slice.call(rows, 0, 5).forEach(function (tr) { emit("Row: " + [].map.call(tr.children, function (c) { return clean(c.textContent); }).filter(Boolean).join(" | ")); });
        return;
      }
      if (tag === "button" || n.getAttribute("role") === "button" || (tag === "a" && n.classList.contains("btn"))) { var bt = clean(n.textContent) || n.getAttribute("aria-label") || n.title; if (bt) emit("[Button] " + bt); return; }
      if (tag === "a") { var at = clean(n.textContent); if (at) buf.push("[Link: " + at + "]"); return; }
      if (tag === "input") {
        var ty = (n.type || "text").toLowerCase();
        if (ty === "hidden") return;
        if (ty === "submit" || ty === "button") { if (n.value) emit("[Button] " + n.value); return; }
        if (ty === "checkbox" || ty === "radio") { emit("[" + ty + "] " + labelFor(n) + (n.checked ? " (checked)" : "")); return; }
        emit("[Field] " + (labelFor(n) || ty) + (n.required ? " (required)" : "") + (showValues && n.value && ty !== "password" ? " = " + n.value : "")); return;
      }
      if (tag === "select") { var o = [].map.call(n.options, function (x) { return clean(x.text); }).filter(Boolean); emit("[Dropdown] " + labelFor(n) + ": " + o.slice(0, 8).join(" / ") + (o.length > 8 ? " ..." : "")); return; }
      if (tag === "textarea") { emit("[Text box] " + (labelFor(n) || "long text")); return; }
      if (tag === "label") return; // used by the fields themselves
      var blk = BLOCK[tag];
      if (blk) flush();
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c, depth + 1);
      if (blk) flush();
    })(rootEl, 0);
    flush();
    var text = out.join("\n");
    return { page: currentPageId(), title: clean(doc.title), text: text.length > 7000 ? text.slice(0, 7000) + "\n...(trimmed)" : text };
  }

  // ---------- page info sent to the chat ----------
  var lastSent = "";
  function pageInfo() {
    var s = scan();
    var match = pages.filter(function (p) { return String(p.id) === s.page; })[0];
    return { id: s.page, title: (match && match.label) || s.title, brief: s.text.slice(0, 3000) };
  }
  function sendPage(force) {
    if (!frame && !popupWin) return;
    var info = pageInfo();
    var key = info.id + "|" + info.title + "|" + view().loc.href;
    if (!force && key === lastSent) return;
    lastSent = key;
    var msg = { nicky: "page", page: info, pages: pages.map(function (p) { return { id: String(p.id), label: String(p.label || p.id) }; }), actions: actionList() };
    if (frame) post(msg);
    if (popupWin && !popupWin.closed) { try { popupWin.postMessage(msg, AGENT); } catch (_) {} }
  }
  // Single-page apps: notice route changes.
  var lastHref = location.href, pageTimer = null;
  function onRoute() { clearTimeout(pageTimer); pageTimer = setTimeout(function () { sendPage(); }, 400); }
  ["pushState", "replaceState"].forEach(function (k) {
    var orig = history[k];
    if (typeof orig === "function") history[k] = function () { var r = orig.apply(this, arguments); onRoute(); return r; };
  });
  window.addEventListener("popstate", onRoute);
  window.addEventListener("hashchange", onRoute);
  setInterval(function () { if (location.href !== lastHref) { lastHref = location.href; onRoute(); } }, 1000);

  // ---------- open_page ----------
  // Wait until Nicky has finished her sentence (in-page chat only), then go.
  var pendingNav = null;
  function goWhenQuiet(href) {
    pendingNav = { href: href, t0: Date.now(), heard: false };
    (function tick() {
      if (!pendingNav) return;
      var el = Date.now() - pendingNav.t0;
      if (chatSpeaking) pendingNav.heard = true;
      if ((pendingNav.heard && !chatSpeaking && el > 500) || (!pendingNav.heard && el > 3000) || el > 10000) {
        var h = pendingNav.href; pendingNav = null;
        rememberChat(true);
        location.assign(h);
        return;
      }
      setTimeout(tick, 200);
    })();
  }

  // Some CRMs carry a session code in every address (?encID=...). Nicky remembers the
  // last one she saw and adds it when she opens a page, so the admin stays logged in.
  var KEEP = (Array.isArray(cfg.keepParams) ? cfg.keepParams : ["encID"]).map(function (k) { return String(k).toLowerCase(); });
  var kept = {};
  function rememberParams() {
    try { new URLSearchParams(view().loc.search).forEach(function (v, k) { if (KEEP.indexOf(k.toLowerCase()) >= 0 && v) kept[k] = v; }); } catch (_) {}
  }
  function withKept(u) {
    rememberParams();
    Object.keys(kept).forEach(function (k) {
      var has = false;
      u.searchParams.forEach(function (_v, key) { if (key.toLowerCase() === k.toLowerCase()) has = true; });
      if (!has) u.searchParams.set(k, kept[k]);
    });
    return u;
  }

  // Forgiving page lookup: exact id, then id/label ignoring case and spaces,
  // then a help-guide style id ("staff/list", "Account Management > Staff"),
  // then the best word match on the label.
  function findPage(id) {
    var raw = String(id || "");
    var norm = function (t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, ""); };
    var exact = pages.filter(function (x) { return String(x.id) === raw; })[0];
    if (exact) return exact;
    var n = norm(raw);
    if (!n) return null;
    var same = pages.filter(function (x) { return norm(x.id) === n || norm(x.label) === n; })[0];
    if (same) return same;
    var parts = raw.split(/[\/>|:]+/).map(function (t) { return t.trim(); }).filter(Boolean);
    for (var i = parts.length - 1; i >= 0; i--) {
      var pn = norm(parts[i]);
      var hit = pages.filter(function (x) { return norm(x.id) === pn || norm(x.label) === pn; })[0];
      if (hit) return hit;
    }
    var words = raw.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 2 && ["page", "the", "list", "open"].indexOf(w) < 0; });
    if (!words.length) return null;
    var best = null, bestScore = 0;
    pages.forEach(function (x) {
      var hay = (String(x.id) + " " + String(x.label || "")).toLowerCase();
      var sc = 0;
      words.forEach(function (w) { if (hay.indexOf(w) >= 0) sc++; else if (w.length > 3 && (hay.indexOf(w.replace(/es$/, "")) >= 0 || hay.indexOf(w.replace(/s$/, "")) >= 0)) sc++; });
      if (sc > bestScore) { bestScore = sc; best = x; }
    });
    return bestScore >= Math.max(1, Math.ceil(words.length / 2)) ? best : null;
  }

  function navigate(id, fromPopup) {
    var p = findPage(id);
    if (!p) return { ok: false, error: "No page like that. Pages you can open (id: name): " + pages.map(function (x) { return x.id + ": " + (x.label || x.id); }).join("; ") };
    if (String(p.id) === currentPageId()) return { ok: true, note: "The admin is already on this page." };
    var v = view();
    if (typeof v.cfg.navigate === "function") {
      try { v.cfg.navigate(String(p.id)); return { ok: true, opened: p.label || p.id }; } catch (e) { return { ok: false, error: "Navigation failed." }; }
    }
    if (!p.url) return { ok: false, error: "This page has no address." };
    var u;
    try { u = new URL(p.url, v.loc.href); } catch (_) { return { ok: false, error: "Bad page address." }; }
    if (u.origin !== v.loc.origin) return { ok: false, error: "Only pages of this site can be opened." };
    withKept(u);
    if (appFrame) {
      // Persistent mode: only the page inside the frame changes; Nicky keeps talking.
      setTimeout(function () { try { appFrame.contentWindow.location.assign(u.href); } catch (_) { location.assign(u.href); } }, 300);
      return { ok: true, opened: p.label || p.id, note: "The page is opening now; this chat keeps going." };
    }
    if (fromPopup) {
      // Nicky is in her own window: the CRM tab can change page right away.
      setTimeout(function () { location.assign(u.href); }, 300);
      return { ok: true, opened: p.label || p.id, note: "The page is opening in the CRM window; this chat keeps going." };
    }
    goWhenQuiet(u.href);
    return { ok: true, opened: p.label || p.id, note: "The page opens as soon as you finish this sentence; the chat continues there." };
  }

  // ---------- pointing: highlight a button, field, tab or menu item by its visible name ----------
  var pointed = null;
  function clearPoint() {
    if (!pointed) return;
    try { pointed.el.style.outline = pointed.o; pointed.el.style.outlineOffset = pointed.oo; pointed.el.style.boxShadow = pointed.bs; pointed.el.style.transition = pointed.tr; } catch (_) {}
    clearInterval(pointed.timer); clearTimeout(pointed.end); pointed = null;
  }
  function norm(t) { return String(t == null ? "" : t).replace(/[\s\u00a0]+/g, " ").replace(/[*:]+\s*$/, "").trim().toLowerCase(); }
  function pointAt(m, reply) {
    var want = norm(m.label);
    if (!want) return reply({ result: { ok: false, error: "Say which button or field (its name on the screen)." } });
    var v = view(), doc = v.doc, best = null, bestScore = 0, hidden = null;
    var consider = function (el, text, bonus) {
      var t = norm(text); if (!t || t.length > 80) return;
      var sc = t === want ? 100 : t.indexOf(want) === 0 ? 70 : t.indexOf(want) >= 0 ? 50 : want.indexOf(t) >= 0 && t.length > 3 ? 30 : 0;
      if (!sc) return;
      sc += bonus || 0;
      var shown = !!(el.getClientRects && el.getClientRects().length) && visible(el);
      if (!shown) { if (!hidden) hidden = el; return; }
      if (sc > bestScore) { bestScore = sc; best = el; }
    };
    try {
      var list = doc.querySelectorAll("button, a, input, select, textarea, label, summary, th, [role=button], [role=tab], [role=menuitem], h1, h2, h3, h4, legend");
      for (var i = 0; i < list.length && i < 4000; i++) {
        var el = list[i], tag = el.tagName.toLowerCase();
        if (root && (el === host || (host.contains && host.contains(el)))) continue;
        if (tag === "label") {
          var ctl = el.control || (el.htmlFor && doc.getElementById(el.htmlFor)) || el.querySelector("input,select,textarea");
          consider(ctl && visible(ctl) ? ctl : el, el.textContent, 8);
        } else if (tag === "input" || tag === "select" || tag === "textarea") {
          var ty = (el.type || "").toLowerCase();
          if (ty === "hidden" || ty === "password") continue;
          consider(el, el.getAttribute("aria-label") || el.placeholder || el.title || ((ty === "submit" || ty === "button") ? el.value : "") || el.name, 5);
        } else {
          consider(el, el.getAttribute("aria-label") || el.textContent || el.title, tag === "button" || tag === "a" ? 6 : tag.charAt(0) === "h" ? -5 : 0);
        }
      }
    } catch (_) {}
    if (!best) return reply({ result: { ok: false, error: hidden ? "\"" + m.label + "\" is on this page but hidden right now (inside a closed menu or tab). Tell the admin which menu or tab to open first." : "Nothing called \"" + m.label + "\" is on this page. Use scan_page to see the exact names, or tell them the menu path." } });
    clearPoint();
    try { best.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" }); } catch (_) { try { best.scrollIntoView(); } catch (_e) {} }
    var st0 = best.style, on = true;
    pointed = { el: best, o: st0.outline, oo: st0.outlineOffset, bs: st0.boxShadow, tr: st0.transition };
    st0.transition = "box-shadow .35s, outline-color .35s";
    st0.outline = "3px solid " + accent; st0.outlineOffset = "3px";
    var pulse = function () { try { st0.boxShadow = on ? "0 0 0 8px rgba(37,99,235,.28)" : "0 0 0 2px rgba(37,99,235,.10)"; on = !on; } catch (_) {} };
    pulse();
    pointed.timer = setInterval(pulse, 550);
    pointed.end = setTimeout(clearPoint, Math.max(3000, Math.min(20000, Number(cfg.pointSeconds) * 1000 || 8000)));
    var kind = { a: "link", button: "button", input: "field", select: "drop-down", textarea: "field", th: "column", summary: "menu" }[best.tagName.toLowerCase()] || "item";
    reply({ result: { ok: true, highlighted: norm(best.getAttribute("aria-label") || best.textContent || best.placeholder || best.name || m.label).slice(0, 60), kind: kind, note: "It is glowing on their screen now. Say: I have highlighted it for you." } });
  }

  // ---------- doing it for the admin: fill fields and click buttons on the page ----------
  // Works on the page itself (like the admin's own hands), so the CRM's own rules
  // and the admin's own permissions apply. Never touches password or file fields.
  var CONTROL_OFF = cfg.allowControl === false;
  var RISKY = /\b(save|submit|update|delete|remove|send|pay|charge|refund|confirm|approve|finish|enrol+|register|create|post|publish|archive|deactivate|void|sign|book)\b/i;
  function inNicky(el) { return el === host || (host.contains && host.contains(el)); }
  function shown(el) { return !!(el && el.getClientRects && el.getClientRects().length) && visible(el); }
  function score(text, want) {
    var t = norm(text); if (!t || t.length > 90) return 0;
    return t === want ? 100 : t.indexOf(want) === 0 ? 70 : t.indexOf(want) >= 0 ? 50 : want.indexOf(t) >= 0 && t.length > 3 ? 30 : 0;
  }
  // Every name a form control could be known by: label, aria-label, placeholder, title, the cell before it, its name.
  function namesOf(el, doc) {
    var out = [], push = function (t) { if (t && String(t).trim()) out.push(String(t)); };
    push(el.getAttribute("aria-label"));
    var lb = el.getAttribute("aria-labelledby"); if (lb) { var le = doc.getElementById(lb.split(" ")[0]); if (le) push(le.textContent); }
    if (el.labels) for (var i = 0; i < el.labels.length; i++) push(el.labels[i].textContent);
    if (el.id) { try { var l2 = doc.querySelector("label[for='" + String(el.id).replace(/'/g, "\\'") + "']"); if (l2) push(l2.textContent); } catch (_) {} }
    var wrap = el.closest && el.closest("label"); if (wrap) push(wrap.textContent);
    push(el.placeholder); push(el.title);
    var cell = el.closest && el.closest("td,th");
    if (cell && cell.previousElementSibling) push(cell.previousElementSibling.textContent);
    var grp = el.closest && el.closest(".form-group,.form-row,.field,.control-group,.form-item,.input-group,.row");
    if (grp) { var gl = grp.querySelector("label,.control-label,.form-label,legend"); if (gl) push(gl.textContent); }
    var prev = el.previousElementSibling; if (prev && /^(label|span|b|strong|div)$/i.test(prev.tagName) && prev.textContent.length < 60) push(prev.textContent);
    push(String(el.name || el.id || "").replace(/^.*[$_]/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^(txt|ddl|chk|rdo|rb|cb|drp|sel|inp)\s*/i, ""));
    return out;
  }
  function findField(label, doc) {
    var want = norm(label), best = null, bestScore = 0, hidden = null;
    var list = doc.querySelectorAll("input, select, textarea, [contenteditable=true]");
    for (var i = 0; i < list.length && i < 3000; i++) {
      var el = list[i], ty = (el.type || "").toLowerCase();
      if (inNicky(el) || ty === "hidden" || ty === "submit" || ty === "button" || ty === "image" || ty === "reset") continue;
      var names = namesOf(el, doc), sc = 0;
      for (var j = 0; j < names.length; j++) sc = Math.max(sc, score(names[j], want) - j);   // earlier names are better
      if (!sc) continue;
      if (!shown(el)) { if (!hidden) hidden = el; continue; }
      if (sc > bestScore) { bestScore = sc; best = el; }
    }
    return { el: best, hidden: hidden };
  }
  // What the page is telling the admin right now (saved / error messages).
  function pageMessages(doc) {
    var out = [];
    try {
      [].forEach.call(doc.querySelectorAll("[role=alert], [role=status], .alert, .msg, .message, .error, .errors, .success, .toast, .notification, .validation-summary-errors, .field-validation-error, .text-danger, .invalid-feedback"), function (el) {
        if (inNicky(el) || !shown(el)) return;
        var t = String(el.textContent || "").replace(/\s+/g, " ").trim();
        if (t && t.length < 300 && out.indexOf(t) < 0 && out.length < 5) out.push(t);
      });
    } catch (_) {}
    return out;
  }
  function findClickable(label, doc, near) {
    var want = norm(label), best = null, bestScore = 0, hidden = null, nearWant = norm(near);
    var list = doc.querySelectorAll("button, a, input[type=submit], input[type=button], input[type=image], [role=button], [role=tab], [role=menuitem], [role=link], summary, [onclick]");
    for (var i = 0; i < list.length && i < 4000; i++) {
      var el = list[i];
      if (inNicky(el)) continue;
      var sc = Math.max(score(el.getAttribute("aria-label"), want), score(el.value, want), score(el.textContent, want), score(el.title, want), score(el.alt, want));
      if (!sc) continue;
      if (/^(button|input)$/i.test(el.tagName)) sc += 6;
      if (nearWant) {
        // Only the one in the row / card / list item that mentions those words.
        var box = el.closest && el.closest("tr, li, [role=row], .card, .row, .list-item, .item");
        if (!box || norm(box.textContent).indexOf(nearWant) < 0) continue;
      }
      if (!shown(el)) { if (!hidden) hidden = el; continue; }
      if (sc > bestScore) { bestScore = sc; best = el; }
    }
    return { el: best, hidden: hidden };
  }
  function flash(el, ms) {
    try {
      var st0 = el.style, o = st0.outline, oo = st0.outlineOffset;
      st0.outline = "3px solid " + accent; st0.outlineOffset = "2px";
      setTimeout(function () { try { st0.outline = o; st0.outlineOffset = oo; } catch (_) {} }, ms || 1800);
      el.scrollIntoView({ block: "center", inline: "nearest" });
    } catch (_) {}
  }
  function fire(el, win, names) {
    names.forEach(function (n) { try { el.dispatchEvent(new win.Event(n, { bubbles: true })); } catch (_) {} });
  }
  function setValue(el, value, win) {
    var tag = el.tagName.toLowerCase(), ty = (el.type || "").toLowerCase(), v = String(value == null ? "" : value);
    if (ty === "password") return { ok: false, error: "I never type passwords. Ask the admin to type it." };
    if (ty === "file") return { ok: false, error: "I cannot pick files. Ask the admin to choose the file." };
    if (el.disabled || el.readOnly) return { ok: false, error: "This field is locked on the page." };
    if (tag === "select") {
      var w = norm(v), pick = null, opts = el.options, names = [];
      for (var i = 0; i < opts.length; i++) {
        var t = norm(opts[i].textContent); if (t) names.push(opts[i].textContent.trim());
        if (t === w || norm(opts[i].value) === w) { pick = opts[i]; break; }
        if (!pick && w && (t.indexOf(w) === 0 || (t.indexOf(w) >= 0 && w.length > 2))) pick = opts[i];
      }
      if (!pick) return { ok: false, error: "No such choice. The choices are: " + names.slice(0, 25).join(", ") };
      el.value = pick.value; pick.selected = true;
      fire(el, win, ["input", "change"]);
      return { ok: true, set: pick.textContent.trim() };
    }
    if (ty === "checkbox" || ty === "radio") {
      var on = !/^(no|false|off|0|unchecked|untick|uncheck|)$/i.test(v.trim());
      if (el.checked !== on) el.click();
      return { ok: true, set: el.checked ? "ticked" : "not ticked" };
    }
    if (el.isContentEditable) { el.focus(); el.textContent = v; fire(el, win, ["input", "blur"]); return { ok: true, set: v }; }
    try {
      var proto = tag === "textarea" ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
      var setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      el.focus(); setter.call(el, v);       // works with React/Angular/Vue forms too
    } catch (_) { el.value = v; }
    fire(el, win, ["input", "change", "blur"]);
    if (String(el.value) !== v && ty !== "date" && ty !== "number") return { ok: true, set: String(el.value), note: "The page changed the value to this." };
    if (v && !String(el.value)) return { ok: false, error: "The page did not accept that value (check the format, e.g. dates as YYYY-MM-DD)." };
    return { ok: true, set: String(el.value) };
  }
  function fillForm(m, reply) {
    if (CONTROL_OFF) return reply({ result: { ok: false, error: "Filling fields is turned off for this site. Tell the admin what to type." } });
    var fields = Array.isArray(m.fields) ? m.fields.slice(0, 40) : [];
    if (!fields.length) return reply({ result: { ok: false, error: "Say which fields and values." } });
    var v = view(), win = v.doc.defaultView || window, done = [], failed = [];
    fields.forEach(function (f) {
      var label = String((f && f.label) || "");
      var hit = findField(label, v.doc);
      if (!hit.el) { failed.push({ field: label, error: hit.hidden ? "It is on the page but hidden (another tab or section must be opened first)." : "No field with that name on this page." }); return; }
      var r; try { r = setValue(hit.el, f.value, win); } catch (e) { r = { ok: false, error: "Could not set it." }; }
      if (r.ok) { flash(hit.el); done.push({ field: label, value: r.set, note: r.note }); } else failed.push({ field: label, error: r.error });
    });
    reply({ result: { ok: failed.length === 0, filled: done, not_filled: failed,
      note: failed.length ? "Tell the admin which fields you could not fill and why. Use scan_page to check the exact field names." : "Filled. Nothing is saved yet: read the values back, and only click the save button after a clear yes." } });
  }
  function clickOn(m, reply) {
    if (CONTROL_OFF) return reply({ result: { ok: false, error: "Clicking is turned off for this site. Tell the admin where to click." } });
    var label = String(m.label || "");
    if (!norm(label)) return reply({ result: { ok: false, error: "Say which button (its name on the screen)." } });
    var v = view(), hit = findClickable(label, v.doc, m.near), el = hit.el;
    var where = m.near ? " in the row with \"" + m.near + "\"" : "";
    if (!el) return reply({ result: { ok: false, error: hit.hidden ? "\"" + label + "\"" + where + " is on this page but hidden (inside a closed menu or tab). Open that first." : "No button or link called \"" + label + "\"" + where + " on this page. Use scan_page to see the exact names." } });
    var name = norm(el.getAttribute("aria-label") || el.value || el.textContent || el.title || label).slice(0, 60);
    var risky = RISKY.test(name) || (el.type || "").toLowerCase() === "submit";
    if (risky && m.confirmed !== true) return reply({ result: { ok: false, needs_confirmation: true, error: "\"" + name + "\" saves or changes data. Read back what will happen, get a clear yes from the admin, then call click_on again with confirmed: true." } });
    if (el.tagName.toLowerCase() === "a" && el.href) { try { if (new URL(el.href, v.loc.href).origin !== v.loc.origin && !/^javascript:/i.test(el.getAttribute("href") || "")) return reply({ result: { ok: false, error: "That link leaves this site. Ask the admin to click it." } }); } catch (_) {} }
    flash(el, 1200);
    if (!appFrame) {
      // Normal mode: the page (and this script) may reload on the click, so answer first.
      reply({ result: { ok: true, clicked: name, note: "Clicked. The page may be loading: call scan_page next to see the result yourself (never ask the admin what they see)." } });
      setTimeout(function () { try { el.focus(); el.click(); } catch (_) {} }, 450);
      return;
    }
    // Persistent mode: click, wait until the page has finished changing, then report what it shows.
    var oldDoc = v.doc, left = false, t0 = Date.now();
    try { (oldDoc.defaultView || window).addEventListener("pagehide", function () { left = true; }); } catch (_) {}
    setTimeout(function () {
      try { el.focus(); el.click(); } catch (_) {}
      var poll = setInterval(function () {
        var now = view(), changed = now.doc !== oldDoc, waited = Date.now() - t0;
        var ready = changed && now.doc.readyState === "complete";
        if (ready || (!left && !changed && waited > 1600) || waited > 7000) {
          clearInterval(poll);
          setTimeout(function () {
            var cur = view(), msgs = pageMessages(cur.doc);
            reply({ result: { ok: true, clicked: name, page_changed: cur.doc !== oldDoc, page_title: String(cur.doc.title || "").slice(0, 80),
              message_on_page: msgs.length ? msgs : undefined,
              note: msgs.length ? "Tell the admin what the page says (above)." : "Clicked. No message on the page; call scan_page if you need to see what is on it now. Never ask the admin what they see." } });
          }, 250);
        }
      }, 150);
    }, 350);
  }

  // ---------- offering help: a small bubble when the admin seems stuck ----------
  var nudge = { seconds: 0, page: "", since: Date.now(), count: 0, doc: null, hide: null };
  var tipEl = root.querySelector(".tip"), tipDefault = tipEl ? tipEl.textContent : "";
  function showTip(text) {
    if (!tipEl || isOpen || nudge.count >= 3) return;
    nudge.count++;
    tipEl.textContent = text;
    tipEl.classList.add("show");
    clearTimeout(nudge.hide);
    nudge.hide = setTimeout(hideTip, 14000);
  }
  function hideTip() { if (tipEl) { tipEl.classList.remove("show"); tipEl.textContent = tipDefault; } }
  if (tipEl) tipEl.addEventListener("click", function () { hideTip(); if (!isOpen) open("nudge"); });
  function seen(key) {
    try { var k = "nicky-nudged", l = JSON.parse(sessionStorage.getItem(k) || "[]"); if (l.indexOf(key) >= 0) return true; l.push(key); sessionStorage.setItem(k, JSON.stringify(l.slice(-50))); } catch (_) {}
    return false;
  }
  function nudgeTick() {
    if (!nudge.seconds) return;
    var v = view(), id = currentPageId();
    if (id !== nudge.page) { nudge.page = id; nudge.since = Date.now(); hideTip(); }
    if (v.doc !== nudge.doc) {
      nudge.doc = v.doc;
      // A form that refuses to save: offer help once for this page.
      try { v.doc.addEventListener("invalid", function () { if (!isOpen && !seen("inv|" + currentPageId())) showTip("Something not saving? I can help"); }, true); } catch (_) {}
    }
    if (isOpen || (v.doc.visibilityState && v.doc.visibilityState !== "visible")) { nudge.since = Date.now(); return; }
    if (Date.now() - nudge.since >= nudge.seconds * 1000 && !seen("stay|" + id)) {
      var p = pages.filter(function (x) { return String(x.id) === id; })[0];
      showTip(p && p.label ? "Need a hand with " + String(p.label).slice(0, 28) + "? Ask me" : "Need a hand with this page? Ask me");
    }
  }
  function startNudges(sec) {
    nudge.seconds = Math.max(0, Math.min(3600, Number(sec) || 0));
    if (nudge.seconds && !nudge.timer) nudge.timer = setInterval(nudgeTick, 4000);
  }
  // The admin page decides (Look & feel > Offer help); NickyConfig.offerHelpSeconds overrides it.
  if (cfg.offerHelpSeconds != null) startNudges(cfg.offerHelpSeconds);
  else try {
    fetch(AGENT + "/widget/config.json").then(function (r) { return r.json(); }).then(function (c) {
      var n = c && c.ui && c.ui.offerHelpSeconds; startNudges(n == null || n === "" ? 60 : n);
    }).catch(function () {});
  } catch (_) {}

  // ---------- actions: tasks the CRM lets Nicky do (NickyConfig.actions) ----------
  // Each action: { name, label, description, fields: [{ name, label, required, options }], run(details) }.
  // run() is the CRM's own code (it calls the CRM's API with the admin's own login,
  // so the CRM's permissions apply) and returns a result object or a Promise.
  function actionsOf() { var a = view().cfg.actions; return Array.isArray(a) ? a.filter(function (x) { return x && x.name && typeof x.run === "function"; }) : []; }
  function actionList() {
    return actionsOf().map(function (a) {
      return { name: String(a.name), label: String(a.label || a.name), description: String(a.description || ""),
        fields: (a.fields || []).map(function (f) { return { name: String(f.name), label: String(f.label || f.name), required: f.required === true, type: String(f.type || "text"), options: f.options }; }) };
    });
  }
  function runAction(m, reply) {
    var a = actionsOf().filter(function (x) { return String(x.name) === String(m.action); })[0];
    if (!a) return reply({ result: { ok: false, error: "This action is not available on this page." } });
    var details = m.details && typeof m.details === "object" ? m.details : {};
    var missing = (a.fields || []).filter(function (f) { return f.required && (details[f.name] == null || String(details[f.name]).trim() === ""); }).map(function (f) { return f.name; });
    if (missing.length) return reply({ result: { ok: false, error: "Missing required details: " + missing.join(", ") + ". Ask the admin for them." } });
    Promise.resolve().then(function () { return a.run(details); })
      .then(function (r) { reply({ result: r && typeof r === "object" ? r : { ok: true } }); sendPage(true); })
      .catch(function (err) { reply({ result: { ok: false, error: String((err && err.message) || err).slice(0, 200) } }); });
  }

  // ---------- floating window: drag Nicky by her header ----------
  // The header is inside the chat frame, so the frame reports where the drag
  // started; a see-through cover then catches the mouse until it is released.
  var POS_KEY = "nicky-pos";
  function clampPos(x, y) {
    var w = panel.offsetWidth || 400, h = panel.offsetHeight || 600;
    return { x: Math.max(8, Math.min(window.innerWidth - w - 8, x)), y: Math.max(8, Math.min(window.innerHeight - h - 8, y)) };
  }
  function placePanel(p) {
    if (!p) { panel.style.left = ""; panel.style.top = ""; panel.style.right = ""; panel.style.bottom = ""; return; }
    var c = clampPos(p.x, p.y);
    panel.style.left = c.x + "px"; panel.style.top = c.y + "px"; panel.style.right = "auto"; panel.style.bottom = "auto";
  }
  function savedPos() { try { return JSON.parse(localStorage.getItem(POS_KEY) || "null"); } catch (_) { return null; } }
  function resetPos() { try { localStorage.removeItem(POS_KEY); } catch (_) {} placePanel(null); }
  var small = function () { return window.innerWidth <= 520; };
  if (!small() && savedPos()) placePanel(savedPos());
  window.addEventListener("resize", function () { var p = savedPos(); if (small()) placePanel(null); else if (p) placePanel(p); });
  var drag = null;
  function startDrag(m) {
    if (small() || !isOpen) return;
    if (drag) drag.up();
    var r = panel.getBoundingClientRect();
    // Positions in this page's coordinates (the frame's own position + the mouse inside it).
    var fr = frame.getBoundingClientRect();
    var sx = fr.left + Number(m.cx), sy = fr.top + Number(m.cy);
    if (!isFinite(sx) || !isFinite(sy)) return;
    // Moves arrive from the chat frame (it keeps the mouse while the button is held)
    // or, in some browsers, from this page: a see-through cover catches those.
    var cover = document.createElement("div");
    cover.style.cssText = "position:fixed;inset:0;z-index:3;cursor:grabbing;background:transparent";
    root.appendChild(cover);
    panel.style.transition = "none";
    var last = { x: r.left, y: r.top };
    function moveTo(px, py) {
      if (!isFinite(px) || !isFinite(py)) return;
      last = clampPos(r.left + (px - sx), r.top + (py - sy)); placePanel(last);
    }
    function move(ev) { moveTo(ev.clientX, ev.clientY); }
    function moveFromFrame(cx, cy) { var f = frame.getBoundingClientRect(); moveTo(f.left + cx, f.top + cy); }
    function up() {
      if (!drag) return;
      drag = null;
      cover.removeEventListener("pointermove", move); cover.removeEventListener("pointerup", up); window.removeEventListener("blur", up);
      cover.remove(); panel.style.transition = "";
      try { localStorage.setItem(POS_KEY, JSON.stringify(last)); } catch (_) {}
    }
    drag = { move: move, moveFromFrame: moveFromFrame, up: up };
    cover.addEventListener("pointermove", move);
    cover.addEventListener("pointerup", up);
    window.addEventListener("blur", up);
  }

  // ---------- image viewer ----------
  var lb = null;
  function closeImage() {
    if (!lb) return;
    var el = lb; lb = null;
    el.classList.remove("show");
    setTimeout(function () { el.remove(); }, 180);
    document.removeEventListener("keydown", lbKey, true);
  }
  function lbKey(ev) { if (ev.key === "Escape") { ev.stopImmediatePropagation(); ev.stopPropagation(); closeImage(); } }
  function showImage(m, reply) {
    var url = String(m.url || "");
    var okUrl = url.indexOf(AGENT + "/kb-media/") === 0 || /^https:\/\//.test(url);
    if (!okUrl) return reply({ ok: false });
    var img = new Image();
    var timer = setTimeout(function () { img.onload = img.onerror = null; reply({ ok: false }); }, 4000);
    img.onerror = function () { clearTimeout(timer); reply({ ok: false }); };   // e.g. blocked by the CRM's own rules: the chat shows it instead
    img.onload = function () {
      clearTimeout(timer);
      closeImage();
      lb = document.createElement("div");
      lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", "Image");
      var cap = document.createElement("div"); cap.className = "cap"; cap.textContent = String(m.title || "");
      var x = document.createElement("button"); x.className = "x"; x.type = "button"; x.setAttribute("aria-label", "Close image"); x.textContent = "\u00d7";
      var box = document.createElement("div"); box.className = "box";
      var hint = document.createElement("div"); hint.className = "hint"; hint.textContent = "Click the image to zoom \u00b7 Esc or click outside to close";
      img.alt = String(m.title || "Image");
      box.appendChild(img); lb.appendChild(cap); lb.appendChild(box); lb.appendChild(x); lb.appendChild(hint);
      img.addEventListener("click", function (ev) { ev.stopPropagation(); lb.classList.toggle("zoom"); });
      box.addEventListener("click", function (ev) { ev.stopPropagation(); });
      lb.addEventListener("click", closeImage);
      x.addEventListener("click", closeImage);
      document.addEventListener("keydown", lbKey, true);
      root.appendChild(lb);
      requestAnimationFrame(function () { if (lb) lb.classList.add("show"); });
      try { x.focus(); } catch (_) {}
      reply({ ok: true });
    };
    img.src = url;
  }

  // ---------- video viewer: "Watch large" in the chat ----------
  function showVideo(m, reply) {
    var embed = String(m.embed || ""), url = String(m.url || "");
    var isEmbed = /^https:\/\/(player\.vimeo\.com|www\.youtube-nocookie\.com)\//.test(embed);
    var isFile = url.indexOf(AGENT + "/kb-media/") === 0;
    if (!isEmbed && !isFile) return reply({ ok: false });
    closeImage();
    lb = document.createElement("div");
    lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", String(m.title || "Video"));
    var cap = document.createElement("div"); cap.className = "cap"; cap.textContent = String(m.title || "");
    var x = document.createElement("button"); x.className = "x"; x.type = "button"; x.setAttribute("aria-label", "Close video"); x.textContent = "\u00d7";
    var box = document.createElement("div"); box.className = "vbox";
    var hint = document.createElement("div"); hint.className = "hint"; hint.textContent = "Esc or click outside to close";
    var player;
    if (isEmbed) {
      player = document.createElement("iframe");
      player.src = embed + (embed.indexOf("?") < 0 ? "?" : "&") + "autoplay=1";
      player.title = String(m.title || "Video");
      player.setAttribute("allow", "autoplay; fullscreen; picture-in-picture; encrypted-media");
      player.setAttribute("allowfullscreen", "");
      player.referrerPolicy = "strict-origin-when-cross-origin";
    } else {
      player = document.createElement("video");
      player.src = url; player.controls = true; player.autoplay = true; player.playsInline = true;
    }
    box.appendChild(player);
    lb.appendChild(cap); lb.appendChild(box); lb.appendChild(x); lb.appendChild(hint);
    box.addEventListener("click", function (ev) { ev.stopPropagation(); });
    lb.addEventListener("click", closeImage);
    x.addEventListener("click", closeImage);
    document.addEventListener("keydown", lbKey, true);
    root.appendChild(lb);
    requestAnimationFrame(function () { if (lb) lb.classList.add("show"); });
    try { x.focus(); } catch (_) {}
    reply({ ok: true });
  }

  // ---------- Persistent mode (NickyConfig.persistent: true) ----------
  // The CRM pages load inside a full-screen frame and Nicky stays outside it,
  // so menu clicks and Nicky's own page changes never reload her: the voice
  // call, mic and chat simply carry on. The address bar, page title and the
  // Back/Forward buttons keep working. If a page cannot be shown in a frame
  // (e.g. X-Frame-Options: DENY or a frame-buster), it falls back to normal mode.
  var SHELL_OFF_KEY = "nicky-shell-off", SHELL_BOOTS_KEY = "nicky-shell-boots";
  var hiddenNodes = [];
  function shellAllowed() {
    if (cfg.persistent !== true || window.top !== window) return false;
    try {
      if (sessionStorage.getItem(SHELL_OFF_KEY) === "1") return false;
      // A page that keeps breaking out of the frame reloads the tab over and
      // over: after 3 starts in 10 seconds, stay in normal mode for this tab.
      var now = Date.now();
      var boots = (JSON.parse(sessionStorage.getItem(SHELL_BOOTS_KEY) || "[]") || []).filter(function (t) { return now - t < 10000; });
      boots.push(now);
      sessionStorage.setItem(SHELL_BOOTS_KEY, JSON.stringify(boots));
      if (boots.length > 3) { sessionStorage.setItem(SHELL_OFF_KEY, "1"); return false; }
    } catch (_) {}
    return true;
  }
  function stopShell(why) {
    if (!appFrame) return;
    console.warn("[Nicky] persistent mode is off on this page: " + why);
    try { sessionStorage.setItem(SHELL_OFF_KEY, "1"); } catch (_) {}
    window.__nickyShell = false;
    appFrame.remove(); appFrame = null;
    hiddenNodes.forEach(function (h) { h.el.style.display = h.display; });
    hiddenNodes = [];
    post({ nicky: "shell", on: false });
    document.documentElement.style.overflow = ""; document.body.style.overflow = "";
    sendPage(true);
  }
  var innerHref = "", innerTitle = "";
  function syncFromInner() {
    if (!appFrame) return;
    var w;
    try { w = appFrame.contentWindow; if (!w.document || !w.location.href || w.location.href === "about:blank") return; }
    catch (_) { stopShell("the page cannot be shown inside a frame"); return; }
    var href = w.location.href, title = w.document.title;
    if (href !== innerHref) {
      innerHref = href;
      try { if (new URL(href).origin === location.origin && href !== location.href) history.replaceState(history.state, "", href); } catch (_) {}
      onRoute();
    }
    if (title !== innerTitle) { innerTitle = title; if (title) document.title = title; onRoute(); }
  }
  // Called by the copy of this script running inside the frame.
  window.__nickyFromInner = function (what, w) {
    if (!appFrame || w !== appFrame.contentWindow) return;
    if (what === "pointer") { if (isOpen && closeOnOutside) close(); return; }
    if (what === "escape") { if (isOpen) close(); return; }
    if (what === "reload") { reloadPage(); return; }
    syncFromInner();
  };
  function isReloadKey(ev) { return ev.key === "F5" || ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (ev.key === "r" || ev.key === "R")); }
  // Refresh only the CRM page inside the frame; Nicky is not touched.
  function reloadPage() {
    if (!appFrame) return false;
    try { appFrame.contentWindow.location.reload(); } catch (_) { location.reload(); }
    return true;
  }
  document.addEventListener("keydown", function (ev) {
    if (appFrame && isReloadKey(ev)) { ev.preventDefault(); reloadPage(); }
  }, true);
  // Last safety layer: the browser's own reload button (or closing the tab)
  // can't be blocked by any website, but during a live voice call the browser
  // will ask "Reload site?" first, so a click by mistake doesn't cut Nicky off.
  window.addEventListener("beforeunload", function (ev) {
    if (appFrame && chatLive && chatVoice && !popped) { ev.preventDefault(); ev.returnValue = ""; return ""; }
  });
  function startShell() {
    var start = location.href;
    window.__nickyShell = true;
    appFrame = document.createElement("iframe");
    appFrame.id = "nicky-app-frame";
    appFrame.title = document.title || "Page";
    appFrame.allow = "microphone; camera; geolocation; clipboard-read; clipboard-write; fullscreen; payment; autoplay; encrypted-media; picture-in-picture";
    appFrame.setAttribute("allowfullscreen", "");
    appFrame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;margin:0;padding:0;display:block;background:#fff;z-index:" + (Z - 1);
    // Hide this first copy of the page; the frame shows the live one.
    [].slice.call(document.body.children).forEach(function (el) {
      if (el === host) return;
      hiddenNodes.push({ el: el, display: el.style.display });
      el.style.display = "none";
    });
    document.documentElement.style.overflow = "hidden"; document.body.style.overflow = "hidden";
    appFrame.addEventListener("load", function () {
      syncFromInner();
      if (!appFrame) return;
      // The page loaded fine inside the frame, so this is not a frame-buster
      // loop: forget the start count (quick reloads by the admin are fine).
      try { sessionStorage.removeItem(SHELL_BOOTS_KEY); } catch (_) {}
      try { appFrame.contentWindow.focus(); } catch (_) {}
      sendPage(true);
    });
    appFrame.src = start;
    document.body.insertBefore(appFrame, host.isConnected ? host : null);
    setInterval(syncFromInner, 700);   // pages without the snippet, or other script-driven changes
  }
  if (shellAllowed()) {
    if (document.body) startShell(); else document.addEventListener("DOMContentLoaded", startShell);
  }

  // ---------- messages from the chat window ----------
  window.addEventListener("message", function (e) {
    if (e.origin !== AGENT) return;
    var m = e.data || {};
    var fromFrame = !!(frame && e.source === frame.contentWindow);
    var fromPopup = !!(popupWin && e.source === popupWin);
    if (!fromFrame && !fromPopup && m.nicky !== "popout-hello") return;
    var src = e.source;
    var reply = function (o) { o.nicky = m.nicky; o.rid = m.rid; try { src.postMessage(o, AGENT); } catch (_) {} };
    switch (m.nicky) {
      case "popout-hello":
        var isNew = popupWin !== src;
        popupWin = src;
        if (!popped) setPopped(true);
        if (isOpen) close();
        reply({ ok: true });
        if (isNew) sendPage(true);
        break;
      case "popped": setPopped(true); close(); break;
      case "dock":
        popupWin = null; setPopped(false);
        open("dock");
        post({ nicky: "resume", voice: m.voice === true });
        break;
      case "ready":
        frameReady = true;
        var q = outbox.splice(0);
        for (var i = 0; i < q.length; i++) post(q[i]);
        post({ nicky: "shell", on: !!appFrame });
        sendPage(true);
        break;
      case "token":
        Promise.resolve().then(function () {
          if (typeof cfg.getToken !== "function") throw new Error("NickyConfig.getToken is missing");
          return cfg.getToken();
        }).then(function (t) { reply({ token: String(t || "").trim() }); })
          .catch(function (err) { reply({ error: String((err && err.message) || err) }); });
        break;
      case "scan": reply({ result: scan() }); break;
      case "open_page": reply({ result: navigate(m.id, fromPopup) }); break;
      case "state":
        chatLive = m.live === true; chatVoice = m.voice === true; chatSpeaking = m.speaking === true;
        wrap.classList.toggle("live", chatLive);
        break;
      case "minimise": close(); break;
      case "look":
        // See-through window: the chat paints its own (partly clear) background,
        // and the page behind is softly blurred so text stays readable.
        if (fromFrame) {
          var op = Math.max(0.5, Math.min(1, Number(m.opacity) || 1));
          var clear = op < 1;
          panel.style.background = clear ? "transparent" : "";
          panel.style.backdropFilter = panel.style.webkitBackdropFilter = clear ? "blur(" + Math.round((1 - op) * 24) + "px)" : "";
          if (frame) frame.style.background = clear ? "transparent" : "";
        }
        break;
      case "image": showImage(m, reply); break;
      case "video": showVideo(m, reply); break;
      case "action": runAction(m, reply); break;
      case "point": pointAt(m, reply); break;
      case "fill": fillForm(m, reply); break;
      case "click": clickOn(m, reply); break;
      case "drag-start": if (fromFrame) startDrag(m); break;
      case "drag-move": if (fromFrame && drag) drag.moveFromFrame(Number(m.cx), Number(m.cy)); break;
      case "drag-end": if (fromFrame && drag) drag.up(); break;
      case "drag-reset": if (fromFrame) resetPos(); break;
      case "reload-page": if (fromFrame) reloadPage(); break;
    }
  });

  // The admin moved to another page (a menu link, a refresh, or Nicky's
  // open_page) during a chat: reopen it here and carry on.
  try {
    var saved = JSON.parse(sessionStorage.getItem(REOPEN_KEY) || "null");
    sessionStorage.removeItem(REOPEN_KEY);
    if (!popped && saved && typeof saved === "object" && Date.now() - saved.t < 60000 && (saved.open || saved.live)) {
      var go = function () {
        mount();
        open("resume");
        if (saved.live) post({ nicky: "resume", voice: saved.voice === true });
        else if (!saved.open) close();
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
    }
  } catch (_) {}

  // Pop-out housekeeping: notice when Nicky's window is closed, and forget a
  // stale "popped" flag if her window never says hello on this page.
  if (popped) {
    wrap.classList.add("popped");
    setTimeout(function () { if (!popupWin) setPopped(false); }, 5000);
  }
  setInterval(function () {
    if (popupWin && popupWin.closed) { popupWin = null; setPopped(false); wrap.classList.remove("live"); }
  }, 1500);

  window.Nicky = { open: function () { open("api"); }, close: close };
})();
