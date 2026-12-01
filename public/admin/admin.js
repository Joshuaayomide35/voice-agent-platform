/* Nicky settings page. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const content = $("content");

  // ---------- helpers ----------
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "class") e.className = v;
      else if (k === "value") e.value = v;
      else if (k === "style") e.style.cssText = v; // CSSOM: allowed by the strict CSP
      else if (k === "checked") e.checked = !!v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return e;
  }
  let toastT;
  function toast(text, bad) {
    const t = $("toast"); t.textContent = text; t.className = "toast show" + (bad ? " bad" : "");
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = "toast"; }, 2600);
  }
  async function api(path, method = "GET", body) {
    const r = await fetch("/admin/api" + path, {
      method, credentials: "same-origin",
      headers: Object.assign({ "X-Nicky-Admin": "1" }, body ? { "Content-Type": "application/json" } : {}),
      body: body ? JSON.stringify(body) : undefined,
    });
    let j = {}; try { j = await r.json(); } catch (_) {}
    if (r.status === 401 && path !== "/login") { showLogin(); throw new Error("login"); }
    if (!r.ok) { const e = new Error(j.error || "HTTP " + r.status); e.problems = j.problems; throw e; }
    return j;
  }
  function problemsBox(e) {
    return h("div", { class: "problems", role: "alert" }, "Please fix:", h("ul", null, (e.problems || [e.message]).map((p) => h("li", null, p))));
  }
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
  function set(o, p, v) { const ks = p.split("."); let c = o; ks.slice(0, -1).forEach((k) => { if (c[k] == null || typeof c[k] !== "object") c[k] = {}; c = c[k]; }); c[ks[ks.length - 1]] = v; }

  // ---------- state ----------
  let saved = null, draft = null, voices = [], current = "overview";
  const dirty = () => JSON.stringify(saved) !== JSON.stringify(draft);
  function markDirty() { $("savebar").hidden = !dirty(); }

  // ---------- form fields bound to draft settings ----------
  function field(path, label, opts = {}) {
    const val = get(draft, path);
    const id = "f_" + path.replace(/\W/g, "_");
    let input;
    const onchange = (v) => { set(draft, path, v); markDirty(); };
    if (opts.type === "toggle") {
      input = h("input", { type: "checkbox", id, checked: val !== false && val != null ? val : opts.def, onchange: (e) => onchange(e.target.checked) });
      return h("label", { class: "toggle field" + (opts.wide ? " wide" : "") }, input, label, opts.help ? h("small", null, " " + opts.help) : null);
    }
    if (opts.type === "textarea") input = h("textarea", { id, rows: opts.rows || 3, value: val || "", oninput: (e) => onchange(e.target.value) });
    else if (opts.type === "select") input = h("select", { id, onchange: (e) => onchange(e.target.value) }, opts.options.map(([v, l]) => h("option", { value: v, selected: String(val ?? opts.def) === v }, l)));
    else if (opts.type === "number") input = h("input", { id, type: "number", min: opts.min, max: opts.max, step: opts.step || 1, value: val ?? opts.def ?? "", oninput: (e) => onchange(e.target.value === "" ? undefined : Number(e.target.value)) });
    else if (opts.type === "color") input = h("div", { class: "row" },
      h("input", { id, type: "color", value: val || "#2563eb", oninput: (e) => { onchange(e.target.value); e.target.nextSibling.value = e.target.value; } }),
      h("input", { type: "text", value: val || "#2563eb", style: "max-width:120px", "aria-label": label + " code", oninput: (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) { onchange(e.target.value); e.target.previousSibling.value = e.target.value; } } }));
    else input = h("input", { id, type: "text", value: val ?? "", placeholder: opts.placeholder, list: opts.list, oninput: (e) => onchange(e.target.value) });
    return h("label", { class: "field" + (opts.wide ? " wide" : ""), for: id }, h("span", null, label), input, opts.help ? h("small", null, opts.help) : null);
  }
  const card = (title, sub, ...kids) => h("section", { class: "card" }, h("h2", null, title), sub ? h("p", { class: "sub" }, sub) : null, ...kids);

  // ---------- sections ----------
  const SECTIONS = {
    overview: { title: "Overview", render: renderOverview },
    assistant: { title: "Assistant", settings: true, render: () => [
      card("The assistant", "How Nicky introduces herself and how long a chat can run.",
        h("div", { class: "grid" },
          field("agentName", "Name"),
          voiceField(),
          field("language", "Language", { list: "langs", help: "\"auto\" answers in the language the admin speaks.", placeholder: "auto" }),
          h("datalist", { id: "langs" }, ["auto", "English", "Spanish", "French", "German", "Portuguese", "Russian", "Ukrainian", "Polish"].map((l) => h("option", { value: l }))),
          field("greeting", "Opening line instruction", { type: "textarea", wide: true, rows: 3, help: "What Nicky says when a chat starts. Returning admins are welcomed back automatically." }),
          field("silenceSeconds", "End chat after silence (seconds)", { type: "number", min: 0, max: 600, def: 15, help: "0 = never. Counted after Nicky finishes speaking." }),
          field("maxMinutes", "Longest chat (minutes)", { type: "number", min: 1, max: 120, def: 20 }),
          field("warnBeforeEndSeconds", "Warn before the time limit (seconds)", { type: "number", min: 0, max: 600, def: 60 }),
          field("ratePerMin", "Grok price per minute (USD)", { type: "number", min: 0, max: 100, step: 0.01, def: 0.08, help: "Used for the cost estimate on the overview." }),
          field("addressUserByFirstName", "Call admins by their first name", { type: "toggle", def: false, wide: true }),
          field("pointAtScreen", "Nicky can point at buttons and fields on the screen", { type: "toggle", def: true, wide: true }),
          field("pageControl", "Nicky can fill forms and click buttons for the admin", { type: "toggle", def: true, wide: true, help: "She fills and clicks on the page like the admin would, and always asks before saving or changing data." }),
        )),
      card("Voice provider", "Grok (xAI) and OpenAI can both run Nicky. A chat stays on one provider from start to end. If the chosen provider is full or not answering, Nicky uses the other one automatically.",
        h("div", { class: "grid" },
          field("voiceProvider", "Use", { type: "select", def: "grok", wide: true, options: [
            ["grok", "Grok first (OpenAI takes over when Grok is full or down)"],
            ["openai", "OpenAI first (Grok takes over when OpenAI is full or down)"],
            ["both", "Both: share new chats between Grok and OpenAI"],
          ] }),
          field("grokMaxSessions", "Grok chats at the same time", { type: "number", min: 0, max: 100000, def: 10, help: "Your xAI account's limit (10 on a new account, more as usage grows). 0 = no limit." }),
          field("openaiMaxSessions", "OpenAI chats at the same time", { type: "number", min: 0, max: 100000, def: 0, help: "0 = no limit." }),
          voiceSelect("openaiVoice", "OpenAI voice", OPENAI_VOICES, "openai", "Press Listen to hear it. Marin and Cedar sound the most natural."),
          field("openaiModel", "OpenAI model", { placeholder: "gpt-realtime-mini", def: "gpt-realtime-mini", help: "gpt-realtime-mini is the low-cost one." }),
          field("openaiRatePerMin", "OpenAI price per minute (USD)", { type: "number", min: 0, max: 100, step: 0.01, def: 0.03, help: "Used for the cost estimate on the overview." }),
        )),
    ] },
    memory: { title: "Memory & privacy", settings: true, render: () => [
      card("Chat history", "Saved in the agent's own database, separately for every admin. Never shared between admins.",
        h("div", { class: "grid" },
          field("saveHistory", "Save chat history", { type: "toggle", def: true, wide: true }),
          field("retentionDays", "Delete chats after (days)", { type: "number", min: 0, max: 3650, def: 0, help: "0 = keep forever (recommended). Nothing is deleted unless you set a number." }),
          field("memoryDays", "Nicky looks back (days)", { type: "number", min: 1, max: 3650, def: 30, help: "How far back Nicky reads earlier chats when a new one starts. The admin profile is always used." }),
          field("historyTurns", "Recent messages Nicky remembers", { type: "number", min: 0, max: 100, def: 10 }),
          field("historySummaries", "Summaries of earlier chats", { type: "number", min: 0, max: 20, def: 3, help: "After every chat an AI writes a short summary and notes the admin's mood." }),
          field("alertWebhook", "Alert the team when an admin needs help", { type: "text", wide: true, placeholder: "https://hooks.slack.com/services/...", help: "Optional. When a chat ends with a frustrated or stuck admin, Nicky posts a short message here. Paste a Slack, Teams or Google Chat webhook, or a Zapier / Make / n8n webhook (which can send an email)." }),
        )),
    ] },
    look: { title: "Look & feel", settings: true, render: () => [
      card("Chat window", null,
        h("div", { class: "grid" },
          field("ui.title", "Title"),
          field("ui.subtitle", "Subtitle"),
          field("ui.accent", "Accent colour", { type: "color" }),
          field("ui.theme", "Theme", { type: "select", def: "light", options: [["light", "Light"], ["dark", "Dark"], ["auto", "Follow the computer"]] }),
          field("ui.opacity", "Window see-through", { type: "select", def: "1", options: [["1", "Solid (100%)"], ["0.95", "Very slightly (95%)"], ["0.9", "Slightly (90%)"], ["0.85", "A bit more (85%)"], ["0.8", "Medium (80%)"], ["0.7", "Strong (70%)"]], help: "Lets the admin see the CRM page behind Nicky's window. Messages stay solid so they are easy to read." }),
          field("ui.position", "Button position", { type: "select", def: "right", options: [["right", "Bottom right"], ["left", "Bottom left"]], help: "Set accent/position in NickyConfig too, for the round button." }),
          field("ui.offerHelpSeconds", "Offer help after (seconds on one page)", { type: "number", min: 0, max: 3600, def: 60, help: "When an admin stays on one page this long with Nicky closed, a small bubble offers help. It also shows when a form will not save. 0 = off." }),
          field("ui.welcome", "Welcome text", { type: "textarea", wide: true, rows: 2 }),
          ...[0, 1, 2, 3].map((i) => field("ui.suggestions." + i, "Suggested question " + (i + 1))),
        )),
    ] },
    contacts: { title: "Contacts", settings: true, render: () => [
      card("Details Nicky can share", "Fill the {{placeholders}} in the prompt. Leave empty if unknown: Nicky then avoids making them up.",
        h("div", { class: "grid" },
          field("placeholders.school_name", "Company / product name"),
          field("placeholders.support_contact", "Support contact", { placeholder: "support@... or phone" }),
          field("placeholders.support_hours", "Support hours", { placeholder: "Mon to Fri, 9am to 5pm ET" }),
          field("placeholders.sales_contact", "Sales contact"),
          field("placeholders.help_center_url", "Help centre address", { placeholder: "https://..." }),
        )),
    ] },
    prompt: { title: "Prompt", render: renderPrompt },
    kb: { title: "Knowledge base", render: renderKb },
    schools: { title: "Per-school settings", settings: true, render: renderSchools },
    security: { title: "Security", settings: true, render: () => [
      card("Allowed websites", "Only these sites can show the chat window. One per line, for example https://app.drivingschoolsoftware.com. Empty = any site (development only).",
        (() => {
          const ta = h("textarea", { rows: 4, "aria-label": "Allowed websites", value: (draft.allowedOrigins || []).join("\n"), oninput: (e) => { draft.allowedOrigins = e.target.value.split(/\s+/).map((s) => s.trim().replace(/\/$/, "")).filter(Boolean); markDirty(); } });
          return ta;
        })()),
      card("Limits", null, h("div", { class: "grid" },
        field("maxSessionsPerUser", "Open chats per admin", { type: "number", min: 1, max: 20, def: 2 }),
        field("maxSessionsTotal", "Open chats in total", { type: "number", min: 1, max: 10000, def: 100 }),
      )),
    ] },
    conversations: { title: "Conversations", render: renderConversations },
    profiles: { title: "Admin profiles", render: renderProfiles },
    test: { title: "Try Nicky", render: renderTest },
  };

  // Voice picker with a "Listen" button that plays a short sample.
  const GROK_FALLBACK = ["eve", "ara", "rex", "sal", "leo"];
  const OPENAI_VOICES = ["marin", "cedar", "alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse"];
  const cap = (v) => v.charAt(0).toUpperCase() + v.slice(1);
  let playing = null;
  function listenBtn(provider, key) {
    const b = h("button", { type: "button", class: "btn small listen", title: "Play a short sample of this voice" }, "▶ Listen");
    b.onclick = async () => {
      const voice = String(get(draft, key) || (provider === "openai" ? "marin" : "eve"));
      if (playing) { try { playing.pause(); } catch (_) {} playing = null; }
      b.disabled = true; b.textContent = "Loading…";
      try {
        const r = await fetch("/admin/api/voice-preview", { method: "POST", credentials: "same-origin",
          headers: { "X-Nicky-Admin": "1", "Content-Type": "application/json" }, body: JSON.stringify({ provider, voice }) });
        if (!r.ok) { let j = {}; try { j = await r.json(); } catch (_) {} throw new Error((j.problems && j.problems[0]) || "Could not play this voice."); }
        const url = URL.createObjectURL(await r.blob());
        playing = new Audio(url);
        b.textContent = "■ Playing";
        playing.onended = () => { b.textContent = "▶ Listen"; URL.revokeObjectURL(url); };
        await playing.play();
      } catch (e) { b.textContent = "▶ Listen"; toast(e.message, true); }
      finally { b.disabled = false; }
    };
    return b;
  }
  function voiceSelect(key, label, ids, provider, help) {
    const cur = String(get(draft, key) || "");
    const opts = ids.map((v) => [v, cap(v)]);
    if (cur && !ids.includes(cur)) opts.unshift([cur, cap(cur) + (provider === "grok" && voices.length ? " (not on this xAI account)" : "")]);
    const f = field(key, label, { type: "select", options: opts, def: ids[0], help });
    f.querySelector("select").after(listenBtn(provider, key));
    f.classList.add("voice-pick");
    return f;
  }
  function voiceField() {
    return voiceSelect("voice", "Grok voice", voices.length ? voices : GROK_FALLBACK, "grok",
      "Press Listen to hear it. If a voice is not available, Nicky uses " + (draft.fallbackVoice || "eve") + ".");
  }


  // ---------- small SVG helpers (CSP-safe: no inline style attributes) ----------
  const SVGNS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, ...kids) {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
    for (const k of kids.flat()) if (k != null) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
    return e;
  }
  const ICONS = {
    overview: "M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z", assistant: "M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v1a7 7 0 0 1-14 0v-1M12 18v4",
    memory: "M12 8v4l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5", look: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-.9-.7-1.2-.7-2 0-.8.7-1.5 1.5-1.5H17a4 4 0 0 0 4-4c0-5-4-9-9-9zM7.5 11h.01M10 7h.01M15 7.5h.01",
    contacts: "M4 4h16v16H4zM4 9h16M9 14h6", prompt: "M4 6h16M4 12h10M4 18h7", kb: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM20 17v4H6.5",
    schools: "M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6", security: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", test: "M5 3l14 9-14 9z",
    profiles: "M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-7 9a7 7 0 0 1 14 0",
    conversations: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12zM8 11h8M8 14h5",
    chats: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z", clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", money: "M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6", gauge: "M12 14l4-4M3.5 18a9 9 0 1 1 17 0",
  };
  const icon = (k) => sv("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, sv("path", { d: ICONS[k] || ICONS.overview }));

  function spark(values, color) {
    const w = 200, hgt = 38, max = Math.max(1, ...values), step = values.length > 1 ? w / (values.length - 1) : w;
    const pts = values.map((v, i) => [i * step, hgt - 3 - (v / max) * (hgt - 8)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const id = "g" + Math.random().toString(36).slice(2, 8);
    return sv("svg", { class: "spark", viewBox: "0 0 " + w + " " + hgt, preserveAspectRatio: "none", "aria-hidden": "true" },
      sv("defs", null, sv("linearGradient", { id, x1: "0", x2: "0", y1: "0", y2: "1" }, sv("stop", { offset: "0", "stop-color": color, "stop-opacity": ".35" }), sv("stop", { offset: "1", "stop-color": color, "stop-opacity": "0" }))),
      sv("path", { d: line + " L" + w + " " + hgt + " L0 " + hgt + " Z", fill: "url(#" + id + ")" }),
      sv("path", { d: line, fill: "none", stroke: color, "stroke-width": "2", "stroke-linejoin": "round", "stroke-linecap": "round" }));
  }

  function areaChart(days) {
    const w = 640, hgt = 220, padL = 34, padB = 22, padT = 10;
    const g = days.map((d) => d.grok / 60), o = days.map((d) => d.openai / 60);
    const tot = days.map((_, i) => g[i] + o[i]);
    const max = Math.max(1, ...tot) * 1.15;
    const x = (i) => padL + (i * (w - padL - 8)) / Math.max(1, days.length - 1);
    const y = (v) => padT + (hgt - padT - padB) * (1 - v / max);
    const path = (vals, base) => vals.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v + (base ? base[i] : 0)).toFixed(1)).join(" ");
    const area = (vals, base) => path(vals, base) + " " + vals.map((_, j) => { const i = vals.length - 1 - j; return "L" + x(i).toFixed(1) + " " + y(base ? base[i] : 0).toFixed(1); }).join(" ") + " Z";
    const grid = [0, .5, 1].map((f) => { const v = (max / 1.15) * f; return [sv("line", { x1: padL, x2: w - 8, y1: y(v), y2: y(v), stroke: "#eef0f7" }), sv("text", { x: padL - 6, y: y(v) + 4, "text-anchor": "end" }, Math.round(v))]; });
    const labels = [0, Math.floor(days.length / 2), days.length - 1].map((i) => sv("text", { x: x(i), y: hgt - 6, "text-anchor": i === 0 ? "start" : i === days.length - 1 ? "end" : "middle" }, days[i].day.slice(5)));
    const dots = days.map((d, i) => sv("circle", { cx: x(i), cy: y(tot[i]), r: 6, fill: "transparent" }, sv("title", null, d.day + ": " + tot[i].toFixed(1) + " min (Grok " + g[i].toFixed(1) + ", OpenAI " + o[i].toFixed(1) + ")")));
    return sv("svg", { class: "chart", viewBox: "0 0 " + w + " " + hgt, role: "img", "aria-label": "Minutes per day, last 30 days" },
      sv("defs", null,
        sv("linearGradient", { id: "ag", x1: "0", x2: "0", y1: "0", y2: "1" }, sv("stop", { offset: "0", "stop-color": "#6d5efc", "stop-opacity": ".45" }), sv("stop", { offset: "1", "stop-color": "#6d5efc", "stop-opacity": ".02" })),
        sv("linearGradient", { id: "bg2", x1: "0", x2: "0", y1: "0", y2: "1" }, sv("stop", { offset: "0", "stop-color": "#22d3ee", "stop-opacity": ".55" }), sv("stop", { offset: "1", "stop-color": "#22d3ee", "stop-opacity": ".05" }))),
      grid, labels,
      sv("path", { d: area(g), fill: "url(#ag)" }), sv("path", { d: path(g), fill: "none", stroke: "#6d5efc", "stroke-width": "2.5" }),
      sv("path", { d: area(o, g), fill: "url(#bg2)" }), sv("path", { d: path(o, g), fill: "none", stroke: "#22d3ee", "stroke-width": "2", "stroke-dasharray": o.some((v) => v > 0) ? null : "4 4" }),
      dots);
  }

  function donut(parts) {
    const total = parts.reduce((a, p) => a + p.v, 0), r = 52, c = 2 * Math.PI * r;
    let off = 0;
    const rings = total ? parts.filter((p) => p.v > 0).map((p) => { const len = (p.v / total) * c; const el = sv("circle", { cx: 75, cy: 75, r, fill: "none", stroke: p.color, "stroke-width": 18, "stroke-dasharray": len + " " + (c - len), "stroke-dashoffset": -off, transform: "rotate(-90 75 75)", "stroke-linecap": "butt" }); off += len; return el; }) : [];
    return sv("svg", { class: "donut", viewBox: "0 0 150 150", role: "img", "aria-label": "Minutes by provider" },
      sv("circle", { cx: 75, cy: 75, r, fill: "none", stroke: "#eef0f7", "stroke-width": 18 }), rings,
      sv("text", { x: 75, y: 72, "text-anchor": "middle", "font-size": "22" }, total ? Math.round(total / 60) : 0),
      sv("text", { x: 75, y: 92, "text-anchor": "middle", "font-size": "11", fill: "#94a3b8" }, "minutes"));
  }

  let liveTimer = null;
  async function renderOverview() {
    const [st, us] = await Promise.all([api("/status"), api("/usage?days=30").catch(() => ({ enabled: false }))]);
    const name = (draft && draft.agentName) || "Nicky";
    const live = st.liveByProvider || { grok: 0, openai: 0 };
    const liveNum = h("b", null, live.grok + live.openai);
    clearInterval(liveTimer);
    liveTimer = setInterval(async () => {
      if (!liveNum.isConnected) return clearInterval(liveTimer);
      try { const s2 = await api("/status"); const l = s2.liveByProvider || { grok: 0, openai: 0 }; liveNum.textContent = l.grok + l.openai; } catch (_) {}
    }, 10000);
    const provLabel = { grok: "Grok first", openai: "OpenAI first", both: "Grok + OpenAI shared" }[st.voiceProvider] || "Grok first";
    const pill = (on, text) => h("span", { class: "pill " + (on ? "on" : "off") }, h("i"), text);
    const hero = h("section", { class: "hero fade-in" },
      h("div", { class: "orb", "aria-hidden": "true" }, h("span")),
      h("div", null,
        h("h2", null, name + " is " + (st.xaiKeySet || st.openaiKeySet ? "online" : "not connected")),
        h("p", null, "Voice and chat help inside your CRM · " + provLabel + " · " + st.kbGuides + " help guides loaded"),
        h("div", { class: "pills" }, pill(st.xaiKeySet, "Grok voice"), pill(st.openaiKeySet, "OpenAI voice"), pill(st.history === "on", "Memory"), pill(st.publicKey, "CRM login"))),
      h("div", { class: "live" }, liveNum, h("span", null, "live chats right now"), h("br"),
        h("button", { class: "btn primary", type: "button", onclick: () => go("test") }, "Try " + name)));
    const out = [hero];

    if (us.enabled) {
      const days = [];
      for (let i = 29; i >= 0; i--) days.push({ day: new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), grok: 0, openai: 0, chats: 0, cost: 0 });
      const at = Object.fromEntries(days.map((d) => [d.day, d]));
      us.rows.forEach((r) => { const d = at[r.day]; if (!d) return; d[r.provider === "openai" ? "openai" : "grok"] += r.seconds; d.chats += r.chats; d.cost += r.cost || 0; });
      const last14 = days.slice(-14);
      const cpm = us.totals.costPerMinute || 0;
      const kpi = (ic, label, val, note, noteCls, sparkVals, color, extra) => h("div", { class: "kpi fade-in" },
        h("div", { class: "top" }, h("span", { class: "ic" }, icon(ic)), label), h("div", { class: "val" }, val),
        h("div", { class: "note " + (noteCls || "") }, note), extra || null, sparkVals ? spark(sparkVals, color) : null);
      const today = days[days.length - 1];
      out.push(h("div", { class: "kpis" },
        kpi("chats", "Chats · 30 days", us.totals.chats, today.chats + " today", "", last14.map((d) => d.chats), "#6d5efc"),
        kpi("clock", "Minutes talked", us.totals.minutes, (Math.round((today.grok + today.openai) / 6) / 10) + " min today", "", last14.map((d) => d.grok + d.openai), "#8b5cf6"),
        kpi("money", "Estimated cost", "$" + us.totals.estimatedCost.toFixed(2), "Exact figures: your xAI / OpenAI bills", "", last14.map((d) => d.cost), "#22d3ee"),
        kpi("gauge", "Average cost per minute", "$" + cpm.toFixed(3), cpm <= 0.1 ? "Under the $0.10 target" : "Over the $0.10 target", cpm <= 0.1 ? "good" : "bad", null, null,
          h("div", { class: "meter" + (cpm > 0.1 ? " warn" : "") }, h("div", { style: "width:" + Math.min(100, Math.round((cpm / 0.1) * 100)) + "%" })))));

      const bp = us.byProvider || {};
      const g = bp.grok || { minutes: 0, estimatedCost: 0, ratePerMin: 0 }, o = bp.openai || { minutes: 0, estimatedCost: 0, ratePerMin: 0 };
      out.push(h("div", { class: "two" },
        card("Talk time, last 30 days", "Minutes per day. Purple is Grok, blue is OpenAI. Hover a day for details.", areaChart(days)),
        card("Voice providers", "Where the minutes went.",
          donut([{ v: g.minutes * 60, color: "#6d5efc" }, { v: o.minutes * 60, color: "#22d3ee" }]),
          h("div", { class: "legend" },
            h("div", null, h("i", { style: "background:#6d5efc" }), "Grok", h("b", null, g.minutes + " min · $" + g.estimatedCost.toFixed(2))),
            h("div", null, h("i", { style: "background:#22d3ee" }), "OpenAI", h("b", null, o.minutes + " min · $" + o.estimatedCost.toFixed(2))),
            h("div", { class: "muted" }, h("i", { style: "background:transparent" }), "Live now", h("b", null, "Grok " + live.grok + " · OpenAI " + live.openai))))));

      const bySchool = {};
      us.rows.forEach((r) => { const s = bySchool[r.schoolId] || (bySchool[r.schoolId] = { chats: 0, seconds: 0, cost: 0 }); s.chats += r.chats; s.seconds += r.seconds; s.cost += r.cost || 0; });
      const list = Object.entries(bySchool).sort((a, b) => b[1].seconds - a[1].seconds);
      const top = Math.max(1, ...list.map(([, s]) => s.seconds));
      out.push(card("Schools", "Who uses " + name + " the most.", list.length ? h("table", null,
        h("thead", null, h("tr", null, h("th", null, "School id"), h("th", null, ""), h("th", { class: "num" }, "Chats"), h("th", { class: "num" }, "Minutes"), h("th", { class: "num" }, "Est. cost"))),
        h("tbody", null, list.map(([id, s]) => h("tr", null, h("td", null, id), h("td", { style: "width:35%" }, h("div", { class: "bar-in", style: "width:" + Math.max(3, Math.round((s.seconds / top) * 100)) + "%" })),
          h("td", { class: "num" }, s.chats), h("td", { class: "num" }, (s.seconds / 60).toFixed(1)), h("td", { class: "num" }, "$" + s.cost.toFixed(2)))))) : h("p", { class: "muted" }, "No chats yet. Try " + name + " to see the first numbers here.")));
    } else out.push(card("Usage", "Usage is recorded in the chat history database, which is not connected."));

    const chk = (state, title, sub) => h("div", { class: "check " + state }, h("span", { class: "s" }, state === "ok" ? "✓" : "!"), h("div", null, title, h("small", null, sub)));
    out.push(card("Health check", "Everything " + name + " needs to run well.", h("div", { class: "checks" },
      chk(st.xaiKeySet ? "ok" : (st.openaiKeySet ? "warn" : "bad"), "Grok (xAI) key", st.xaiKeySet ? "Connected" : "Not set"),
      chk(st.openaiKeySet ? "ok" : "warn", "OpenAI key", st.openaiKeySet ? "Connected (backup ready)" : "Not set: no backup provider"),
      chk(st.history === "on" ? "ok" : "bad", "Memory database", st.history === "on" ? "Chats are remembered" : st.history),
      chk(st.publicKey ? "ok" : "bad", "CRM login key", st.publicKey ? "Installed" : "Missing"),
      chk(st.allowedOrigins.length ? "ok" : "warn", "Allowed websites", st.allowedOrigins.length ? st.allowedOrigins.join(", ") : "Any site could show the chat: add your CRM under Security"),
      chk(st.kbGuides ? "ok" : "warn", "Help guides", st.kbGuides + " loaded"))));
    return out;
  }

  async function renderPrompt() {
    const p = await api("/prompt");
    const ta = h("textarea", { class: "code", value: p.prompt, "aria-label": "Prompt", spellcheck: "false" });
    const count = h("span", { class: "muted" }, p.prompt.length.toLocaleString() + " characters");
    const err = h("div");
    ta.addEventListener("input", () => { count.textContent = ta.value.length.toLocaleString() + " characters"; });
    const insert = (name) => { const s = ta.selectionStart, e = ta.selectionEnd, t = "{{" + name + "}}"; ta.setRangeText(t, s, e, "end"); ta.focus(); ta.dispatchEvent(new Event("input")); };
    return [card("Nicky's prompt", "Her personality, rules and how she helps. Saved changes apply to the next chat. Every save keeps a backup.",
      h("p", { class: "sub" }, "Placeholders (click to insert):"),
      h("div", { class: "chips", style: "margin-bottom:12px" }, p.placeholders.map((n) => h("button", { type: "button", class: "chip", onclick: () => insert(n) }, "{{" + n + "}}"))),
      ta, err,
      h("div", { class: "row", style: "margin-top:12px;justify-content:space-between" }, count,
        h("div", { class: "row" },
          h("button", { class: "btn", type: "button", onclick: () => { ta.value = p.prompt; ta.dispatchEvent(new Event("input")); } }, "Undo changes"),
          h("button", { class: "btn primary", type: "button", onclick: async () => {
            err.replaceChildren();
            try { await api("/prompt", "PUT", { prompt: ta.value }); p.prompt = ta.value; toast("Prompt saved"); } catch (e) { if (e.message !== "login") err.append(problemsBox(e)); }
          } }, "Save prompt"))))];
  }

  // Upload one file into a guide folder ("" = shared). Returns { name, url, kind }.
  async function uploadFile(folder, file) {
    if (file.size > 50 * 1024 * 1024) throw new Error(file.name + " is bigger than 50 MB. Put long videos on YouTube or Vimeo and add the link.");
    const r = await fetch("/admin/api/kb-upload?folder=" + encodeURIComponent(folder) + "&name=" + encodeURIComponent(file.name), {
      method: "POST", credentials: "same-origin", headers: { "X-Nicky-Admin": "1", "Content-Type": "application/octet-stream" }, body: file });
    let j = {}; try { j = await r.json(); } catch (_) {}
    if (r.status === 401) { showLogin(); throw new Error("login"); }
    if (!r.ok) throw new Error((j.problems && j.problems[0]) || "Upload failed");
    return j;
  }
  const mdFor = (f, title) => (f.kind === "image" ? "![" : "[") + (title || f.name.replace(/\.[a-z0-9]+$/, "").replace(/[-_]+/g, " ")) + "](" + f.url + ")";
  const sizeTxt = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // ---------- Knowledge base: folders on the left, their contents on the right ----------
  let kbSel = null;                       // selected folder ("" = not in a folder)
  const DOC_RE = /\.(docx|txt|md)$/i, MEDIA_FILE_RE = /\.(png|jpe?g|webp|gif|mp4|webm|pdf)$/i;
  const ACCEPT_ALL = ".docx,.txt,.md,.pdf,image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm";
  const ACCEPT_MEDIA = "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm";
  async function uploadDoc(folder, file) {
    if (file.size > 20 * 1024 * 1024) throw new Error(file.name + " is bigger than 20 MB.");
    const r = await fetch("/admin/api/kb-upload-doc?folder=" + encodeURIComponent(folder) + "&name=" + encodeURIComponent(file.name), {
      method: "POST", credentials: "same-origin", headers: { "X-Nicky-Admin": "1", "Content-Type": "application/octet-stream" }, body: file });
    let j = {}; try { j = await r.json(); } catch (_) {}
    if (r.status === 401) { showLogin(); throw new Error("login"); }
    if (!r.ok) throw new Error((j.problems && j.problems[0]) || "Upload failed");
    return j;
  }
  // Any file: documents become guides, pictures/videos/PDFs are stored with the folder.
  const uploadAny = (folder, f) => DOC_RE.test(f.name) ? uploadDoc(folder, f) : MEDIA_FILE_RE.test(f.name) ? uploadFile(folder, f) : Promise.reject(new Error(f.name + ": this type of file is not supported."));

  // Lines in a Markdown guide that are attachments (pictures, uploaded files, video links).
  const ATT_RE = /^\s*(!?)\[([^\]]*)\]\(([^)\s]+)\)\s*$/;
  const isAttUrl = (u) => /^\/kb-media\//.test(u) || /^img\/[A-Za-z0-9._-]+$/.test(u) || /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com|player\.vimeo\.com)\//.test(u);
  function splitAttachments(text) {
    const keep = [], atts = [];
    String(text || "").split("\n").forEach((line) => {
      const m = ATT_RE.exec(line);
      if (m && isAttUrl(m[3])) atts.push({ title: m[2], url: m[3] }); else keep.push(line);
    });
    return { text: keep.join("\n").replace(/\n{3,}/g, "\n\n").trim(), atts };
  }
  const attKind = (u) => /\.(mp4|webm)$/i.test(u) ? "video" : /\.pdf$/i.test(u) ? "pdf" : /^https:/.test(u) ? "link" : "image";
  const attSrc = (u) => u.startsWith("img/") ? "/kb-media/" + u.slice(4) : u;
  const attLine = (a) => (attKind(a.url) === "image" ? "![" : "[") + (a.title || "File") + "](" + a.url + ")";
  function preview(url, title) {
    const k = attKind(url), src = attSrc(url);
    if (k === "image") return h("img", { src, alt: title || "", loading: "lazy" });
    if (k === "video") return h("video", { src, preload: "metadata", muted: true, controls: true });
    return h("div", { class: "ficon" }, k === "pdf" ? "PDF" : "▶");
  }

  // The "+ Add" menu: Upload files / Add text.
  function addMenu(onFiles, onText, accept = ACCEPT_ALL) {
    const pick = h("input", { type: "file", multiple: true, hidden: true, accept });
    pick.onchange = () => { const fs = [...pick.files]; pick.value = ""; if (fs.length) onFiles(fs); };
    const menu = h("div", { class: "addmenu", hidden: true },
      h("button", { type: "button", onclick: () => { menu.hidden = true; pick.click(); } }, h("span", null, "⬆ Upload files"), h("small", null, "Up to 50MB")),
      h("button", { type: "button", onclick: () => { menu.hidden = true; onText(); } }, h("span", null, "T  Add text")));
    const btn = h("button", { type: "button", class: "btn small" }, "＋ Add");
    btn.onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
    document.addEventListener("click", () => { menu.hidden = true; });
    return h("div", { class: "addwrap" }, btn, menu, pick);
  }

  // Pop-up: "Add Knowledge Base" (name + documents).
  function newKbModal() {
    const back = h("div", { class: "modal-back" });
    const nameIn = h("input", { type: "text", placeholder: "Enter", "aria-label": "Knowledge Base Name" });
    const items = [];                   // { file } or { title, text, files[] }
    const list = h("div", { class: "pending" });
    const err = h("div");
    const draw = () => list.replaceChildren(...items.map((it, i) => h("div", { class: "pitem" },
      h("span", { class: "pico" }, it.file ? (DOC_RE.test(it.file.name) ? "📄" : /\.(mp4|webm)$/i.test(it.file.name) ? "🎬" : /\.pdf$/i.test(it.file.name) ? "📕" : "🖼") : "📝"),
      h("span", { class: "pname" }, it.file ? it.file.name : it.title + (it.files.length ? " · " + it.files.length + " attachment" + (it.files.length > 1 ? "s" : "") : "")),
      h("button", { type: "button", class: "x", "aria-label": "Remove", onclick: () => { items.splice(i, 1); draw(); } }, "✕"))));
    const textForm = () => {
      const t = h("input", { type: "text", placeholder: "Title", "aria-label": "Text title" });
      const body = h("textarea", { rows: 6, placeholder: "Write the help text", "aria-label": "Text" });
      const files = [];
      const fl = h("div", { class: "pending" });
      const pickM = h("input", { type: "file", multiple: true, hidden: true, accept: ACCEPT_MEDIA });
      pickM.onchange = () => { files.push(...pickM.files); pickM.value = ""; fl.replaceChildren(...files.map((f) => h("div", { class: "pitem" }, h("span", { class: "pico" }, /\.(mp4|webm)$/i.test(f.name) ? "🎬" : "🖼"), h("span", { class: "pname" }, f.name)))); };
      const box = h("div", { class: "textform" }, t, body, h("div", { class: "row" },
        h("button", { type: "button", class: "btn small", onclick: () => pickM.click() }, "🖼 Add picture or video"), pickM,
        h("span", { style: "flex:1" }),
        h("button", { type: "button", class: "btn small", onclick: () => box.remove() }, "Cancel"),
        h("button", { type: "button", class: "btn small primary", onclick: () => {
          if (!t.value.trim() || !body.value.trim()) return toast("Add a title and some text", true);
          items.push({ title: t.value.trim(), text: body.value.trim(), files }); box.remove(); draw();
        } }, "Add")), fl);
      list.after(box); t.focus();
    };
    const menu = addMenu((fs) => { fs.forEach((f) => items.push({ file: f })); draw(); }, textForm);
    const close = () => back.remove();
    const saveBtn = h("button", { type: "button", class: "btn primary" }, "Save");
    saveBtn.onclick = async () => {
      err.replaceChildren();
      const name = nameIn.value.trim().replace(/\s+/g, " ");
      if (!name) return err.append(h("p", { class: "err" }, "Give the knowledge base a name."));
      saveBtn.disabled = true; saveBtn.textContent = "Saving…";
      try {
        await api("/kb-folder", "POST", { name });
        for (const it of items) {
          if (it.file) { await uploadAny(name, it.file); continue; }
          const ups = []; for (const f of it.files) ups.push(await uploadFile(name, f));
          const slug = it.title.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "guide";
          await api("/kb/" + encodeURIComponent(name + "/" + slug + ".md"), "PUT", { text: "# " + it.title + "\n\n" + it.text + (ups.length ? "\n\n" + ups.map((u) => attLine({ title: u.name.replace(/\.[a-z0-9]+$/, "").replace(/[-_]+/g, " "), url: u.url })).join("\n") : "") + "\n" });
        }
        toast("Knowledge base saved"); close(); kbSel = name; go("kb");
      } catch (e) {
        saveBtn.disabled = false; saveBtn.textContent = "Save";
        if (e.message !== "login") err.append(problemsBox(e));
      }
    };
    back.append(h("div", { class: "modal", role: "dialog", "aria-label": "Add Knowledge Base" },
      h("div", { class: "mhead" }, h("h2", null, "Add Knowledge Base"), h("button", { type: "button", class: "x", "aria-label": "Close", onclick: close }, "✕")),
      h("label", { class: "field wide" }, h("span", null, "Knowledge Base Name"), nameIn),
      h("div", { class: "field wide" }, h("span", null, "Documents"), menu), list, err,
      h("p", { class: "sub" }, "Word, text and Markdown files become guides Nicky reads. Pictures, videos and PDFs are shown in the chat."),
      h("div", { class: "row mfoot" }, h("button", { type: "button", class: "btn", onclick: close }, "Cancel"), saveBtn)));
    back.addEventListener("click", (e) => { if (e.target === back) close(); });
    document.body.append(back);
    nameIn.focus();
  }

  async function renderKb() {
    const list = await api("/kb");
    const folders = (list.folders || []).map((f) => f.name);
    const guides = list.guides || [];
    const inFolder = (g) => (g.file.includes("/") ? g.file.split("/")[0] : "");
    const hasShared = guides.some((g) => !inFolder(g)) || list.sharedFiles > 0;
    if (kbSel == null || (kbSel !== "" && !folders.includes(kbSel)) || (kbSel === "" && !hasShared)) kbSel = folders[0] != null ? folders[0] : "";
    const main = h("div", { class: "kbmain" });
    const side = h("div", { class: "kbside" },
      h("div", { class: "kbsidehead" }, h("span", null, "📚 Knowledge Base"), h("button", { type: "button", class: "btn small primary plus", "aria-label": "Add knowledge base", title: "Add knowledge base", onclick: newKbModal }, "＋")),
      ...folders.map((f) => h("button", { type: "button", class: "kbitem" + (f === kbSel ? " on" : ""), onclick: () => { kbSel = f; go("kb"); } },
        h("span", null, "📁 " + f), h("small", null, String(guides.filter((g) => inFolder(g) === f).length + ((list.folders.find((x) => x.name === f) || {}).files || 0))))),
      hasShared ? h("button", { type: "button", class: "kbitem" + (kbSel === "" ? " on" : ""), onclick: () => { kbSel = ""; go("kb"); } }, h("span", null, "🗂 Not in a folder"), h("small", null, String(guides.filter((g) => !inFolder(g)).length))) : null,
      !folders.length && !hasShared ? h("p", { class: "muted" }, "No knowledge base yet.") : null);

    const folder = kbSel;
    const theirGuides = guides.filter((g) => inFolder(g) === folder);
    const filesBox = h("div", { class: "kbrows" });
    const uploadNow = async (fs) => {
      for (const f of fs) { toast("Uploading " + f.name + "…"); try { await uploadAny(folder, f); toast("Added " + f.name); } catch (e) { if (e.message !== "login") toast(e.message, true); } }
      go("kb");
    };
    const delFolder = folder ? h("button", { type: "button", class: "btn small danger" }, "Delete") : null;
    if (delFolder) delFolder.onclick = async () => {
      if (!confirm("Delete the knowledge base \"" + folder + "\" with all its guides and files? A backup is kept on the server.")) return;
      try { await api("/kb-folder?name=" + encodeURIComponent(folder), "DELETE"); toast("Deleted"); kbSel = null; go("kb"); } catch (e) { toast("Could not delete", true); }
    };
    main.append(
      h("div", { class: "kbmainhead" }, h("h2", null, folder || "Not in a folder"),
        h("div", { class: "row" }, addMenu(uploadNow, () => editGuide(null, folder, true)), delFolder)),
      h("p", { class: "sub" }, "Guides are what Nicky reads. Pictures, videos and PDFs show in the chat when she uses a guide that includes them."),
      h("div", { class: "kbrows" }, ...(theirGuides.length ? theirGuides.map((g) => h("div", { class: "kbrow", onclick: () => editGuide(g.file) },
        h("span", { class: "rico" }, "📄"),
        h("div", { class: "t" }, h("b", null, g.title), h("span", null, g.file.split("/").pop() + (g.media ? " · " + g.media + " picture" + (g.media > 1 ? "s/videos" : "/video") : "") + " · updated " + new Date(g.updated).toLocaleDateString())),
        h("button", { class: "btn small", type: "button" }, "Edit"))) : [h("p", { class: "muted" }, "No guides yet. Use ＋ Add to upload documents or add text.")])),
      h("h3", { class: "kbsub" }, "Pictures, videos and PDFs"), filesBox);
    api("/kb-files?folder=" + encodeURIComponent(folder)).then((r) => {
      filesBox.replaceChildren(...(r.files.length ? r.files.map((f) => {
        const del = h("button", { type: "button", class: "btn small danger" }, "Delete");
        del.onclick = async (e) => { e.stopPropagation(); if (!confirm("Delete " + f.name + "? Guides that show it will stop showing it.")) return; await api("/kb-files?folder=" + encodeURIComponent(folder) + "&name=" + encodeURIComponent(f.name), "DELETE").catch(() => {}); toast("Deleted"); go("kb"); };
        const copy = h("button", { type: "button", class: "btn small", title: "Copy the line to paste into a guide" }, "Copy link");
        copy.onclick = async (e) => { e.stopPropagation(); try { await navigator.clipboard.writeText(mdFor(f)); toast("Copied"); } catch (_) { prompt("Copy this:", mdFor(f)); } };
        return h("div", { class: "kbrow file" }, h("a", { class: "thumb", href: f.url, target: "_blank", rel: "noopener" }, preview(f.url, f.name)),
          h("div", { class: "t" }, h("b", null, f.name), h("span", null, (f.kind === "image" ? "Picture" : f.kind === "video" ? "Video" : "PDF") + " · " + sizeTxt(f.size))), copy, del);
      }) : [h("p", { class: "muted" }, "No files yet.")]));
    }).catch(() => {});
    return [h("div", { class: "kbwrap" }, side, main)];
  }

  async function editGuide(file, folder = "", asText = false) {
    if (file && file.includes("/")) folder = file.split("/")[0];
    let g = { title: "", pages: [], content: "", faqs: [], media: [] }, format = asText ? "md" : "json";
    if (file) {
      const r = await api("/kb/" + encodeURIComponent(file));
      format = r.format;
      if (r.guide) g = Object.assign(g, r.guide);
      if (r.text != null) g.text = r.text;
    }
    const err = h("div");
    const name = h("input", { type: "text", value: file || "", placeholder: "add-student", disabled: !!file, "aria-label": "File name" });
    const title = h("input", { type: "text", value: g.title, "aria-label": "Title" });
    const pages = h("input", { type: "text", value: (g.pages || []).join(", "), placeholder: "students, dashboard", "aria-label": "Page ids" });
    // Markdown guides: pictures/videos are shown as previews, not as text.
    const split = format === "md" ? splitAttachments(g.text || "") : { text: g.content || "", atts: [] };
    const atts = split.atts;
    const attBox = h("div", { class: "attgrid" });
    const drawAtts = () => attBox.replaceChildren(...(atts.length ? atts.map((a, i) => h("div", { class: "att" },
      h("div", { class: "athumb" }, preview(a.url, a.title)),
      h("input", { type: "text", value: a.title, "aria-label": "Attachment title", oninput: (e) => { a.title = e.target.value; } }),
      h("button", { type: "button", class: "x", "aria-label": "Remove", onclick: () => { atts.splice(i, 1); drawAtts(); } }, "✕"))) : [h("p", { class: "muted" }, "No pictures or videos yet.")]));
    drawAtts();
    const text = h("textarea", { rows: 14, value: split.text, "aria-label": "Guide text" });
    const faqBox = h("div"), mediaBox = h("div");
    const addFaq = (f = {}) => { const r = h("div", { class: "rep faq" }, h("input", { type: "text", placeholder: "Question", value: f.q || "", "aria-label": "Question" }), h("input", { type: "text", placeholder: "Answer", value: f.a || "", "aria-label": "Answer" }), h("button", { class: "btn small danger", type: "button", onclick: () => r.remove() }, "Remove")); faqBox.append(r); };
    const addMedia = (m = {}) => { const r = h("div", { class: "rep" }, h("select", { "aria-label": "Type" }, [["video", "Video"], ["image", "Image"], ["article", "Article"]].map(([v, l]) => h("option", { value: v, selected: (m.type || "video") === v }, l))), h("input", { type: "text", placeholder: "Title", value: m.title || "", "aria-label": "Media title" }), h("input", { type: "text", placeholder: "https://vimeo.com/...", value: m.url || "", "aria-label": "Link" }), h("button", { class: "btn small danger", type: "button", onclick: () => r.remove() }, "Remove")); mediaBox.append(r); };
    (g.faqs || []).forEach(addFaq); (g.media || []).forEach(addMedia);

    async function save() {
      err.replaceChildren();
      let fname = file || (asText ? title.value : name.value).trim().toLowerCase().replace(/[^a-z0-9_.-]+/g, "-").replace(/^-+|-+$/g, "");
      if (!file && !fname) { err.append(h("p", { class: "err" }, asText ? "Give it a title." : "Give it a file name.")); return; }
      if (!file && !/\.(json|md)$/.test(fname)) fname += asText ? ".md" : ".json";
      if (!file && folder) fname = folder + "/" + fname;
      const mdText = () => {
        let t = text.value.trim();
        if (asText && !file) t = "# " + title.value.trim() + "\n\n" + t;
        return t + (atts.length ? "\n\n" + atts.map(attLine).join("\n") : "") + "\n";
      };
      const body = fname.endsWith(".md") ? { text: mdText() } : { guide: {
        id: g.id, title: title.value, pages: pages.value.split(",").map((s) => s.trim()).filter(Boolean), content: text.value,
        faqs: [...faqBox.children].map((r) => ({ q: r.children[0].value, a: r.children[1].value })),
        media: [...mediaBox.children].map((r) => ({ type: r.children[0].value, title: r.children[1].value, url: r.children[2].value })),
      } };
      try { await api("/kb/" + encodeURIComponent(fname), "PUT", body); toast("Guide saved"); go("kb"); }
      catch (e) { if (e.message !== "login") err.append(problemsBox(e)); }
    }
    async function del() {
      if (!confirm("Delete this guide? A backup is kept on the server.")) return;
      try { await api("/kb/" + encodeURIComponent(file), "DELETE"); toast("Guide deleted"); go("kb"); } catch (e) { toast("Could not delete", true); }
    }
    $("title").textContent = file ? "Edit guide" : asText ? "Add text" : "New guide";
    const isMd = format === "md";
    // Attach a picture/video/PDF: uploads into this guide's folder and adds the link to the text.
    const attachPick = h("input", { type: "file", multiple: true, hidden: true, accept: isMd ? ACCEPT_MEDIA : ACCEPT_MEDIA + ",application/pdf" });
    const attachBtn = h("button", { type: "button", class: "btn small" }, "🖼 Add picture or video");
    attachBtn.onclick = () => attachPick.click();
    attachPick.onchange = async () => {
      for (const f of attachPick.files) {
        attachBtn.disabled = true; attachBtn.textContent = "Uploading " + f.name + "…";
        try {
          const up = await uploadFile(folder, f);
          if (isMd) { atts.push({ title: up.name.replace(/\.[a-z0-9]+$/, "").replace(/[-_]+/g, " "), url: up.url }); drawAtts(); } else addMedia({ type: up.kind === "video" ? "video" : up.kind === "pdf" ? "article" : "image", title: up.name, url: up.url });
          toast("Added " + up.name + ". Click Save guide.");
        } catch (e) { if (e.message !== "login") toast(e.message, true); }
      }
      attachBtn.disabled = false; attachBtn.textContent = "🖼 Add picture or video"; attachPick.value = "";
    };
    const linkBtn = h("button", { type: "button", class: "btn small" }, "🔗 Add video link");
    linkBtn.onclick = () => {
      const u = (prompt("YouTube or Vimeo link") || "").trim(); if (!/^https:\/\//.test(u)) return;
      const t = (prompt("Title shown in the chat", "Video") || "Video").trim();
      if (isMd) { atts.push({ title: t, url: u }); drawAtts(); } else addMedia({ type: "video", title: t, url: u });
      toast("Link added. Click Save guide.");
    };
    content.replaceChildren(card(file ? file.split("/").pop() : asText ? "Add text" + (folder ? " to " + folder : "") : "New guide", isMd ? (file ? "The text Nicky reads. Pictures and videos are below; Nicky shows them in the chat when she uses this guide." : "Write the help text. Add pictures or videos below.") : null,
      h("div", { class: "grid" },
        !file && !asText ? h("label", { class: "field" }, h("span", null, "File name" + (folder ? " (in " + folder + ")" : "")), name, h("small", null, "Lowercase, for example add-student")) : null,
        !isMd || (asText && !file) ? h("label", { class: "field" + (asText ? " wide" : "") }, h("span", null, "Title"), title) : null,
        !isMd ? h("label", { class: "field" }, h("span", null, "CRM page ids"), pages, h("small", null, "Comma separated. Must match the ids in NickyConfig.pages.")) : null,
        h("label", { class: "field wide" }, h("span", null, isMd ? "Guide" : "Help text"), text)),
      isMd ? [h("h3", { class: "kbsub" }, "Pictures and videos"), attBox] : null,
      h("div", { class: "row", style: "margin-top:8px" }, attachBtn, attachPick, linkBtn, h("small", { class: "muted" }, folder ? "Files go into " + folder + "." : "")),
      !isMd ? [h("h2", { style: "margin-top:18px" }, "Questions and answers"), faqBox, h("button", { class: "btn small", type: "button", onclick: () => addFaq() }, "Add question"),
        h("h2", { style: "margin-top:18px" }, "Videos, images and links"), h("p", { class: "sub" }, "https links only. Vimeo and YouTube play inside the chat."), mediaBox, h("button", { class: "btn small", type: "button", onclick: () => addMedia() }, "Add media")] : null,
      err,
      h("div", { class: "row", style: "margin-top:18px;justify-content:space-between" },
        h("button", { class: "btn", type: "button", onclick: () => go("kb") }, "Back"),
        h("div", { class: "row" }, file ? h("button", { class: "btn danger", type: "button", onclick: del }, "Delete") : null, h("button", { class: "btn primary", type: "button", onclick: save }, "Save guide")))));
  }

  function renderSchools() {
    const err = h("div", { class: "err" });
    const ta = h("textarea", { class: "code", style: "min-height:260px", "aria-label": "Per-school settings", spellcheck: "false", value: JSON.stringify(draft.schools || {}, null, 2) });
    ta.addEventListener("input", () => {
      try { const v = JSON.parse(ta.value || "{}"); if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Must be { \"school id\": { ... } }"); draft.schools = v; err.textContent = ""; markDirty(); }
      catch (e) { err.textContent = "Not valid yet: " + e.message; }
    });
    return [card("Different settings for some schools", "Keyed by the schoolId in the login token. Only these keys can be changed per school: agentName, voice, language, greeting, silenceSeconds, maxMinutes, addressUserByFirstName, placeholders, saveHistory, historyTurns.",
      ta, err, h("p", { class: "sub", style: "margin-top:10px" }, "Example: { \"1234\": { \"voice\": \"eve\", \"language\": \"Spanish\" } }"))];
  }

  // All chats with their AI summary and mood; frustrated ones are flagged for the team.
  async function renderConversations() {
    const box = h("div");
    let onlyFlag = false;
    const fmt = (d) => d ? new Date(d).toLocaleString() : "";
    const dur = (s) => s ? (s >= 60 ? Math.round(s / 60) + " min" : s + " s") : "";
    async function load() {
      box.replaceChildren(h("p", { class: "muted" }, "Loading…"));
      const r = await api("/conversations?limit=150" + (onlyFlag ? "&attention=1" : "")).catch(() => ({ enabled: false, conversations: [] }));
      if (!r.enabled) return box.replaceChildren(h("p", { class: "muted" }, "Conversations need the chat history database."));
      const list = r.conversations;
      if (!list.length) return box.replaceChildren(h("p", { class: "muted" }, onlyFlag ? "Nothing needs attention right now." : "No conversations yet."));
      box.replaceChildren(...list.map((c) => {
        const flag = c.needsAttention && !c.reviewedAt;
        const log = h("div", { class: "log", hidden: true });
        const view = h("button", { type: "button", class: "btn small" }, "Show full chat");
        view.onclick = async () => {
          if (!log.hidden) { log.hidden = true; view.textContent = "Show full chat"; return; }
          const full = await api("/conversations/" + c.id).catch(() => null);
          log.replaceChildren(...(full ? full.messages : []).map((m) => h("div", { class: m.role === "user" ? "u" : "a" }, h("b", null, m.role === "user" ? "Admin: " : "Nicky: "), m.content)));
          log.hidden = false; view.textContent = "Hide chat";
        };
        const done = flag ? h("button", { type: "button", class: "btn small" }, "Mark as handled") : null;
        if (done) done.onclick = async () => { await api("/conversations/" + c.id + "/reviewed", "POST").catch(() => {}); toast("Marked as handled"); load(); };
        return h("div", { class: "conv" + (flag ? " flag" : "") },
          h("div", { class: "meta" },
            c.mood ? h("span", { class: "mood " + c.mood }, c.mood === "happy" ? "😊 Happy" : c.mood === "frustrated" ? "😟 Frustrated" : "😐 Neutral") : h("span", { class: "mood neutral" }, "No summary yet"),
            flag ? h("span", { class: "mood frustrated" }, "Needs attention") : c.reviewedAt ? h("span", { class: "tag" }, "Handled") : null,
            h("b", null, c.schoolId + " / " + c.userId), h("span", null, fmt(c.startedAt)), h("span", null, dur(c.seconds)), h("span", null, c.messages + " messages"),
            ...(c.topics || []).map((t) => h("span", { class: "tag" }, t))),
          c.summary ? h("p", null, c.summary) : null,
          c.moodReason && c.mood !== "happy" ? h("p", { class: "why" }, c.moodReason) : null,
          h("div", { class: "acts" }, view, done), log);
      }));
    }
    const filter = h("label", { class: "toggle field wide" }, h("input", { type: "checkbox", onchange: (e) => { onlyFlag = e.target.checked; load(); } }), "Only show chats that need attention");
    load();
    return [card("Every conversation", "Each chat is saved with a short AI summary and the admin's mood. Chats where the admin seemed frustrated, stuck or asked for a person are marked \"Needs attention\" so someone on the team can step in.", filter, box)];
  }

  async function renderProfiles() {
    const r = await api("/profiles").catch(() => ({ enabled: false, profiles: [] }));
    if (!r.enabled) return [card("Admin profiles", "Profiles need the chat history database.")];
    const rows = r.profiles;
    const lvl = (v) => v ? h("span", { class: "pill " + (v === "advanced" ? "on" : "") }, h("i"), v) : "—";
    return [card("What Nicky knows about each admin", "Built up by Nicky over time from her conversations: comfort with technology, trainings done, where to start next time and open follow-ups. Deleted when an admin deletes their history.",
      rows.length ? h("table", null,
        h("thead", null, h("tr", null, h("th", null, "School / user"), h("th", null, "Tech level"), h("th", null, "Trainings done"), h("th", null, "Next start"), h("th", null, "Follow-ups"), h("th", { class: "num" }, "Sessions"))),
        h("tbody", null, rows.map((x) => h("tr", null,
          h("td", null, x.schoolId + " / " + x.userId, x.profile.notes ? h("div", { class: "muted", style: "font-size:12px" }, x.profile.notes) : null),
          h("td", null, x.profile.tech_level || "—"),
          h("td", null, (x.profile.trainings_completed || []).join(", ") || "—"),
          h("td", null, x.profile.next_session_start || "—"),
          h("td", null, (x.profile.follow_ups || []).join("; ") || "—"),
          h("td", { class: "num" }, x.profile.sessions || 0))))) : h("p", { class: "muted" }, "No profiles yet. They appear after admins talk to Nicky."))];
  }

  function renderTest() {
    const btn = h("button", { class: "btn primary", type: "button", onclick: openTest }, "Open test chat");
    return [card("Try Nicky", "Talk to Nicky with the saved prompt, settings and guides, exactly as admins will. Test chats are not saved in history and do not count towards the usage overview (they do use xAI minutes). Save your changes first; each new chat picks them up.",
      h("div", { class: "row" }, btn),
      h("p", { class: "sub", style: "margin-top:12px" }, "The test chat opens in the bottom-right corner. On this page Nicky has no CRM screen to read, so screen questions and page opening will say so."))];
  }
  function openTest() {
    if (window.Nicky) return window.Nicky.open();
    window.NickyConfig = {
      getToken: () => api("/test-token", "POST").then((j) => j.token),
      pages: [],
      currentPageId: () => "settings-test",
    };
    const s = document.createElement("script");
    s.src = "/embed.js";
    s.onload = () => setTimeout(() => window.Nicky && window.Nicky.open(), 50);
    document.body.appendChild(s);
  }

  // ---------- navigation ----------
  // One line about each page, plus small tips, shown in the coloured header.
  const PAGE_INFO = {
    assistant: ["Who Nicky is: name, voice, opening line, chat limits and which AI runs her.", ["Changes apply to the next chat", "Try it under Try Nicky"]],
    memory: ["What Nicky remembers between chats, and for how long. Each admin's history stays private.", ["Kept separately per admin", "Kept forever unless you set a limit"]],
    look: ["How the chat window looks inside the CRM: title, colour, welcome text and suggestion buttons.", ["Matches your brand colour"]],
    contacts: ["Where Nicky sends people when she can't help: support, sales and the help center.", ["Leave empty to say \"our support team\""]],
    prompt: ["Nicky's full instructions: her personality, rules and how she teaches. Use the chips to insert live values.", ["Saved with a backup", "Applies to the next chat"]],
    kb: ["The help guides Nicky answers from. Add a page id so she knows which guide fits which screen.", ["Videos play inside the chat", "Markdown or JSON"]],
    conversations: ["Every chat with its summary and the admin's mood. Frustrated admins are flagged for your team.", ["Summaries are written by AI after each chat", "Mark a flagged chat as handled when done"]],
    profiles: ["What Nicky has learned about each admin over time, so every session picks up where the last one ended.", ["Updated by Nicky automatically"]],
    schools: ["Different settings for one school, like another voice or language. Everything else uses the main settings.", null],
    security: ["Which websites may show Nicky, and how many chats can run at once.", ["Add your CRM address before going live"]],
    test: ["Talk to Nicky exactly as admins will, with the saved settings. Test chats are not saved in history.", ["Uses real voice minutes"]],
  };

  async function go(name) {
    if (current !== name && SECTIONS[current] && SECTIONS[current].settings && dirty() && !SECTIONS[name].settings) {
      if (!confirm("You have unsaved settings. Leave without saving?")) return;
      draft = JSON.parse(JSON.stringify(saved)); markDirty();
    }
    current = name;
    document.querySelectorAll("#nav button").forEach((b) => b.setAttribute("aria-current", b.dataset.s === name ? "page" : "false"));
    $("title").textContent = SECTIONS[name].title;
    content.replaceChildren(h("p", { class: "muted" }, "Loading..."));
    try {
      const parts = [].concat(await SECTIONS[name].render());
      if (name !== "overview" && PAGE_INFO[name]) {
        const [desc, tips] = PAGE_INFO[name];
        parts.unshift(h("section", { class: "pagehead fade-in" },
          h("span", { class: "ptile" }, icon(name)),
          h("div", null, h("h2", null, SECTIONS[name].title), h("p", null, desc.replace(/Nicky/g, (draft && draft.agentName) || "Nicky")),
            tips ? h("div", { class: "tips" }, tips.map((t) => h("span", null, t))) : null)));
      }
      content.replaceChildren(...parts);
    }
    catch (e) { if (e.message !== "login") content.replaceChildren(problemsBox(e)); }
    try { history.replaceState(null, "", "#" + name); } catch (_) {}
  }

  async function saveSettings() {
    const btn = $("save"); btn.disabled = true;
    // drop empty suggestion slots
    if (draft.ui && Array.isArray(draft.ui.suggestions)) draft.ui.suggestions = draft.ui.suggestions.filter((s) => s && String(s).trim());
    try {
      const r = await api("/settings", "PUT", { settings: draft });
      saved = r.settings; draft = JSON.parse(JSON.stringify(saved)); markDirty();
      toast("Settings saved. They apply to the next chat.");
      if (SECTIONS[current].settings) go(current);
    } catch (e) {
      if (e.message !== "login") { toast("Not saved: please check the highlighted problems", true); content.prepend(problemsBox(e)); }
    } finally { btn.disabled = false; }
  }

  // ---------- start ----------
  function showLogin() { $("app").hidden = true; $("login").hidden = false; $("lUser").focus(); }
  async function startApp(user) {
    $("login").hidden = true; $("app").hidden = false;
    $("who").textContent = user;
    const s = await api("/settings");
    saved = s.settings; draft = JSON.parse(JSON.stringify(saved));
    api("/voices").then((v) => { voices = v.voices || []; if (current === "assistant") go("assistant"); }).catch(() => {});
    const nav = $("nav"); nav.replaceChildren();
    Object.entries(SECTIONS).forEach(([k, v]) => nav.append(h("button", { type: "button", "data-s": k, onclick: () => go(k) }, icon(k), v.title)));
    const start = (location.hash || "").slice(1);
    go(SECTIONS[start] ? start : "overview");
  }
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("lErr").textContent = "";
    try { const r = await api("/login", "POST", { user: $("lUser").value, password: $("lPass").value }); $("lPass").value = ""; startApp(r.user); }
    catch (err) { $("lErr").textContent = (err.problems && err.problems[0]) || "Could not sign in."; }
  });
  $("logout").onclick = async () => { await api("/logout", "POST").catch(() => {}); location.reload(); };
  $("save").onclick = saveSettings;
  $("discard").onclick = () => { draft = JSON.parse(JSON.stringify(saved)); markDirty(); go(current); };
  window.addEventListener("beforeunload", (e) => { if (draft && dirty()) { e.preventDefault(); e.returnValue = ""; } });

  api("/me").then((r) => startApp(r.user)).catch(() => {});
})();
