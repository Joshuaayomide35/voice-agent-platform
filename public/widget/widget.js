/* Nicky chat window (runs inside the iframe served by the agent service). */
(() => {
  "use strict";
  const RATE = 24000;
  // Pop-out mode: Nicky runs in her own window (opened from the chat), so she
  // keeps talking while the admin moves between CRM pages. The CRM tab is then
  // window.opener instead of window.parent.
  const QS = new URLSearchParams(location.search);
  const POPOUT = QS.has("popout");
  // The pop-out is opened by the chat panel inside the CRM page, so its opener
  // is that panel; the CRM tab itself is the panel's parent. A tab keeps the
  // same window across page changes, so this link survives CRM navigation.
  function crmTab() {
    try { const o = window.opener; return o ? (o.parent && o.parent !== o ? o.parent : o) : null; } catch (_) { return null; }
  }
  let HOST = POPOUT ? crmTab() : window.parent;
  const $ = (id) => document.getElementById(id);
  const app = $("app"), log = $("log"), input = $("input"), voicebar = $("voicebar");

  const st = {
    state: "idle",            // idle | connecting | live | ended
    ws: null, cfg: null,
    page: null, pages: [],
    greetNext: true, resuming: false,
    speaker: true, micOn: false, micMuted: false,
    audio: { ctx: null, next: 0, sources: [], speaking: false, speakTimer: null, stream: null, node: null, buf: [], rpos: 0, last: 0 },
    queued: [], bots: {}, cur: null, user: {}, activity: null, typingAt: 0, closedByUs: false,
  };

  // ---------- small DOM helpers ----------
  // The assistant's name (from the settings: ui.title / agentName). "Nicky" by default.
  function AN() { const c = st.cfg || {}; return (c.ui && c.ui.title) || c.agentName || "Nicky"; }
  function renameStatic(name) {
    if (!name || name === "Nicky") return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.includes("Nicky")) n.nodeValue = n.nodeValue.replace(/Nicky/g, name);
    document.querySelectorAll("[aria-label],[title]").forEach((e) => {
      ["aria-label", "title"].forEach((a) => { const v = e.getAttribute(a); if (v && v.includes("Nicky")) e.setAttribute(a, v.replace(/Nicky/g, name)); });
    });
  }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function svg(path) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.innerHTML = path; return s; }
  const ICON = {
    play: '<path d="M8 5v14l11-7z"/>',
    expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
    spin: '<path d="M21 12a9 9 0 1 1-6.2-8.6"/>',
  };
  function scrollDown(force) {
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 140;
    if (force || near) requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  }
  function hideWelcome() { const w = $("welcome"); if (w) w.remove(); }
  function add(node) { hideWelcome(); log.appendChild(node); scrollDown(true); return node; }
  function msg(role, text, ph) { const m = el("div", "msg " + role + (ph ? " ph" : ""), text); return add(m); }
  function typingDots(node) { node.textContent = ""; const t = el("span", "typing"); t.append(el("i"), el("i"), el("i")); node.appendChild(t); }
  function sys(text, actions) {
    const s = el("div", "sys", text);
    if (actions && actions.length) {
      const a = el("div", "act");
      actions.forEach(([label, fn]) => { const b = el("button", "", label); b.type = "button"; b.onclick = () => { s.remove(); fn(); }; a.appendChild(b); });
      s.appendChild(a);
    }
    return add(s);
  }

  // ---------- status ----------
  function setState(s) {
    st.state = s;
    app.dataset.state = s;
    updateStatus();
  }
  function updateStatus() {
    toParent({ nicky: "state", live: st.state === "live" || st.state === "connecting", voice: st.micOn || !!st.wantVoice, speaking: st.audio.speaking, popout: POPOUT });
    let t = "Ready to help";
    if (st.state === "connecting") t = "Connecting...";
    else if (st.state === "live") t = st.audio.speaking ? "Speaking..." : st.micOn ? (st.micMuted ? "Mic muted" : "Listening...") : "Online";
    $("statusText").textContent = t;
    voicebar.hidden = !(st.state === "live" && st.micOn);
    // "End" is always on screen while a conversation is running (typed or voice).
    $("btnEndChat").hidden = !(st.state === "live" || st.state === "connecting");
    voicebar.dataset.mode = st.micMuted ? "muted" : st.audio.speaking ? "speaking" : "listening";
    $("vtext").textContent = st.micMuted ? "Your mic is muted" : st.audio.speaking ? "" + AN() + " is speaking. Talk to interrupt" : "Listening... just talk";
    $("btnMic").setAttribute("aria-pressed", String(st.micOn));
    $("btnMic").setAttribute("aria-label", st.micOn ? "Stop talking (switch to typing)" : "Talk");
    $("btnMute").setAttribute("aria-pressed", String(st.micMuted));
    $("btnMute").textContent = st.micMuted ? "Unmute mic" : "Mute mic";
  }

  // ---------- talking to the CRM page (parent) ----------
  let parentOrigin = null;
  const pending = new Map();
  let rid = 0;
  function toParent(m) { try { if (HOST && HOST !== window) HOST.postMessage(m, parentOrigin || "*"); } catch (_) {} }
  function ask(kind, extra, ms) {
    return new Promise((resolve, reject) => {
      const id = ++rid;
      const t = setTimeout(() => { pending.delete(id); reject(new Error("The page did not answer.")); }, ms || 8000);
      pending.set(id, (m) => { clearTimeout(t); pending.delete(id); m.error ? reject(new Error(m.error)) : resolve(m); });
      toParent(Object.assign({ nicky: kind, rid: id }, extra || {}));
    });
  }
  window.addEventListener("message", (e) => {
    if (!HOST || !e.data || typeof e.data.nicky !== "string") return;
    if (e.source !== HOST) {
      // Pop-out: the CRM tab answers our hello; use exactly that window from now on.
      if (!(POPOUT && e.data.nicky === "popout-hello" && e.source && e.source === crmTab())) return;
      HOST = e.source;
    }
    if (!parentOrigin) parentOrigin = e.origin;
    if (e.origin !== parentOrigin) return;
    const m = e.data;
    if (m.rid && pending.has(m.rid)) return pending.get(m.rid)(m);
    switch (m.nicky) {
      case "page":
        st.page = m.page || null;
        st.pages = Array.isArray(m.pages) ? m.pages : [];
        st.actions = Array.isArray(m.actions) ? m.actions : [];
        if (st.state === "live") send({ type: "page.context", page: st.page, pages: st.pages, actions: st.actions });
        break;
      case "opened": setTimeout(() => input.focus({ preventScroll: true }), 220); break;
      case "resume": resume(m.voice === true); break;
      case "shell": st.shell = m.on === true; if (!POPOUT) $("btnPop").hidden = st.shell; break;   // persistent mode: no need for a separate window
      case "minimised": break;
    }
  });

  // ---------- connection ----------
  function send(o) { if (st.ws && st.ws.readyState === 1) st.ws.send(JSON.stringify(o)); }

  async function start(opts) {
    opts = opts || {};
    if (st.state === "live") {
      if (opts.voice && !st.micOn) startMic();
      if (opts.text) sendText(opts.text);
      if (opts.file) send(opts.file);
      return;
    }
    if (st.state === "connecting") { if (opts.text) st.queued.push(opts.text); if (opts.file) st.queued.push(opts.file); if (opts.voice) st.wantVoice = true; return; }
    ensureAudio();               // must happen inside the click, for audio playback
    st.queued = opts.text ? [opts.text] : opts.file ? [opts.file] : [];
    st.wantVoice = !!opts.voice;
    if (st.wantVoice) st.micPromise = getMic();
    setState("connecting");

    let token;
    try { token = (await ask("token")).token; }
    catch (e) { return fail("I couldn't confirm who you are. Please refresh the page and try again."); }
    if (!token) return fail("I couldn't confirm who you are. Please refresh the page and try again.");

    const greet = st.greetNext && !st.queued.length;
    st.greetNext = false;
    const ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws");
    st.ws = ws; st.closedByUs = false;
    ws.onopen = () => ws.send(JSON.stringify({ type: "auth", token, page: st.page, pages: st.pages, actions: st.actions || [], greet }));
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } onEvent(m); };
    ws.onclose = () => {
      if (st.ws !== ws) return;
      st.ws = null;
      stopMic(true);
      if (st.state === "live" || st.state === "connecting") {
        setState("ended");
        if (!st.closedByUs) sys("The connection was lost.", [["Reconnect", () => start({ voice: st.wantVoice })]]);
      }
    };
  }
  function fail(text) { setState("idle"); stopMic(true); sys(text); }

  function endChat() { st.closedByUs = true; send({ type: "end" }); }

  function sendText(text) {
    text = text.trim();
    if (!text) return;
    msg("me", text);
    if (st.state !== "live") return start({ text });
    // Typing while Nicky is still answering interrupts her, like talking does.
    if (st.cur && st.bots[st.cur]) { send({ type: "response.cancel" }); stopPlayback(); }
    send({ type: "user.text", text });
  }

  // ---------- spreadsheets (Excel .xlsx or .csv) ----------
  // Read in the browser: only the table's text goes to Nicky, never the file.
  const MAX_ROWS = 300, MAX_COLS = 30, MAX_CELL = 200;
  async function inflateRaw(bytes) {
    const ds = new DecompressionStream("deflate-raw");
    const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
  }
  async function unzip(buf, wanted) {
    const v = new DataView(buf), u8 = new Uint8Array(buf), files = {};
    let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("not a zip");
    let p = v.getUint32(e + 16, true);
    const n = v.getUint16(e + 10, true), dec = new TextDecoder();
    for (let i = 0; i < n && v.getUint32(p, true) === 0x02014b50; i++) {
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
      const nl = v.getUint16(p + 28, true), el2 = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
      if (wanted(name)) {
        const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
        const data = u8.subarray(start, start + size);
        files[name] = dec.decode(method === 8 ? await inflateRaw(data) : data);
      }
      p += 46 + nl + el2 + cl;
    }
    return files;
  }
  const colIndex = (ref) => { let n = 0; for (const ch of String(ref).replace(/\d+/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  async function readXlsx(buf) {
    const f = await unzip(buf, (n) => n === "xl/sharedStrings.xml" || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    const sheetName = Object.keys(f).filter((k) => k.startsWith("xl/worksheets/")).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
    if (!sheetName) throw new Error("no sheet");
    const xml = (t) => new DOMParser().parseFromString(t, "application/xml");
    const shared = f["xl/sharedStrings.xml"] ? [...xml(f["xl/sharedStrings.xml"]).getElementsByTagName("si")].map((si) => [...si.getElementsByTagName("t")].map((t) => t.textContent).join("")) : [];
    const rows = [];
    for (const r of xml(f[sheetName]).getElementsByTagName("row")) {
      const row = [];
      for (const c of r.getElementsByTagName("c")) {
        const t = c.getAttribute("t"), vEl = c.getElementsByTagName("v")[0];
        let val = t === "s" ? shared[Number(vEl && vEl.textContent)] : t === "inlineStr" ? [...c.getElementsByTagName("t")].map((x) => x.textContent).join("") : vEl ? vEl.textContent : "";
        if (t === "b") val = val === "1" ? "TRUE" : "FALSE";
        row[colIndex(c.getAttribute("r") || "A")] = val == null ? "" : String(val);
      }
      rows.push(Array.from(row, (x) => x || ""));
      if (rows.length > MAX_ROWS + 1) break;
    }
    return rows;
  }
  function readCsv(text) {
    const rows = []; let row = [], cell = "", q = false;
    const sep = (text.split("\n")[0].match(/;/g) || []).length > (text.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; if (rows.length > MAX_ROWS + 1) break; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  // Excel stores dates as day numbers: turn them back into 2026-11-20 in date columns.
  const excelDate = (n) => { const d = new Date(Math.round((Number(n) - 25569) * 86400000)); return isNaN(d) ? n : d.toISOString().slice(0, 10); };
  async function readSheet(file) {
    if (file.size > 5 * 1024 * 1024) throw new Error("big");
    const isCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
    let rows = isCsv ? readCsv(await file.text()) : await readXlsx(await file.arrayBuffer());
    rows = rows.filter((r) => r.some((c) => String(c).trim()));
    if (!rows.length) throw new Error("empty");
    const columns = rows[0].slice(0, MAX_COLS).map((c, i) => String(c).trim().slice(0, 60) || "Column " + (i + 1));
    const body = rows.slice(1);
    const dateCols = columns.map((c) => /date|day|dob|birth/i.test(c));
    const clean = body.slice(0, MAX_ROWS).map((r) => columns.map((_, i) => {
      let v = String(r[i] == null ? "" : r[i]).trim();
      if (!isCsv && dateCols[i] && /^\d{4,5}(\.\d+)?$/.test(v) && +v > 20000 && +v < 80000) v = excelDate(v);
      return v.slice(0, MAX_CELL);
    }));
    const out = { type: "user.file", name: file.name.slice(0, 120), columns, rows: clean, totalRows: body.length };
    while (out.rows.length > 1 && JSON.stringify(out).length > 400000) out.rows.pop();   // the connection takes up to 512 KB
    return out;
  }
  async function attachFile(file) {
    if (!file) return;
    try {
      const sheet = await readSheet(file);
      msg("me", "📎 " + sheet.name + " (" + sheet.totalRows + " row" + (sheet.totalRows === 1 ? "" : "s") + ")");
      if (st.state === "live") send(sheet); else start({ file: sheet });
    } catch (e) {
      sys(e.message === "big" ? "That file is too big. Please use a file under 5 MB." : e.message === "empty" ? "That file looks empty." : "I couldn't read that file. Please use an Excel (.xlsx) or CSV file.");
    }
  }

  // The admin went to another CRM page during a chat: reconnect quietly (no
  // greeting), show the last messages, and turn the mic back on if it was on.
  async function resume(voice) {
    if (st.state === "live" || st.state === "connecting") return;
    st.resuming = true;
    st.greetNext = false;
    await start({ voice });
  }

  // Browsers only play sound after a click on the new page. If Nicky's voice
  // is blocked, the first tap anywhere in the chat window turns it back on.
  function unlockAudioIfNeeded() {
    const A = st.audio;
    if (!A.ctx || A.ctx.state === "running" || !st.speaker) return;
    const note = sys("Your browser paused " + AN() + "'s voice when the page changed.", [["Turn sound on", () => ensureAudio()]]);
    note.classList.add("unlock");
    const once = () => { ensureAudio(); if (A.ctx.state === "running" && note.isConnected) note.remove(); document.removeEventListener("pointerdown", once, true); };
    document.addEventListener("pointerdown", once, true);
  }

  // ---------- events from the service ----------
  const REASONS = {
    silence: ["Chat paused because it was quiet for a while.", "Continue"],
    max_duration: ["This chat reached its time limit.", "Start a new chat"],
    user_ended: ["Chat ended.", "Continue"],
    token_expired: ["Your session expired. Please refresh the page to keep chatting.", null],
    identity_changed: ["Your login changed. Please refresh the page.", null],
    auth_failed: ["I couldn't confirm who you are. Please refresh the page.", null],
    auth_timeout: ["Connecting took too long.", "Try again"],
    too_many_sessions: ["{name} is already open in another tab or window. Close it there, then try again.", "Try again"],
    server_busy: ["{name} is very busy right now. Please try again in a minute.", "Try again"],
    upstream_unavailable: ["{name} couldn't reach the voice service.", "Try again"],
    upstream_closed: ["The voice service closed the chat.", "Continue"],
    server_shutdown: ["{name} is restarting.", "Try again"],
  };

  function onEvent(m) {
    switch (m.type) {
      case "progress": showProgress(m.progress); break;
      case "ready":
        setState("live");
        showProgress(m.progress);
        // Messages typed while connecting go out in order.
        st.queued.splice(0).forEach((t, i) => setTimeout(() => send(typeof t === "string" ? { type: "user.text", text: t } : t), i * 400));
        if (st.wantVoice) startMic();
        if (st.resuming) {
          st.resuming = false; send({ type: "history.list" }); st.showRecentOnce = true;
          setTimeout(unlockAudioIfNeeded, 600);
        }
        break;

      case "response.created": {
        const id = (m.response && m.response.id) || "r" + Date.now();
        st.bots[id] = { el: null, said: "", text: "" };
        st.cur = id;
        st.curHasId = !!(m.response && m.response.id);
        break;
      }
      case "response.output_audio.delta": case "response.audio.delta":
        play(m.delta); break;
      case "response.output_audio_transcript.delta": case "response.audio_transcript.delta":
        botText("said", m.delta, m.response_id); break;
      case "response.output_text.delta": case "response.text.delta":
        botText("text", m.delta, m.response_id); break;
      case "response.done": {
        const id = (m.response && m.response.id) || st.cur;
        const b = st.bots[id];
        if (b && b.el && !b.el.textContent.trim()) b.el.remove();
        delete st.bots[id];
        if (st.cur === id) st.cur = null;
        clearActivity();
        break;
      }

      case "input_audio_buffer.speech_started":
        stopPlayback();
        userBubble(m.item_id, null);
        break;
      case "conversation.item.input_audio_transcription.updated":
        userBubble(m.item_id, m.transcript || "", false); break;
      case "conversation.item.input_audio_transcription.completed":
        userBubble(m.item_id, m.transcript || "", true); break;
      case "conversation.item.input_audio_transcription.failed":
        userBubble(m.item_id, "", true); break;

      case "tool.call": runTool(m); break;
      case "tool.activity": showActivity(m.name); break;
      case "kb.cards": showCards(m.cards || []); break;

      case "history": renderHistory(m); break;
      case "history.deleted":
        $("confirm").hidden = true;
        renderHistory({ enabled: true, conversations: [] });
        sys("Your chat history was deleted.");
        break;

      case "notice":
        if (m.code === "ending_soon") sys("This chat will end in about a minute. You can start a new one right after.");
        break;
      case "auth.refresh_needed":
        ask("token").then((r) => r.token && send({ type: "auth.refresh", token: r.token })).catch(() => {});
        break;

      case "session.ended": {
        st.closedByUs = true;
        stopMic(true);
        stopPlayback();
        clearActivity();
        setState("ended");
        const [rawText, action] = REASONS[m.reason] || ["Chat ended.", "Continue"];
        const text = rawText.replace("{name}", AN());
        sys(text, action ? [[action, () => start({ voice: m.reason === "silence" ? false : false })]] : []);
        if (st.ws) { try { st.ws.close(); } catch (_) {} }
        break;
      }
      case "error":
        if (m.code === "history_unavailable") $("historyBody").replaceChildren(el("div", "empty", "Previous chats are not available right now."));
        else if (m.code === "upstream_error") sys("Sorry, something went wrong on my side. Please try again.");
        break;
    }
  }

  // Each answer has its own bubble (by response id), so late words from an
  // interrupted answer never spill into the next one.
  function botText(kind, delta, responseId) {
    if (!delta) return;
    // If xAI gives response ids, use them; otherwise everything goes to the current answer.
    const id = responseId && st.curHasId ? responseId : st.cur || "r0";
    if (responseId && st.curHasId && !st.bots[id]) return; // answer already finished or cancelled
    const b = st.bots[id] || (st.bots[id] = { el: null, said: "", text: "" });
    b[kind] += delta;
    if (kind === "text" && b.said) return; // the spoken transcript wins when both arrive
    if (!b.el) { clearActivity(); b.el = msg("bot", ""); }
    b.el.textContent = kind === "said" ? b.said : b.text;
    scrollDown();
  }

  // One bubble per spoken sentence. The speech-to-text service may send several
  // updates and even several "completed" versions for one sentence (sometimes
  // with a new id): they all go into the same bubble.
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  function sameSentence(a, b) { a = norm(a); b = norm(b); return !!a && !!b && (a.startsWith(b) || b.startsWith(a)); }
  function lastMsg() { const all = log.querySelectorAll(".msg"); return all[all.length - 1] || null; }
  function userBubble(id, text, final) {
    id = id || "_";
    let b = st.user[id];
    if (b && !b.isConnected) b = null;
    if (!b && text) {
      // Same sentence as the user's latest bubble (nothing from Nicky after it)?
      const last = lastMsg();
      if (last && last.classList.contains("me") && Date.now() - (last._t || 0) < 20000 && sameSentence(last.textContent, text)) b = last;
    }
    if (!b) {
      if (final && !text) return;
      b = msg("me", "", true);
      typingDots(b);
    }
    st.user[id] = b;
    b._t = Date.now();
    // Never replace a sentence with a shorter, earlier version of itself.
    if (text && !(b._final && norm(b.textContent).length > norm(text).length && sameSentence(b.textContent, text))) { b.textContent = text; b.classList.remove("ph"); }
    // A pause can split one sentence into two pieces, and the second piece
    // repeats the first: keep only the longer one.
    if (b.isConnected && b.textContent.trim()) {
      let prev = b.previousElementSibling;
      while (prev && !prev.classList.contains("msg")) prev = prev.previousElementSibling;
      if (prev && prev.classList.contains("me") && Date.now() - (prev._t || 0) < 20000 && sameSentence(prev.textContent, b.textContent) && norm(prev.textContent).length <= norm(b.textContent).length) {
        prev.remove();
        for (const k in st.user) if (st.user[k] === prev) st.user[k] = b;
      }
    }
    if (final) {
      if (!b.textContent.trim() || b.querySelector(".typing")) { b.remove(); delete st.user[id]; }
      else b._final = true;
    }
    const keys = Object.keys(st.user);
    if (keys.length > 30) delete st.user[keys[0]];
    scrollDown();
  }

  const ACTIVITY = { scan_page: "Looking at your screen...", search_site: "Checking the help guides...", get_page_help: "Checking the help guide for this page...", open_page: "Opening the page...", run_crm_action: "Doing it in the CRM...", point_at: "Showing you on the screen...", fill_form: "Filling it in for you...", click_on: "Clicking it for you...", update_profile: "" };
  function showActivity(name) {
    clearActivity();
    if (ACTIVITY[name] === "") return;   // quiet tools (saving the profile) show nothing
    const a = el("div", "activity");
    a.append(svg(ICON.spin), el("span", "", ACTIVITY[name] || "Working on it..."));
    st.activity = add(a);
  }
  function clearActivity() { if (st.activity) { st.activity.remove(); st.activity = null; } }

  // "Training 1: 5 of 15 steps" bar under the header; Continue picks up the next step.
  function showProgress(p) {
    const bar = $("progress");
    if (!bar) return;
    if (!p || !p.total || !p.started) { bar.hidden = true; return; }
    const pct = Math.round((p.done / p.total) * 100);
    $("progressText").textContent = "Training " + p.training + ": " + p.done + " of " + p.total + " steps done" + (p.done >= p.total ? " 🎉" : "");
    $("progressNext").textContent = p.next && p.done < p.total ? "Next: " + p.next : "";
    $("progressFill").style.width = pct + "%";
    $("progressGo").hidden = p.done >= p.total;
    bar.hidden = false;
  }

  async function runTool(m) {
    showActivity(m.name);
    let args = {};
    try { args = JSON.parse(m.arguments || "{}"); } catch (_) {}
    let output;
    try {
      if (m.name === "scan_page") output = (await ask("scan", {}, 5000)).result;
      else if (m.name === "open_page") output = (await ask("open_page", { id: String(args.page_id || "") }, 5000)).result;
      else if (m.name === "point_at") output = (await ask("point", { label: String(args.label || "") }, 5000)).result;
      else if (m.name === "fill_form") output = (await ask("fill", { fields: Array.isArray(args.fields) ? args.fields : [] }, 8000)).result;
      else if (m.name === "click_on") output = (await ask("click", { label: String(args.label || ""), near: String(args.near || ""), confirmed: args.confirmed === true }, 12000)).result;
      else if (m.name === "run_crm_action") output = (await ask("action", { action: String(args.action || ""), details: args.details || {} }, 30000)).result;
      else output = { error: "This tool is not available here." };
    } catch (e) {
      output = { error: "Could not reach the page: " + e.message };
    }
    send({ type: "tool.result", call_id: m.call_id, output });
  }

  // ---------- help cards: videos, images, articles ----------
  // Screenshots open large on top of the CRM page (not in a new tab). If the page
  // can't show it (pop-out window, or the CRM blocks it), the chat window shows it.
  function showImage(c) {
    const inChat = () => {
      const ov = el("div", "viewer");
      const im = el("img"); im.src = c.url; im.alt = c.title || "Image";
      const x = el("button", "vx", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close image");
      ov.append(im, x, el("div", "vh", "Click the image to zoom \u00b7 click outside to close"));
      const closeV = () => { ov.remove(); document.removeEventListener("keydown", esc, true); };
      const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); closeV(); } };
      im.onclick = (e) => { e.stopPropagation(); ov.classList.toggle("zoom"); };
      ov.onclick = closeV; x.onclick = closeV;
      document.addEventListener("keydown", esc, true);
      document.body.appendChild(ov);
    };
    if (POPOUT) return inChat();
    ask("image", { url: c.url, title: c.title || "" }, 4500).then((r) => { if (!r || !r.ok) inChat(); }).catch(inChat);
  }

  // Videos: "Watch large" opens them big on top of the CRM page, like screenshots.
  // If the page can't show it (pop-out window, or the CRM blocks it), the chat window shows it full size.
  function showVideo(c) {
    const big = { title: c.title || "", embed: c.embed || "", url: c.file ? c.url : "" };
    const inChat = () => {
      const ov = el("div", "viewer vplay");
      const box = el("div", "vbox");
      if (big.url) { const v = document.createElement("video"); v.src = big.url; v.controls = true; v.autoplay = true; v.playsInline = true; box.appendChild(v); }
      else { const f = document.createElement("iframe"); f.src = big.embed; f.title = big.title || "Video"; f.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin"; box.appendChild(f); }
      const x = el("button", "vx", "\u00d7"); x.type = "button"; x.setAttribute("aria-label", "Close video");
      ov.append(box, x, el("div", "vh", "Esc or click outside to close"));
      const closeV = () => { ov.remove(); document.removeEventListener("keydown", esc, true); };
      const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); closeV(); } };
      box.onclick = (e) => e.stopPropagation();
      ov.onclick = closeV; x.onclick = closeV;
      document.addEventListener("keydown", esc, true);
      document.body.appendChild(ov);
      try { x.focus(); } catch (_) {}
    };
    if (POPOUT) return inChat();
    ask("video", big, 4500).then((r) => { if (!r || !r.ok) inChat(); }).catch(inChat);
  }
  function largeButton(onOpen) {
    const b = el("button", "vlarge"); b.type = "button"; b.title = "Watch large"; b.setAttribute("aria-label", "Watch the video large");
    b.append(svg(ICON.expand), el("span", "", "Watch large"));
    b.onclick = onOpen;
    return b;
  }

  function showCards(cards) {
    clearActivity();
    const box = el("div", "cards");
    cards.slice(0, 6).forEach((c) => {
      if (c && /^\/kb-media\/(?:[A-Za-z0-9_-]+\/)?[A-Za-z0-9._-]+$/.test(c.url || "")) c = { ...c, url: location.origin + c.url };   // guide files from this service
      if (!c || !/^https?:\/\//.test(c.url || c.embed || "") || (/^http:/.test(c.url || "") && location.protocol === "https:")) return;
      if (c.type === "video" && c.file && c.url.startsWith(location.origin + "/kb-media/")) {
        // A video uploaded with the guides: plays right here.
        const card = el("div", "card");
        const cap = el("div", "cap"); cap.append(svg(ICON.play), el("span", "", c.title || "Video"));
        const v = document.createElement("video");
        v.src = c.url; v.controls = true; v.preload = "metadata"; v.playsInline = true; v.className = "own-video";
        v.onerror = () => card.remove();
        cap.appendChild(largeButton(() => { try { v.pause(); } catch (_) {} showVideo({ ...c, file: true }); }));
        card.append(cap, v); box.appendChild(card);
      } else if (c.type === "video" && /^https:\/\/(player\.vimeo\.com|www\.youtube-nocookie\.com)\//.test(c.embed || "")) {
        const card = el("div", "card");
        const cap = el("div", "cap"); cap.append(svg(ICON.play), el("span", "", c.title || "Video"));
        const v = el("div", "vid");
        const f = document.createElement("iframe");
        f.src = c.embed; f.title = c.title || "Video"; f.loading = "lazy";
        f.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media"; f.allowFullscreen = true;
        f.referrerPolicy = "strict-origin-when-cross-origin";
        v.appendChild(f);
        cap.appendChild(largeButton(() => { f.src = c.embed; showVideo({ ...c, file: false }); }));   // reloading the small one stops it
        card.append(cap, v); box.appendChild(card);
      } else if (c.type === "image") {
        const card = el("div", "card");
        const img = document.createElement("img");
        img.src = c.url; img.alt = c.title || "Image"; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
        img.title = "Click to enlarge";
        img.onclick = () => showImage(c);
        img.onerror = () => card.remove();
        const cap = el("div", "cap"); cap.append(svg(ICON.img), el("span", "", c.title || "Image"));
        card.append(img, cap); box.appendChild(card);
      } else {
        const a = el("a", "card"); a.href = c.url; a.target = "_blank"; a.rel = "noopener noreferrer";
        let host = ""; try { host = new URL(c.url).hostname; } catch (_) {}
        const t = el("div", "t", c.title || host); const wrap = el("div"); wrap.style.flex = "1";
        wrap.append(t, el("div", "u", host));
        a.append(svg(ICON.doc), wrap, svg(ICON.ext)); box.appendChild(a);
      }
    });
    if (box.childNodes.length) add(box);
  }

  // ---------- previous chats ----------
  function fmtDate(d) {
    try { return new Date(d).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (_) { return ""; }
  }
  function renderHistory(m) {
    if (st.showRecentOnce) {
      st.showRecentOnce = false;
      const last = (m.conversations || []).find((c) => c.messages && c.messages.length);
      if (last) {
        const frag = document.createDocumentFragment();
        frag.appendChild(el("div", "divider", "Earlier in this chat"));
        last.messages.slice(-6).forEach((x) => frag.appendChild(el("div", "msg old " + (x.role === "user" ? "me" : "bot"), x.content)));
        frag.appendChild(el("div", "divider", "Now on: " + ((st.page && st.page.title) || "this page")));
        hideWelcome(); log.insertBefore(frag, log.firstChild); scrollDown(true);
      } else {
        sys("You're now on " + ((st.page && st.page.title) || "the new page") + ". Ask your next question, or tap the mic.");
      }
      if ($("history").hidden) return;
    }
    const body = $("historyBody");
    body.replaceChildren();
    if (m.enabled === false) { body.appendChild(el("div", "empty", "Chat history is turned off.")); $("btnDelete").hidden = true; return; }
    $("btnDelete").hidden = false;
    const list = m.conversations || [];
    if (!list.length) { body.appendChild(el("div", "empty", "No previous chats yet." + (st.cfg && st.cfg.retentionDays > 0 ? " Chats are kept for " + st.cfg.retentionDays + " days." : ""))); return; }
    list.forEach((c) => {
      const d = el("details", "conv");
      const s = el("summary");
      const firstQ = (c.messages.find((x) => x.role === "user") || c.messages[0] || {}).content || "";
      s.append(el("div", "when", fmtDate(c.startedAt)), el("div", "first", c.summary || firstQ));
      const lines = el("div", "lines");
      c.messages.forEach((x) => { const p = el("div"); const b = el("b", "", x.role === "user" ? "You: " : "" + AN() + ": "); p.append(b, document.createTextNode(x.content)); lines.appendChild(p); });
      d.append(s, lines);
      body.appendChild(d);
    });
  }
  async function http(path, method) {
    const t = (await ask("token")).token;
    const r = await fetch(path, { method, headers: { Authorization: "Bearer " + t } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  async function openHistory() {
    $("history").hidden = false;
    $("historyBody").replaceChildren(el("div", "empty", "Loading..."));
    $("btnBack").focus();
    if (st.state === "live") return send({ type: "history.list" });
    try { renderHistory(await http("/history/list", "GET")); }
    catch (_) { $("historyBody").replaceChildren(el("div", "empty", "Previous chats are not available right now.")); }
  }
  async function deleteHistory() {
    if (st.state === "live") return send({ type: "history.delete" });
    try { await http("/history/delete", "POST"); onEvent({ type: "history.deleted" }); }
    catch (_) { $("confirm").hidden = true; sys("Sorry, I couldn't delete your history. Please try again."); }
  }

  // ---------- audio playback ----------
  function ensureAudio() {
    const A = st.audio;
    if (!A.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { A.ctx = new AC(); } catch (_) {} }
    }
    if (A.ctx && A.ctx.state === "suspended") A.ctx.resume().catch(() => {});
  }
  function play(b64) {
    const A = st.audio;
    if (!st.speaker || !A.ctx || !b64) return;
    if (A.ctx.state === "suspended") A.ctx.resume().catch(() => {});
    const bin = atob(b64), n = bin.length >> 1, f = new Float32Array(n);
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v & 0x8000) v -= 0x10000; f[i] = v / 32768; }
    const buf = A.ctx.createBuffer(1, n, RATE); buf.copyToChannel(f, 0);
    const src = A.ctx.createBufferSource(); src.buffer = buf; src.connect(A.ctx.destination);
    const t = Math.max(A.ctx.currentTime + 0.03, A.next);
    src.start(t); A.next = t + buf.duration;
    A.sources.push(src); src.onended = () => { A.sources = A.sources.filter((s) => s !== src); };
    if (!A.speaking) { A.speaking = true; updateStatus(); }
    clearTimeout(A.speakTimer);
    A.speakTimer = setTimeout(() => { A.speaking = false; updateStatus(); }, Math.max(0, (A.next - A.ctx.currentTime) * 1000) + 250);
  }
  function stopPlayback() {
    const A = st.audio;
    A.sources.forEach((s) => { try { s.stop(); } catch (_) {} });
    A.sources = []; A.next = 0; clearTimeout(A.speakTimer);
    if (A.speaking) { A.speaking = false; updateStatus(); }
  }

  // ---------- microphone ----------
  function getMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(null);
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }).catch(() => null);
  }
  async function startMic() {
    const A = st.audio;
    ensureAudio();
    const stream = await (st.micPromise || getMic());
    st.micPromise = null;
    if (!stream) {
      st.wantVoice = false;
      sys("I can't use your microphone. Allow microphone access in your browser to talk, or just type below.");
      return updateStatus();
    }
    if (st.state !== "live") { stream.getTracks().forEach((t) => t.stop()); return; }
    try {
      A.stream = stream;
      const srcNode = A.ctx.createMediaStreamSource(stream);
      const silent = A.ctx.createGain(); silent.gain.value = 0; silent.connect(A.ctx.destination);
      if (A.ctx.audioWorklet && window.AudioWorkletNode) {
        await A.ctx.audioWorklet.addModule("mic-worklet.js");
        A.node = new AudioWorkletNode(A.ctx, "nicky-mic");
        A.node.port.onmessage = (e) => onMic(e.data);
      } else {
        A.node = A.ctx.createScriptProcessor(4096, 1, 1);
        A.node.onaudioprocess = (e) => onMic(new Float32Array(e.inputBuffer.getChannelData(0)));
      }
      srcNode.connect(A.node); A.node.connect(silent);
      A.src = srcNode;
      A.rpos = 0; A.last = 0; A.buf = [];
      st.micOn = true; st.micMuted = false; st.wantVoice = true;
    } catch (e) {
      stream.getTracks().forEach((t) => t.stop());
      sys("Your microphone didn't start. You can still type below.");
    }
    updateStatus();
  }
  function stopMic(silent) {
    const A = st.audio;
    if (A.stream) A.stream.getTracks().forEach((t) => t.stop());
    try { if (A.src) A.src.disconnect(); if (A.node) A.node.disconnect(); } catch (_) {}
    A.stream = null; A.node = null; A.src = null; A.buf = [];
    st.micOn = false; st.micMuted = false;
    if (!silent) st.wantVoice = false;
    updateStatus();
  }
  function resample(inp) {
    const A = st.audio, ratio = A.ctx.sampleRate / RATE;
    if (ratio === 1) return inp;
    const c = new Float32Array(inp.length + 1); c[0] = A.last; c.set(inp, 1);
    const out = []; let pos = A.rpos;
    while (pos < c.length - 1) { const i = Math.floor(pos), f = pos - i; out.push(c[i] * (1 - f) + c[i + 1] * f); pos += ratio; }
    A.rpos = pos - (c.length - 1); A.last = c[c.length - 1];
    return Float32Array.from(out);
  }
  function onMic(chunk) {
    const A = st.audio;
    if (!st.micOn || st.micMuted || st.state !== "live") return;
    A.buf.push(resample(chunk));
    if (A.buf.reduce((a, b) => a + b.length, 0) >= 2400) {           // ~100 ms
      const total = A.buf.reduce((a, b) => a + b.length, 0), all = new Int16Array(total); let o = 0;
      A.buf.forEach((c) => { for (let i = 0; i < c.length; i++) { const s = Math.max(-1, Math.min(1, c[i])); all[o++] = s < 0 ? s * 32768 : s * 32767; } });
      A.buf = [];
      const bytes = new Uint8Array(all.buffer); let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      send({ type: "audio", audio: btoa(bin) });
    }
  }

  // ---------- controls ----------
  function autoGrow() { input.style.height = "auto"; input.style.height = Math.min(120, input.scrollHeight) + "px"; $("btnSend").disabled = !input.value.trim(); }
  input.addEventListener("input", () => {
    autoGrow();
    if (st.state === "live" && Date.now() - st.typingAt > 3000) { st.typingAt = Date.now(); send({ type: "user.typing" }); }
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("composer").requestSubmit(); }
  });
  $("composer").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t) return;
    input.value = ""; autoGrow();
    if (st.state !== "live") ensureAudio();
    sendText(t);
  });
  $("btnTalk").onclick = () => start({ voice: true });
  $("progressGo").onclick = () => sendText("Let's continue my training from where we stopped.");
  $("btnAttach").onclick = () => $("fileInput").click();
  $("fileInput").onchange = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; attachFile(f); };
  $("btnMic").onclick = () => {
    if (st.state !== "live" && st.state !== "connecting") return start({ voice: true });
    if (st.micOn) stopMic(); else startMic();
  };
  $("btnMute").onclick = () => { st.micMuted = !st.micMuted; if (st.micMuted) st.audio.buf = []; updateStatus(); };
  $("btnEnd").onclick = () => endChat();
  $("btnEndChat").onclick = () => endChat();
  $("btnSpeaker").onclick = () => {
    st.speaker = !st.speaker;
    if (!st.speaker) stopPlayback();
    const b = $("btnSpeaker");
    b.setAttribute("aria-pressed", String(st.speaker));
    b.setAttribute("aria-label", st.speaker ? "Mute " + AN() + "'s voice" : "Turn " + AN() + "'s voice on");
    b.title = b.getAttribute("aria-label");
  };
  $("btnMin").onclick = () => (POPOUT ? dockBack() : toParent({ nicky: "minimise" }));
  $("btnPop").onclick = popOut;
  // Drag the window by its header (in the CRM page); double-click puts it back.
  if (!POPOUT) {
    const top = document.querySelector(".top");
    let dragging = false;
    top.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button")) return;
      e.preventDefault();
      dragging = true;
      try { top.setPointerCapture(e.pointerId); } catch (_) {}
      toParent({ nicky: "drag-start", cx: e.clientX, cy: e.clientY });
    });
    // While the mouse button is held, the browser keeps sending moves here,
    // even outside this window: pass them on to the page.
    top.addEventListener("pointermove", (e) => { if (dragging) toParent({ nicky: "drag-move", cx: e.clientX, cy: e.clientY }); });
    const endDrag = () => { if (dragging) { dragging = false; toParent({ nicky: "drag-end" }); } };
    top.addEventListener("pointerup", endDrag);
    top.addEventListener("pointercancel", endDrag);
    top.addEventListener("dblclick", (e) => { if (!e.target.closest("button")) toParent({ nicky: "drag-reset" }); });
    top.title = "Drag to move · double-click to put back";
  }
  $("btnRestart").onclick = restartNicky;

  // "Restart Nicky": a fresh connection, without reloading the CRM page.
  // Done inside this window, so her sound keeps working right away.
  function restartNicky() {
    const voice = st.micOn || !!st.wantVoice;
    const old = st.ws;
    if (old) { st.closedByUs = true; try { old.send(JSON.stringify({ type: "end" })); } catch (_) {} st.ws = null; try { old.close(); } catch (_) {} }
    stopMic(true); stopPlayback(); clearActivity();
    setState("idle");
    sys("" + AN() + " restarted.");
    st.resuming = true; st.greetNext = false;
    start({ voice });
  }

  // ---------- pop-out window ----------
  function popOut() {
    const voice = st.micOn || !!st.wantVoice;
    const w = window.open(location.origin + "/widget/?popout=1" + (voice ? "&voice=1" : ""), "nicky-popout",
      "popup=yes,width=420,height=720,left=" + Math.max(0, (screen.availWidth || 1200) - 460) + ",top=60");
    if (!w) { sys("Your browser blocked the pop-out window. Allow pop-ups for this site, then try again."); return; }
    // Hand the chat over to the new window.
    if (st.state === "live" || st.state === "connecting") { st.closedByUs = true; send({ type: "end" }); }
    stopMic(true); stopPlayback();
    st.wantVoice = false;
    toParent({ nicky: "popped" });
  }
  function dockBack() {
    const voice = st.micOn || !!st.wantVoice;
    toParent({ nicky: "dock", voice });
    if (st.state === "live" || st.state === "connecting") { st.closedByUs = true; send({ type: "end" }); }
    setTimeout(() => window.close(), 150);
  }
  $("btnHistory").onclick = openHistory;
  $("btnBack").onclick = () => { $("history").hidden = true; $("confirm").hidden = true; input.focus(); };
  $("btnDelete").onclick = () => { $("confirm").hidden = false; $("btnCancelDelete").focus(); };
  $("btnCancelDelete").onclick = () => { $("confirm").hidden = true; };
  $("btnConfirmDelete").onclick = deleteHistory;
  document.addEventListener("keydown", (e) => {
    // F5 / Ctrl+R while typing to Nicky: refresh only the CRM page, not her.
    if (!POPOUT && st.shell && (e.key === "F5" || ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === "r" || e.key === "R")))) {
      e.preventDefault(); toParent({ nicky: "reload-page" }); return;
    }
    if (e.key !== "Escape") return;
    if (!$("confirm").hidden) $("confirm").hidden = true;
    else if (!$("history").hidden) $("history").hidden = true;
    else if (!POPOUT) toParent({ nicky: "minimise" });
  });

  // ---------- setup ----------
  function applyConfig(c) {
    // Platform "Test agent" panel: /widget/?agentName=Sales shows that agent's name.
    const testName = (new URLSearchParams(location.search).get("agentName") || "").replace(/[\u0000-\u001F<>]/g, "").trim().slice(0, 60);
    if (testName) c = { ...c, agentName: testName, ui: { ...(c.ui || {}), title: testName, welcome: "Testing " + testName + ". Talk or type to try it." } };
    st.cfg = c;
    const ui = c.ui || {};
    const hostAccent = (QS.get("accent") || "").trim();
    const accentNow = /^#[0-9a-fA-F]{3,8}$/.test(hostAccent) ? hostAccent : ui.accent;
    if (accentNow) document.documentElement.style.setProperty("--accent", accentNow);
    document.documentElement.dataset.theme = ui.theme || "light";
    // Window see-through level (admin page > Look & feel): 1 = solid.
    const op = Math.max(0.5, Math.min(1, parseFloat(ui.opacity) || 1));
    document.documentElement.style.setProperty("--alpha", String(op));
    document.documentElement.classList.toggle("seethrough", op < 1);
    if (!POPOUT) toParent({ nicky: "look", opacity: op });
    $("title").textContent = ui.title || c.agentName || "Nicky";
    renameStatic(ui.title || c.agentName);
    $("avatar").textContent = (ui.title || c.agentName || "N").trim().charAt(0).toUpperCase();
    document.title = (ui.title || "Nicky") + " help assistant";
    // The host page may set its own welcome line and chips (?welcome=, ?chip=).
    const clip = (s, n) => String(s || "").replace(/[\u0000-\u001F<>]/g, "").trim().slice(0, n);
    const hostWelcome = clip(QS.get("welcome"), 300), hostChips = QS.getAll("chip").map((s) => clip(s, 80)).filter(Boolean).slice(0, 4);
    if ((hostWelcome || ui.welcome) && !POPOUT) $("welcomeText").textContent = hostWelcome || ui.welcome;
    const chips = $("chips");
    (hostChips.length ? hostChips : ui.suggestions || []).forEach((s) => {
      const b = el("button", "chip", s); b.type = "button";
      b.onclick = () => { ensureAudio(); sendText(s); };
      chips.appendChild(b);
    });
    const foot = $("foot");
    foot.textContent = c.retentionDays ? "Chats are kept for " + c.retentionDays + " days." : "";
  }
  fetch("config.json", { cache: "no-cache" }).then((r) => r.json()).then(applyConfig).catch(() => applyConfig({}));
  setState("idle");
  if (POPOUT) setupPopout();
  else toParent({ nicky: "ready" });

  function setupPopout() {
    document.documentElement.classList.add("popout");
    $("btnPop").hidden = true;
    $("btnMin").title = "Back into the page";
    $("btnMin").setAttribute("aria-label", "Put " + AN() + " back into the page");
    $("btnMin").replaceChildren(svg('<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>'));
    if (!HOST) {
      $("welcomeText").textContent = "Open " + AN() + " from the CRM page to use this window.";
      document.documentElement.classList.add("orphan");
      document.querySelector(".start").hidden = true; $("chips").hidden = true; $("composer").hidden = true;
      return;
    }
    // Tell the CRM tab we are here, and again after each CRM page change.
    const hello = () => { if (HOST.closed) { window.close(); return; } toParent({ nicky: "popout-hello" }); };
    hello(); setInterval(hello, 1500);
    st.greetNext = false;
    st.resuming = true;        // show the last messages once connected
    $("welcomeText").textContent = "" + AN() + " is in her own window now. She keeps talking while you move around the CRM.";
    $("btnTalk").lastChild.textContent = QS.has("voice") ? " Continue talking" : " Talk to " + AN() + "";
    // One click here unlocks sound and the mic for this window.
  }
})();
