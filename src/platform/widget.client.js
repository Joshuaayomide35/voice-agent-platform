/* DSS Voice website agent. Paste on any page of an allowed website:
   <script src="https://<server>/w/widget.js" data-key="wk_..." async></script>
   Text chat and a voice call with the school's agent. Plain JavaScript, no cookies. */
(function () {
  "use strict";
  var me = document.currentScript || document.querySelector('script[src*="/w/widget.js"][data-key]');
  if (!me || window.__dssVoiceWidget) return;
  window.__dssVoiceWidget = true;
  var KEY = me.getAttribute("data-key") || "";
  var BASE = new URL(me.src, location.href).origin;
  var API = BASE + "/w/api";

  function req(path, body) {
    return fetch(API + path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) { var e = new Error((d.problems && d.problems[0]) || "Something went wrong."); e.code = d.error; throw e; } return d; }); });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") n.textContent = attrs[k]; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  var ICON = {
    chat: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/></svg>',
  };

  req("/config?key=" + encodeURIComponent(KEY)).then(start).catch(function (e) {
    if (window.console) console.info("DSS Voice widget is not shown: " + e.message);
  });

  function start(cfg) {
    var host = el("div", { id: "dss-voice-widget" });
    document.body.appendChild(host);
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var side = cfg.position === "left" ? "left" : "right";
    var c = cfg.color || "#005696";
    root.appendChild(el("style", { text: [
      ":host{all:initial}",
      "*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}",
      ".launch{position:fixed;bottom:20px;" + side + ":20px;z-index:2147483000;width:56px;height:56px;border-radius:28px;border:0;background:" + c + ";color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18)}",
      ".launch:focus-visible,.btn:focus-visible,.icon:focus-visible,textarea:focus-visible{outline:2px solid " + c + ";outline-offset:2px}",
      ".panel{position:fixed;bottom:88px;" + side + ":20px;z-index:2147483000;width:360px;max-width:calc(100vw - 24px);height:540px;max-height:calc(100vh - 110px);background:#fff;border:1px solid #e4e4e7;border-radius:12px;display:none;flex-direction:column;overflow:hidden;color:#18181b;box-shadow:0 4px 16px rgba(0,0,0,.08)}",
      ".panel.open{display:flex}",
      ".head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;border-bottom:1px solid #e4e4e7}",
      ".title{font-size:15px;font-weight:600;line-height:1.3}.sub{font-size:12px;color:#71717a}",
      ".icon{border:0;background:transparent;color:#52525b;width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;cursor:pointer}.icon:hover{background:#f4f4f5}",
      ".msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;background:#fafafa}",
      ".m{max-width:85%;padding:8px 11px;border-radius:10px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}",
      ".a{align-self:flex-start;background:#fff;border:1px solid #e4e4e7}.u{align-self:flex-end;background:" + c + ";color:#fff}",
      ".note{align-self:center;font-size:12px;color:#71717a;text-align:center;padding:2px 8px}",
      ".err{align-self:center;font-size:12px;color:#b91c1c;text-align:center}",
      ".foot{border-top:1px solid #e4e4e7;padding:10px;display:flex;gap:8px;align-items:flex-end;background:#fff}",
      "textarea{flex:1;resize:none;border:1px solid #d4d4d8;border-radius:8px;padding:8px 10px;font-size:14px;line-height:1.4;max-height:96px;min-height:38px;color:#18181b}",
      ".btn{border:1px solid #d4d4d8;background:#fff;color:#18181b;border-radius:8px;height:38px;padding:0 12px;font-size:13px;font-weight:500;display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap}",
      ".btn.primary{background:" + c + ";border-color:" + c + ";color:#fff}.btn:disabled{opacity:.5;cursor:default}",
      ".btn.end{background:#b91c1c;border-color:#b91c1c;color:#fff}",
      ".call{display:none;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-bottom:1px solid #e4e4e7;font-size:13px}",
      ".call.on{display:flex}.dot{width:8px;height:8px;border-radius:4px;background:#16a34a;display:inline-block;margin-right:6px}",
      ".brand{font-size:11px;color:#a1a1aa;text-align:center;padding:4px 0 8px;background:#fff}",
      "@media (prefers-reduced-motion:no-preference){.panel.open{animation:in .16s ease-out}@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}}",
    ].join("") }));

    var msgs = el("div", { class: "msgs", role: "log", "aria-live": "polite" });
    var input = el("textarea", { rows: "1", "aria-label": "Your message", placeholder: "Type your question", maxlength: "1000" });
    var sendBtn = el("button", { class: "btn primary", type: "button", "aria-label": "Send" });
    sendBtn.innerHTML = ICON.send;
    var talkBtn = el("button", { class: "btn", type: "button" });
    talkBtn.innerHTML = ICON.mic + "<span>Talk</span>";
    var callStatus = el("span", { text: "" });
    var endBtn = el("button", { class: "btn end", type: "button", text: "End call" });
    var callBar = el("div", { class: "call" }, [el("span", {}, [el("span", { class: "dot" }), callStatus]), endBtn]);
    var closeBtn = el("button", { class: "icon", type: "button", "aria-label": "Close" });
    closeBtn.innerHTML = ICON.close;
    var panel = el("div", { class: "panel", role: "dialog", "aria-label": cfg.title }, [
      el("div", { class: "head" }, [el("div", {}, [el("div", { class: "title", text: cfg.title }), el("div", { class: "sub", text: cfg.school_name })]), closeBtn]),
      callBar, msgs,
      cfg.chat ? el("div", { class: "foot" }, [input, sendBtn, cfg.voice ? talkBtn : null]) : el("div", { class: "foot" }, [cfg.voice ? talkBtn : null]),
      el("div", { class: "brand", text: "Powered by DSS Voice" }),
    ]);
    var launch = el("button", { class: "launch", type: "button", "aria-label": cfg.title, "aria-expanded": "false" });
    launch.innerHTML = ICON.chat;
    root.appendChild(panel); root.appendChild(launch);

    var chatId = null, busy = false, opened = false;
    function add(cls, text) { var n = el("div", { class: "m " + cls, text: text }); msgs.appendChild(n); msgs.scrollTop = msgs.scrollHeight; return n; }
    function line(cls, text) { var n = el("div", { class: cls, text: text }); msgs.appendChild(n); msgs.scrollTop = msgs.scrollHeight; return n; }
    function toggle(open) {
      panel.classList.toggle("open", open);
      launch.setAttribute("aria-expanded", open ? "true" : "false");
      if (open && !opened) { opened = true; add("a", cfg.welcome); }
      if (open && cfg.chat) setTimeout(function () { input.focus(); }, 50);
      if (!open) launch.focus();
    }
    launch.addEventListener("click", function () { toggle(!panel.classList.contains("open")); });
    closeBtn.addEventListener("click", function () { toggle(false); });
    panel.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false); });

    function send() {
      var text = input.value.trim();
      if (!text || busy) return;
      busy = true; sendBtn.disabled = true;
      add("u", text); input.value = "";
      var wait = line("note", "Typing…");
      req("/chat", { key: KEY, chat_id: chatId, message: text }).then(function (d) {
        chatId = d.chat_id; wait.remove(); add("a", d.reply);
      }).catch(function (e) { wait.remove(); line("err", e.message); })
        .then(function () { busy = false; sendBtn.disabled = false; input.focus(); });
    }
    sendBtn.addEventListener("click", send);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    window.addEventListener("pagehide", function () {
      if (chatId) { try { navigator.sendBeacon(API + "/chat/end", new Blob([JSON.stringify({ key: KEY, chat_id: chatId })], { type: "text/plain" })); } catch (_) {} }
      hangup("closed", true);
    });

    // ---------- voice ----------
    var v = null;
    talkBtn.addEventListener("click", function () { if (!v) startCall(); });
    endBtn.addEventListener("click", function () { hangup("user_ended"); });
    function startCall() {
      talkBtn.disabled = true;
      var lines = [];
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
        return req("/voice", { key: KEY }).then(function (call) {
          var pc = new RTCPeerConnection();
          var audio = new Audio(); audio.autoplay = true;
          pc.ontrack = function (ev) { audio.srcObject = ev.streams[0]; };
          stream.getTracks().forEach(function (t) { pc.addTrack(t, stream); });
          var dc = pc.createDataChannel("oai-events");
          v = { pc: pc, dc: dc, stream: stream, audio: audio, call: call, lines: lines, nodes: {}, live: 0, ended: false };
          callStatus.textContent = "Connecting…"; callBar.classList.add("on");
          dc.onopen = function () {
            v.live = Date.now(); callStatus.textContent = "On a call";
            dc.send(JSON.stringify({ type: "response.create", response: { instructions: call.greeting ? 'Start now by saying this, naturally: "' + call.greeting + '"' : "Start now: greet the visitor, then wait." } }));
          };
          dc.onmessage = function (m) { try { onEvent(JSON.parse(m.data)); } catch (_) {} };
          dc.onclose = function () { hangup("connection_lost"); };
          return pc.createOffer().then(function (offer) { return pc.setLocalDescription(offer).then(function () { return offer; }); }).then(function (offer) {
            return fetch(call.calls_url, { method: "POST", body: offer.sdp, headers: { Authorization: "Bearer " + call.client_secret, "Content-Type": "application/sdp" } });
          }).then(function (res) {
            if (!res.ok) throw new Error("The call couldn't connect. Please try again.");
            return res.text().then(function (sdp) { return pc.setRemoteDescription({ type: "answer", sdp: sdp }); });
          });
        }).catch(function (e) { stream.getTracks().forEach(function (t) { t.stop(); }); throw e; });
      }).catch(function (e) {
        line("err", e && e.name === "NotAllowedError" ? "Allow the microphone to talk to us." : (e && e.message) || "The call couldn't start.");
        if (v) hangup("setup_failed"); else { talkBtn.disabled = false; callBar.classList.remove("on"); }
      });
    }
    function speak(id, role, text, done) {
      if (!v) return;
      var n = v.nodes[id];
      if (!n) { n = v.nodes[id] = { node: add(role === "user" ? "u" : "a", ""), text: "", role: role }; v.lines.push(n); }
      n.text = done ? text : n.text + text;
      n.node.textContent = n.text || "…";
      msgs.scrollTop = msgs.scrollHeight;
    }
    function onEvent(e) {
      switch (e.type) {
        case "response.output_audio_transcript.delta": speak("a" + e.item_id, "agent", e.delta || "", false); break;
        case "response.output_audio_transcript.done": speak("a" + e.item_id, "agent", e.transcript || "", true); break;
        case "conversation.item.input_audio_transcription.completed": speak("u" + e.item_id, "user", (e.transcript || "").trim() || "(inaudible)", true); break;
        case "response.function_call_arguments.done":
          req("/voice/" + v.call.call_id + "/tool", { key: KEY, name: e.name, arguments: e.arguments }).catch(function () { return { output: { error: "Tool failed." } }; }).then(function (out) {
            if (!v || v.ended) return;
            v.dc.send(JSON.stringify({ type: "conversation.item.create", item: { type: "function_call_output", call_id: e.call_id, output: JSON.stringify(out.output) } }));
            if (out.end) { setTimeout(function () { hangup("agent_ended"); }, 1500); return; }
            v.dc.send(JSON.stringify({ type: "response.create" }));
          });
          break;
        default: break;
      }
    }
    function hangup(reason, leaving) {
      if (!v || v.ended) return;
      var c = v; c.ended = true;
      try { c.dc.close(); } catch (_) {}
      try { c.pc.close(); } catch (_) {}
      c.stream.getTracks().forEach(function (t) { t.stop(); });
      c.audio.srcObject = null;
      var body = JSON.stringify({ key: KEY, reason: reason, seconds: c.live ? Math.round((Date.now() - c.live) / 1000) : 0,
        transcript: c.lines.filter(function (l) { return l.text; }).slice(-200).map(function (l) { return { role: l.role, content: l.text }; }) });
      if (leaving) { try { navigator.sendBeacon(API + "/voice/" + c.call.call_id + "/end", new Blob([body], { type: "text/plain" })); } catch (_) {} }
      else fetch(API + "/voice/" + c.call.call_id + "/end", { method: "POST", headers: { "Content-Type": "application/json" }, body: body }).catch(function () {});
      v = null;
      callBar.classList.remove("on"); talkBtn.disabled = false;
      if (!leaving) line("note", "Call ended");
    }
  }
})();
