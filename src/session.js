"use strict";
// One chat/voice session: browser widget <-> this service <-> xAI realtime.
//
// The browser never talks to xAI directly. It only sends a small set of
// allowed events, so it cannot change the instructions, tools or voice, and
// the xAI key never leaves the server.
//
// Browser -> service events:
//   auth            { token, page?, greet? }    must be the FIRST message
//   auth.refresh    { token }                    new token before the old one expires
//   audio           { audio }                    base64 PCM16 mono 24 kHz chunk
//   audio.commit / audio.clear                   push-to-talk helpers (optional)
//   user.text       { text }                     typed message
//   user.file       { name, columns, rows, totalRows }  a spreadsheet the admin attached (read in the browser)
//   user.typing                                  user is typing (keeps the session alive)
//   tool.result     { call_id, output }          result of a tool the widget ran
//   page.context    { page: { id, title, brief }, pages?: [{ id, label }] }
//   response.cancel                              stop the current answer (barge-in)
//   history.list                                 the admin's own recent chats
//   history.delete                               "delete my history"
//   end                                          user closed the chat
//   ping
//
// Service -> browser events: ready, notice, tool.call, error, session.ended,
// pong, auth.refresh_needed, history, history.deleted, kb.cards, tool.activity,
// plus xAI response /
// transcript / audio events.
const crypto = require("crypto");
const log = require("./log");
const instructions = require("./instructions");
const { UPDATE_PROFILE, RUN_CRM_ACTION, POINT_AT, FILL_FORM, CLICK_ON, cleanActions, trainingSteps, progressOf } = require("./builtin-tools");

const BYTES_PER_SEC = 24000 * 2; // PCM16 mono 24 kHz
const MAX_AUDIO_B64 = 256 * 1024;
const MAX_TEXT = 2000;
const MAX_TOOL_OUTPUT = 20000;
const HISTORY_LOAD_TIMEOUT_MS = 2500;

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "timeout" })), ms))]);

// xAI events forwarded to the browser as they are.
const FORWARD_EXACT = new Set([
  "input_audio_buffer.speech_started",
  "input_audio_buffer.speech_stopped",
  "input_audio_buffer.committed",
  "input_audio_buffer.cleared",
  "conversation.item.input_audio_transcription.updated",
  "conversation.item.input_audio_transcription.completed",
  "conversation.item.input_audio_transcription.failed",
  "response.created",
  "response.done",
  "response.output_audio.delta",
  "response.output_audio.done",
  "response.audio.delta",
  "response.audio.done",
  "response.output_audio_transcript.delta",
  "response.output_audio_transcript.done",
  "response.audio_transcript.delta",
  "response.audio_transcript.done",
  "response.output_text.delta",
  "response.output_text.done",
  "response.text.delta",
  "response.text.done",
]);

// Page list from the widget, for open_page. Short, plain ids and labels only.
function cleanPages(list) {
  return list.slice(0, 80).map((p) => ({
    id: String((p && p.id) || "").replace(/[^\w.\-/]/g, "").slice(0, 60),
    label: String((p && p.label) || "").replace(/[\u0000-\u001F<>]/g, "").slice(0, 80),
  })).filter((p) => p.id);
}

class Session {
  constructor(client, ctx, deps) {
    this.client = client;
    this.ctx = ctx;               // { origin }
    this.d = deps;                // { verify, config, voices, registry, openUpstream }
    this.id = crypto.randomBytes(6).toString("hex"); // random, safe to log
    this.state = "await_auth";
    this.timers = {};
    this.pendingCalls = new Map();  // call_id -> tool name
    this.serverCalls = new Set();   // call_ids answered here, not by the widget
    this.pages = [];
    this.startedAt = null;
    this.stats = { userTurns: 0, botTurns: 0, toolCalls: 0 };
    this.resp = null;               // current response: audio bytes + transcript text
    this.upQueue = [];
    this.transcript = [];           // this chat, kept in memory for the summary
    this.writes = Promise.resolve(); // history writes run in order
    this.convId = null;
    this.liveLog = [];              // Live Now: this chat so far (kept even when history is off)

    this.timers.auth = setTimeout(() => this.end("auth_timeout"), this.d.config.globalSettings().authTimeoutSeconds * 1000);
    client.on("message", (data, isBinary) => this.onClient(data, isBinary));
    client.on("close", () => this.end("client_closed", { silentClient: true }));
    client.on("error", () => this.end("client_error", { silentClient: true }));
  }

  // ---------- helpers ----------
  toClient(o) {
    if (this.client.readyState === 1) {
      try { this.client.send(JSON.stringify(o)); } catch (_) {}
    }
  }
  toUpstream(o) {
    if (!this.up) return;
    if (this.up.readyState === 1) { try { this.up.send(JSON.stringify(o)); } catch (_) {} }
    else if (this.up.readyState === 0) this.upQueue.push(o);
  }
  clientError(code, message) { this.toClient({ type: "error", code, message }); }
  clear(name) { if (this.timers[name]) { clearTimeout(this.timers[name]); this.timers[name] = null; } }

  // ---------- browser -> service ----------
  onClient(data, isBinary) {
    if (this.state === "ended") return;
    if (isBinary) return this.clientError("binary_not_supported", "Send JSON text frames.");
    let m;
    try { m = JSON.parse(data.toString("utf8")); } catch (_) { return this.clientError("bad_json", "Message is not valid JSON."); }
    if (!m || typeof m.type !== "string") return this.clientError("bad_message", "Missing type.");

    if (this.state === "await_auth") {
      if (m.type !== "auth") return this.end("auth_required");
      return this.authenticate(m);
    }
    if (this.state === "connecting" && m.type !== "ping" && m.type !== "end" && m.type !== "auth.refresh") {
      // Queue nothing from the browser until the model session is ready.
      return this.clientError("not_ready", "Session is still starting.");
    }

    switch (m.type) {
      case "ping": return this.toClient({ type: "pong" });
      case "end": return this.end("user_ended");
      case "auth": return this.clientError("already_authenticated", "Already signed in.");
      case "auth.refresh": return this.refresh(m);

      case "audio":
        if (typeof m.audio !== "string" || !m.audio || m.audio.length > MAX_AUDIO_B64) return this.clientError("bad_audio", "Invalid audio chunk.");
        return this.toUpstream({ type: "input_audio_buffer.append", audio: m.audio });
      case "audio.commit": return this.toUpstream({ type: "input_audio_buffer.commit" });
      case "audio.clear": return this.toUpstream({ type: "input_audio_buffer.clear" });

      case "user.text": {
        const text = typeof m.text === "string" ? m.text.trim() : "";
        if (!text) return this.clientError("empty_text", "Message is empty.");
        if (text.length > MAX_TEXT) return this.clientError("text_too_long", "Message is too long.");
        this.activity();
        this.stats.userTurns++;
        this.record("user", text);
        this.toUpstream({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text }] } });
        this.toUpstream({ type: "response.create" });
        return;
      }
      case "user.file": return this.userFile(m);
      case "user.typing": return this.activity();

      case "tool.result": return this.toolResult(m);

      case "page.context": {
        const p = m.page && typeof m.page === "object" ? m.page : null;
        if (!p) return this.clientError("bad_page", "Missing page.");
        this.page = { id: p.id, title: p.title, brief: p.brief };
        if (Array.isArray(m.pages)) this.pages = cleanPages(m.pages);
        const before = JSON.stringify(this.actions || []);
        if (Array.isArray(m.actions)) this.actions = cleanActions(m.actions);
        const toolsChanged = JSON.stringify(this.actions || []) !== before;
        return this.toUpstream(this.sessUpdate(toolsChanged ? { instructions: this.buildInstructions(), tools: this.toolDefs() } : { instructions: this.buildInstructions() }));
      }

      case "response.cancel": return this.toUpstream({ type: "response.cancel" });

      case "history.list": return this.historyList();
      case "history.delete": return this.historyDelete();

      default:
        return this.clientError("unsupported_event", "Event type not allowed: " + m.type.slice(0, 60));
    }
  }

  authenticate(m) {
    let identity;
    try { identity = this.d.verify(m.token); }
    catch (e) {
      log.info("auth_rejected", { sid: this.id, code: e.code || "error" });
      return this.end("auth_failed", { code: e.code || "invalid_token" });
    }
    this.clear("auth");
    this.identity = identity;
    this.userKey = identity.schoolId + "\u0000" + identity.sub;

    const settings = this.d.config.settingsFor(identity.schoolId);
    const slot = this.d.registry.acquire(this.userKey, settings);
    if (!slot.ok) return this.end(slot.reason);
    this.registered = true;

    this.settings = settings;
    if (m.page && typeof m.page === "object") this.page = { id: m.page.id, title: m.page.title, brief: m.page.brief };
    if (Array.isArray(m.pages)) this.pages = cleanPages(m.pages);
    if (Array.isArray(m.actions)) this.actions = cleanActions(m.actions);
    this.greet = m.greet !== false;
    this.state = "connecting";
    this.scheduleTokenExpiry();
    this.connectUpstream().catch((e) => {
      log.error("upstream_setup_error", { sid: this.id, msg: String(e && e.message).slice(0, 120) });
      this.end("upstream_unavailable");
    });
  }

  async connectUpstream() {
    // Platform agent (Test agent panel, or the school's in-app assistant): its own
    // settings, instructions and knowledge. Without one, Nicky works as before.
    if (this.d.agents) {
      let a = null;
      try { a = await this.d.agents.forSession(this.identity, this.settings); }
      catch (e) { log.warn("agent_load_failed", { sid: this.id, code: e.code || e.name }); }
      if (a && a.error) return this.end(a.error);
      if (a) { this.settings = a.settings; this.promptOverride = a.instructions; this.agentKb = a.kb; this.agentId = a.agent.id; this.platformSchoolId = a.agent.school_id; this.agentName = a.agent.name; }
    }
    const [voiceList, history, profile] = await Promise.all([this.d.voices.list(), this.loadHistory(), this.loadProfile()]);
    const ids = voiceList.ids;
    this.history = history;
    this.profile = profile;
    if (this.state === "ended") return;
    // Which provider(s) to try, best first. A provider that cannot connect
    // (busy, limit reached, down) is skipped and the next one is tried.
    let order = this.d.providers ? this.d.providers.order(this.settings) : ["grok"];
    if (this.settings.fallbackProvider === "none") order = order.filter((p) => p === (this.settings.voiceProvider === "openai" ? "openai" : "grok"));
    if (!order.length) throw new Error("no voice provider configured");
    let up = null;
    for (const p of order) {
      try {
        up = await this.openProvider(p, ids);
        break;
      } catch (e) {
        log.warn("provider_unavailable", { sid: this.id, provider: p, code: String((e && (e.code || e.message)) || "").slice(0, 80) });
        if (this.state === "ended") return;
      }
    }
    if (!up) throw new Error("all voice providers unavailable");
    if (this.state === "ended") { try { up.close(); } catch (_) {} return; }
    this.up = up;
    if (this.d.providers) { this.d.providers.started(this.provider); this.countedProvider = true; }
    const onOpen = () => {
      if (this.state === "ended") return up.close();
      this.toUpstream(this.sessionConfig());
      for (const o of this.upQueue.splice(0)) this.toUpstream(o);
      this.state = "live";
      this.startedAt = Date.now();
      this.beginConversation();
      this.scheduleMaxDuration();
      this.toClient({
        type: "ready",
        session: this.id,
        agent: { name: this.settings.agentName, voice: this.voice },
        limits: { silenceSeconds: this.settings.silenceSeconds, maxMinutes: this.settings.maxMinutes },
        tokenExpiresIn: Math.max(0, this.identity.exp - Math.floor(Date.now() / 1000)),
        progress: this.progress(),
      });
      if (this.greet && this.settings.greeting) {
        const back = instructions.hasHistory(this.history)
          ? " This admin has chatted with you before: instead of asking whether they are new, welcome them back in one short sentence and, if something was left open last time, offer to continue with it."
          : "";
        this.toUpstream({ type: "response.create", response: { instructions: this.settings.greeting + back } });
      } else {
        this.armSilence(0);
      }
      log.info("session_start", { sid: this.id, voice: this.voice, provider: this.provider });
    };
    if (up.readyState === 1) onOpen(); else up.on("open", onOpen);
    up.on("message", (data) => this.onUpstream(data));
    up.on("close", (code) => { if (this.state !== "ended") this.end("upstream_closed", { upCode: code }); });
    up.on("error", (e) => {
      log.warn("upstream_error", { sid: this.id, code: e && (e.code || e.name) });
      if (this.state !== "ended") this.end("upstream_unavailable");
    });
  }

  // Open one provider and wait until it is connected (or fails).
  async openProvider(p, voiceIds) {
    this.provider = p;
    this.voice = p === "openai"
      ? this.settings.openaiVoice
      : this.d.voices.resolve(this.settings.voice, this.settings.fallbackVoice, voiceIds);
    const ws = await this.d.openUpstream(p, this.settings);
    if (ws.readyState === 1) return ws;
    return new Promise((resolve, reject) => {
      const done = (err) => {
        clearTimeout(t);
        ws.removeListener("open", ok); ws.removeListener("error", bad); ws.removeListener("unexpected-response", refused); ws.removeListener("close", closed);
        if (err) {
          ws.on("error", () => {});   // closing a half-open socket emits one more error: ignore it
          try { ws.terminate ? ws.terminate() : ws.close(); } catch (_) {}
          reject(err);
        } else resolve(ws);
      };
      const ok = () => done();
      const bad = (e) => done(e || new Error("error"));
      const refused = (req, res) => done(Object.assign(new Error("refused " + (res && res.statusCode)), { code: "http_" + (res && res.statusCode) }));
      const closed = () => done(new Error("closed before open"));
      const t = setTimeout(() => done(Object.assign(new Error("timeout"), { code: "timeout" })), 10000);
      ws.once("open", ok); ws.once("error", bad); ws.once("unexpected-response", refused); ws.once("close", closed);
    });
  }

  // All tools for this chat: the editable ones (config/tools.json) plus the
  // built-in ones whose feature is available here.
  allTools() {
    const list = this.d.config.tools().slice();
    if (this.historyOn() && this.d.history && this.d.history.saveProfile) list.push(UPDATE_PROFILE);
    if (this.actions && this.actions.length && this.settings.crmActions !== false) list.push(RUN_CRM_ACTION);
    if (this.settings.pointAtScreen !== false) list.push(POINT_AT);
    if (this.settings.pageControl !== false) list.push(FILL_FORM, CLICK_ON);
    return list;
  }
  toolDefs() { return this.allTools().map(({ runs, ...def }) => def); }   // "runs" is ours, not the provider's

  async loadProfile() {
    if (!this.historyOn() || !this.d.history || !this.d.history.getProfile) return null;
    try { return await withTimeout(this.d.history.getProfile(this.owner()), HISTORY_LOAD_TIMEOUT_MS); }
    catch (e) { log.warn("profile_load_failed", { sid: this.id, code: e.code || e.name }); return null; }
  }

  // session.update for the provider this chat uses (OpenAI wants session.type).
  sessUpdate(fields) {
    const session = { ...fields };
    if (this.provider === "openai") {
      session.type = "realtime";
      if ("voice" in session) { session.audio = { output: { voice: session.voice } }; delete session.voice; }
    }
    return { type: "session.update", session };
  }

  sessionConfig() {
    const tools = this.toolDefs();
    if (this.provider === "openai") {
      return {
        type: "session.update",
        session: {
          type: "realtime",
          instructions: this.buildInstructions(),
          output_modalities: ["audio"],
          audio: {
            input: {
              format: { type: "audio/pcm", rate: 24000 },
              transcription: { model: "gpt-4o-mini-transcribe" },
              turn_detection: { type: "server_vad" },
            },
            output: { format: { type: "audio/pcm", rate: 24000 }, voice: this.voice, ...(this.settings.speed && Number(this.settings.speed) !== 1 ? { speed: Number(this.settings.speed) } : {}) },
          },
          tools,
          tool_choice: "auto",
        },
      };
    }
    return {
      type: "session.update",
      session: {
        voice: this.voice,
        instructions: this.buildInstructions(),
        turn_detection: { type: "server_vad" },
        audio: {
          input: { format: { type: "audio/pcm", rate: 24000 }, transcription: { model: "grok-transcribe" } },
          output: { format: { type: "audio/pcm", rate: 24000 } },
        },
        tools,
      },
    };
  }

  buildInstructions() {
    return instructions.build({
      promptTemplate: this.promptOverride != null ? this.promptOverride : this.d.config.prompt(),
      settings: this.settings,
      identity: this.identity,
      page: this.page,
      pages: this.pages,
      history: this.history,
      profile: this.historyOn() ? this.profile : undefined,
      actions: this.actions,
      control: this.settings.pageControl !== false,
    });
  }

  refresh(m) {
    let next;
    try { next = this.d.verify(m.token); }
    catch (e) { return this.clientError("refresh_failed", "Token refresh failed: " + (e.code || "invalid_token")); }
    if (next.sub !== this.identity.sub || next.schoolId !== this.identity.schoolId) return this.end("identity_changed");
    this.identity = { ...this.identity, exp: next.exp, username: next.username, level: next.level, firstName: next.firstName, schoolName: next.schoolName, onboarding: next.onboarding };
    this.scheduleTokenExpiry();
    this.toClient({ type: "auth.refreshed", tokenExpiresIn: Math.max(0, next.exp - Math.floor(Date.now() / 1000)) });
  }

  // Training progress for the bar in the chat window (steps come from the prompt).
  progress() {
    try {
      if (!this.historyOn()) return null;
      return progressOf(trainingSteps(this.promptOverride != null ? this.promptOverride : this.d.config.prompt()), this.profile);
    } catch (_) { return null; }
  }

  // Tells the team that an admin needs a person (admin page > Memory > Alert).
  // Works with Slack/Teams/Google Chat incoming webhooks, Zapier, Make or n8n.
  async alertTeam(out, seconds) {
    const url = this.settings && this.settings.alertWebhook;
    if (!url || !/^https:\/\//.test(url)) return;
    const who = (this.identity.firstName || this.identity.username || "An admin") + " (school " + this.identity.schoolId + ")";
    const text = "⚠️ Nicky: " + who + " seems " + (out.mood === "frustrated" ? "frustrated" : "to need help") + ". " +
      (out.moodReason ? out.moodReason + " " : "") + "Summary: " + out.summary + " Open the admin page > Conversations to read the chat.";
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await (this.d.fetchImpl || fetch)(url, { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ text, event: "needs_attention", schoolId: this.identity.schoolId, userId: this.identity.sub, mood: out.mood || null,
          reason: out.moodReason || "", summary: out.summary, topics: out.topics || [], minutes: Math.round((seconds || 0) / 60), conversationId: this.convId, at: new Date().toISOString() }) });
      log.info("alert_sent", { sid: this.id, status: r.status });
    } catch (e) { log.warn("alert_failed", { sid: this.id, code: e.name }); }
    finally { clearTimeout(t); }
  }

  // A spreadsheet the admin attached: its table goes to Nicky as text, so she can
  // explain it or (with the admin's yes) use it for CRM actions, one row at a time.
  userFile(m) {
    const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, n);
    const name = str(m.name, 120) || "spreadsheet";
    const columns = (Array.isArray(m.columns) ? m.columns : []).slice(0, 30).map((c) => str(c, 60));
    const rows = (Array.isArray(m.rows) ? m.rows : []).slice(0, 300).map((r) => (Array.isArray(r) ? r : []).slice(0, columns.length).map((c) => str(c, 200)));
    if (!columns.length || !rows.length) return this.clientError("bad_file", "The file has no rows.");
    const total = Math.max(rows.length, Math.min(100000, Number(m.totalRows) || rows.length));
    const csv = (r) => r.map((c) => (/[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join(",");
    let table = "", shown = 0;
    for (const r of rows) { const line = csv(r) + "\n"; if (table.length + line.length > 20000) break; table += line; shown++; }
    const acts = (this.actions || []).map((a) => a.name);
    const text =
      "[The admin attached a spreadsheet: \"" + name + "\", " + total + " rows. Columns: " + columns.join(", ") + ".]\n" +
      "Rows" + (shown < total ? " (first " + shown + " of " + total + ")" : "") + ":\n" + csv(columns) + "\n" + table +
      "[What to do: say briefly what is in the file and ask what they want to do with it." +
      (acts.length ? " If it fits one of your CRM actions (" + acts.join(", ") + "), match the columns to the action's fields, say how many you will create and list them short (or the first five), ask for anything missing, and get ONE clear yes for the whole list. Then call run_crm_action once per row, one after the other, and at the end say how many worked and which failed and why." +
        (shown < total ? " Only the first " + shown + " rows were sent: tell the admin and do those first." : "") : " You cannot add these to the CRM from here: explain what is in it and how to enter it by hand.") + "]";
    this.activity();
    this.stats.userTurns++;
    this.record("user", "📎 " + name + " (" + total + " rows)");
    this.toUpstream({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text }] } });
    this.toUpstream({ type: "response.create" });
    log.info("user_file", { sid: this.id, rows: total, cols: columns.length });
  }

  toolResult(m) {
    const callId = typeof m.call_id === "string" ? m.call_id : "";
    if (!this.pendingCalls.has(callId) || this.serverCalls.has(callId)) return this.clientError("unknown_call", "No tool call with that id is waiting.");
    this.finishCall(callId, m.output);
  }

  // Tools that run here on the server (the help guides).
  runServerTool(callId, name, argsJson) {
    let args = {};
    try { args = JSON.parse(argsJson || "{}") || {}; } catch (_) {}
    let out;
    if (name === "update_profile") {
      const patch = args && typeof args === "object" ? args : {};
      this.toClient({ type: "tool.activity", name });
      this.serverCalls.delete(callId);
      if (!this.historyOn() || !this.d.history || !this.d.history.saveProfile) return this.finishCall(callId, { ok: false, note: "Profiles are off." });
      this.queue("profile", async () => {
        this.profile = await this.d.history.saveProfile({ ...this.owner(), patch });
        const pr = this.progress();
        if (pr) this.toClient({ type: "progress", progress: pr });
        log.info("profile_saved", { sid: this.id, fields: Object.keys(patch).length });
      });
      return this.finishCall(callId, { ok: true, note: "Saved. Do not mention this to the admin." });
    }
    const kb = this.agentKb || this.d.kb;
    if (!kb) out = { result: { error: "The help guides are not available." }, cards: [] };
    else if (name === "get_page_help") out = kb.pageHelp(this.page && String(this.page.id || ""));
    else if (name === "search_site") {
      const r = kb.search(String(args.query || "").slice(0, 300), this.page && String(this.page.id || ""));
      out = { result: r.results.length ? { results: r.results } : { results: [], note: "Nothing found in the help guides. Say so honestly, try scan_page, or suggest contacting support." }, cards: r.cards };
      // Screenshots wait until Nicky has answered, so they match what she said.
      if (r.candidates && r.candidates.length) this.cardCandidates = (this.cardCandidates || []).concat(r.candidates).slice(-12);
    } else out = { result: { error: "tool not available" }, cards: [] };
    this.toClient({ type: "tool.activity", name });
    if (out.cards && out.cards.length) this.toClient({ type: "kb.cards", tool: name, cards: out.cards });
    this.serverCalls.delete(callId);
    this.finishCall(callId, out.result);
  }

  finishCall(callId, value) {
    this.pendingCalls.delete(callId);
    let output = typeof value === "string" ? value : JSON.stringify(value === undefined ? null : value);
    if (output.length > MAX_TOOL_OUTPUT) output = output.slice(0, MAX_TOOL_OUTPUT);
    this.toUpstream({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output } });
    // Ask for the answer once every tool from this turn has reported back.
    this.clear("cont");
    this.timers.cont = setTimeout(() => {
      if (this.pendingCalls.size === 0 && this.state === "live") this.toUpstream({ type: "response.create" });
    }, 120);
  }

  // ---------- xAI -> service ----------
  onUpstream(data) {
    if (this.state === "ended") return;
    let m;
    try { m = JSON.parse(data.toString("utf8")); } catch (_) { return; }
    const t = m && m.type;
    if (typeof t !== "string") return;

    switch (t) {
      case "input_audio_buffer.speech_started":
        this.activity(); this.stats.userTurns++; break;
      case "response.created":
        this.activity();
        // An answer that was interrupted never gets response.done: keep what was said.
        if (this.resp) this.record("assistant", this.resp.said || this.resp.text);
        this.flushUser();
        this.resp = { bytes: 0, firstAt: 0, said: "", text: "" };
        break;
      case "conversation.item.input_audio_transcription.completed":
        if (typeof m.transcript === "string") this.userSaid(m.item_id, m.transcript);
        break;
      case "response.output_audio_transcript.delta":
      case "response.audio_transcript.delta":
        if (this.resp && typeof m.delta === "string") this.resp.said += m.delta;
        break;
      case "response.output_text.delta":
      case "response.text.delta":
        if (this.resp && typeof m.delta === "string") this.resp.text += m.delta;
        break;
      case "response.output_audio.delta":
      case "response.audio.delta":
        if (this.resp && typeof m.delta === "string") {
          if (!this.resp.firstAt) this.resp.firstAt = Date.now();
          this.resp.bytes += Math.floor((m.delta.length * 3) / 4);
        }
        break;
      case "response.function_call_arguments.done": {
        const def = this.allTools().find((x) => x.name === m.name);
        if (!def || typeof m.call_id !== "string") {
          // Unknown tool: answer it ourselves so the model does not hang.
          this.toUpstream({ type: "conversation.item.create", item: { type: "function_call_output", call_id: String(m.call_id || ""), output: JSON.stringify({ error: "tool not available" }) } });
          return;
        }
        this.stats.toolCalls++;
        this.pendingCalls.set(m.call_id, m.name);
        this.clear("silence");
        if (def.runs === "server") {
          this.serverCalls.add(m.call_id);
          setImmediate(() => { if (this.state === "live") this.runServerTool(m.call_id, m.name, m.arguments); });
          return;
        }
        this.toClient({ type: "tool.call", call_id: m.call_id, name: m.name, arguments: m.arguments || "{}" });
        return;
      }
      case "response.cancelled":
        if (this.resp) this.record("assistant", this.resp.said || this.resp.text);
        this.resp = null;
        break;
      case "response.done": {
        this.stats.botTurns++;
        this.toClient(m);
        if (this.pendingCalls.size === 0) {
          const r = this.resp;
          const audioSec = r && r.bytes ? r.bytes / BYTES_PER_SEC : 0;
          const played = r && r.firstAt ? (Date.now() - r.firstAt) / 1000 : 0;
          this.armSilence(Math.max(0, audioSec - played));
        }
        if (this.resp) this.record("assistant", this.resp.said || this.resp.text);
        const said = this.resp ? (this.resp.said || this.resp.text) : "";
        const ckb = this.agentKb || this.d.kb;
        if (said && this.cardCandidates && ckb && ckb.pickCards && this.pendingCalls.size === 0) {
          const cards = ckb.pickCards(this.cardCandidates, said);
          this.cardCandidates = null;
          if (cards.length) this.toClient({ type: "kb.cards", tool: "search_site", cards });
        }
        this.resp = null;
        return;
      }
      case "error": {
        const e = m.error || {};
        const code = String(e.code || e.type || "");
        // "Nothing to cancel" happens when the admin interrupts just as Nicky
        // finished. Harmless: do not show it as an error.
        if (/cancel/i.test(code) || /cancel/i.test(String(e.message || ""))) { log.debug("upstream_cancel_noop", { sid: this.id }); return; }
        // The configured voice does not exist on this xAI account: switch to
        // the fallback voice instead of failing the chat.
        const fb = this.provider === "openai" ? this.settings.openaiFallbackVoice : this.settings.fallbackVoice;
        if (/voice/i.test(String(e.message || "") + code) && this.voice !== fb && !this.voiceFallbackTried) {
          this.voiceFallbackTried = true;
          log.warn("voice_rejected_using_fallback", { sid: this.id, wanted: this.voice, fallback: fb });
          this.voice = fb;
          this.toUpstream(this.sessUpdate({ voice: this.voice }));
          this.toClient({ type: "notice", code: "voice_fallback", voice: this.voice });
          return;
        }
        const msg = typeof e.message === "string" ? e.message.slice(0, 300) : "The voice service reported an error.";
        log.warn("upstream_event_error", { sid: this.id, code: code.slice(0, 60) });
        return this.clientError("upstream_error", msg);
      }
      default: break;
    }
    if (FORWARD_EXACT.has(t)) this.toClient(m);
    // Everything else (session.*, raw function-call deltas, rate limits...) stays on the server.
  }

  // ---------- chat history ----------
  historyOn() { return !!(this.d.history && this.settings && this.settings.saveHistory && !(this.identity && this.identity.test)); }
  owner() { return { schoolId: this.identity.schoolId, userId: this.identity.sub }; }

  async loadHistory() {
    if (!this.historyOn()) return null;
    const s = this.settings;
    try {
      return await withTimeout(this.d.history.recent({ ...this.owner(), turns: s.historyTurns, summaries: s.historySummaries, memoryDays: s.memoryDays }), HISTORY_LOAD_TIMEOUT_MS);
    } catch (e) {
      log.warn("history_load_failed", { sid: this.id, code: e.code || e.name });
      return null; // the chat still works, just without memory
    }
  }

  queue(label, fn) {
    this.writes = this.writes.then(fn).catch((e) => log.warn("history_write_failed", { sid: this.id, op: label, code: e && (e.code || e.name) }));
    return this.writes;
  }

  beginConversation() {
    if (!this.historyOn()) return;
    this.queue("start", async () => { this.convId = await this.d.history.startConversation(this.owner()); });
  }

  // The speech-to-text service can send several "completed" transcripts for
  // one spoken sentence (each a little longer). Keep only one line per sentence.
  userSaid(itemId, transcript) {
    const text = String(transcript || "").trim();
    if (!text) return;
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const same = (a) => a && ((itemId && a.id === itemId) || norm(text).startsWith(norm(a.text)) || norm(a.text).startsWith(norm(text)));
    if (!this.pendingUser && this.lastUser && Date.now() - this.lastUser.at < 20000 && same(this.lastUser)) return;          // late repeat of a line already saved
    if (same(this.pendingUser)) { if (text.length >= this.pendingUser.text.length) this.pendingUser.text = text; }
    else { this.flushUser(); this.pendingUser = { id: itemId, text }; }
    clearTimeout(this.userTimer);
    this.userTimer = setTimeout(() => this.flushUser(), 4000);
  }
  flushUser() {
    clearTimeout(this.userTimer);
    const p = this.pendingUser;
    this.pendingUser = null;
    if (!p) return;
    p.at = Date.now();
    this.lastUser = p;
    this.record("user", p.text);
  }

  record(role, content) {
    const text = String(content || "").trim();
    if (text) {
      this.liveLog.push({ role: role === "assistant" ? "agent" : role, content: text.slice(0, 2000), at: new Date().toISOString() });
      if (this.liveLog.length > 300) this.liveLog.shift();
    }
    if (!text || !this.historyOn()) return;
    this.transcript.push({ role, content: text });
    if (this.transcript.length > 400) this.transcript.shift();
    this.queue("message", async () => {
      if (this.convId) await this.d.history.addMessage({ conversationId: this.convId, ...this.owner(), role, content: text });
    });
  }

  finishConversation(reason, seconds) {
    if (!this.historyOn() || !this.identity) return;
    // Count the session in the admin's profile (only real chats, not empty ones).
    if (this.stats.userTurns > 0 && this.d.history.saveProfile) {
      this.queue("profile-end", async () => { await this.d.history.saveProfile({ ...this.owner(), patch: {}, endedSession: true }); });
    }
    const transcript = this.transcript.slice();
    this.queue("end", async () => {
      if (!this.convId) return;
      await this.d.history.endConversation({ conversationId: this.convId, ...this.owner(), reason, seconds });
      if (this.d.summarize && transcript.length >= 2) {
        const r = await this.d.summarize(transcript);
        const out = typeof r === "string" ? { summary: r } : r || {};
        if (out.summary) {
          await this.d.history.setSummary({ conversationId: this.convId, ...this.owner(), ...out });
          if (out.needsAttention || out.mood === "frustrated") {
            log.warn("chat_needs_attention", { sid: this.id, mood: out.mood });
            await this.alertTeam(out, seconds);
          }
        }
      }
    });
  }

  async historyList() {
    if (!this.historyOn()) return this.toClient({ type: "history", enabled: false, conversations: [] });
    try {
      await this.writes;
      const conversations = await this.d.history.list({ ...this.owner(), retentionDays: this.settings.retentionDays });
      this.toClient({ type: "history", enabled: true, retentionDays: this.settings.retentionDays, conversations });
    } catch (e) {
      log.warn("history_list_failed", { sid: this.id, code: e.code || e.name });
      this.clientError("history_unavailable", "Chat history is not available right now.");
    }
  }

  async historyDelete() {
    if (!this.historyOn()) return this.toClient({ type: "history.deleted", count: 0 });
    try {
      await this.writes;
      const count = await this.d.history.deleteAll(this.owner());
      // Forget it in this chat too, and keep saving from here on.
      this.transcript = [];
      this.history = null;
      this.convId = null;
      if (this.state === "live") {
        this.beginConversation();
        this.toUpstream(this.sessUpdate({ instructions: this.buildInstructions() }));
      }
      log.info("history_deleted", { sid: this.id, conversations: count });
      this.toClient({ type: "history.deleted", count });
    } catch (e) {
      log.warn("history_delete_failed", { sid: this.id, code: e.code || e.name });
      this.clientError("history_delete_failed", "Could not delete the history. Please try again.");
    }
  }

  // ---------- timers ----------
  activity() { this.clear("silence"); }

  // Starts the silence countdown after the assistant finishes speaking.
  armSilence(playbackLeftSec) {
    this.clear("silence");
    const s = this.settings && this.settings.silenceSeconds;
    if (!s) return;
    this.timers.silence = setTimeout(() => this.end("silence"), Math.round((playbackLeftSec + s) * 1000));
  }

  scheduleMaxDuration() {
    const total = this.settings.maxMinutes * 60;
    const warnAt = total - this.settings.warnBeforeEndSeconds;
    if (this.settings.warnBeforeEndSeconds > 0 && warnAt > 0) {
      this.timers.warn = setTimeout(() => this.toClient({ type: "notice", code: "ending_soon", secondsLeft: this.settings.warnBeforeEndSeconds }), warnAt * 1000);
    }
    this.timers.max = setTimeout(() => this.end("max_duration"), total * 1000);
  }

  scheduleTokenExpiry() {
    this.clear("tokwarn"); this.clear("tokexp");
    const now = Math.floor(Date.now() / 1000);
    const left = this.identity.exp - now;
    const grace = this.settings.tokenRefreshGraceSeconds;
    const warnIn = Math.max(0, left - Math.min(60, Math.floor(left / 2)));
    this.timers.tokwarn = setTimeout(() => this.toClient({ type: "auth.refresh_needed", secondsLeft: Math.max(0, this.identity.exp - Math.floor(Date.now() / 1000)) }), warnIn * 1000);
    this.timers.tokexp = setTimeout(() => this.end("token_expired"), Math.max(0, left + grace) * 1000);
  }

  // ---------- end ----------
  end(reason, extra = {}) {
    if (this.state === "ended") return;
    const wasLive = !!this.startedAt;
    this.state = "ended";
    for (const k of Object.keys(this.timers)) this.clear(k);
    const seconds = wasLive ? Math.round((Date.now() - this.startedAt) / 1000) : 0;
    const rate = (this.settings && this.settings.ratePerMin) || 0;
    const usage = { seconds, estimatedCost: Math.round((seconds / 60) * rate * 10000) / 10000 };

    if (!extra.silentClient) {
      this.toClient({ type: "session.ended", reason, ...(extra.code ? { code: extra.code } : {}), usage });
      try { this.client.close(reason === "auth_failed" || reason === "auth_required" || reason === "auth_timeout" ? 4401 : 1000, reason.slice(0, 100)); } catch (_) {}
    }
    if (this.up) { try { this.up.close(); } catch (_) {} this.up.removeAllListeners("close"); }
    if (this.registered) { this.d.registry.release(this.userKey); this.registered = false; }
    if (this.countedProvider) { this.d.providers.ended(this.provider); this.countedProvider = false; }
    // An answer cut off by the end of the chat (e.g. a page change): keep what was said.
    if (this.resp) { this.record("assistant", this.resp.said || this.resp.text); this.resp = null; }
    this.flushUser();
    this.finishConversation(reason, seconds);
    if (wasLive && this.d.history && this.identity && !this.identity.test) {
      // OpenAI minutes are kept apart ("<school>|openai") so each is priced right.
      this.d.history.recordUsage({ schoolId: this.identity.schoolId + (this.provider === "openai" ? "|openai" : ""), seconds }).catch((e) => log.warn("usage_write_failed", { code: e.code || e.name }));
    }
    if (this.d.onEnd) this.d.onEnd(this, reason, usage);
    log.info("session_end", { sid: this.id, reason, seconds, provider: this.provider, userTurns: this.stats.userTurns, botTurns: this.stats.botTurns, toolCalls: this.stats.toolCalls, ...(extra.upCode ? { upCode: extra.upCode } : {}) });
  }
}

// Limits how many sessions one user (and the whole service) may hold at once.
function createRegistry() {
  const perUser = new Map();
  let total = 0;
  return {
    acquire(key, settings) {
      if (total >= settings.maxSessionsTotal) return { ok: false, reason: "server_busy" };
      const n = perUser.get(key) || 0;
      if (n >= settings.maxSessionsPerUser) return { ok: false, reason: "too_many_sessions" };
      perUser.set(key, n + 1); total++;
      return { ok: true };
    },
    release(key) {
      const n = perUser.get(key) || 0;
      if (n <= 1) perUser.delete(key); else perUser.set(key, n - 1);
      total = Math.max(0, total - 1);
    },
    get total() { return total; },
  };
}

module.exports = { Session, createRegistry };
