"use strict";
// One live phone call: carrier audio <-> this service <-> Grok / OpenAI Realtime.
//
// Two transports, same call logic (tools, transfers, transcript):
//   relay      Twilio Media Streams over our WebSocket. Audio passes through
//              here (mu-law 8 kHz <-> PCM16 24 kHz), works with both providers
//              and the automatic fallback.
//   sip        Twilio dials OpenAI Realtime over SIP; audio goes direct. We
//              join the call's "sideband" WebSocket for tools and transcript.
//
// Tools on phone calls: search_site (Nicky's own guide search, same definition
// and the agent's scoped knowledge), transfer_to_agent, transfer_to_human,
// take_message, end_call, and the agent's lookup webhooks.
const crypto = require("crypto");
const log = require("../../log");
const { applyAgent, hoursBlock } = require("../runtime");
const { ulawToPcm24k, pcm24kToUlaw } = require("./audio");
const { fillSchool } = require("./routing");
const crmTools = require("../crm/tools");
const pricing = require("../openai-pricing");
const { vadFor, transcriptionFor, settingsOf, redact, deliverAgentWebhook } = require("../agent-settings");

const MAX_TOOL_OUTPUT = 12000;
const PCM_BYTES_PER_SEC = 24000 * 2;

const fill = (text, vars) => String(text || "").replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (m, k) => (vars[k] != null && vars[k] !== "" ? String(vars[k]) : m));

function phoneBlock({ mode, call, transfers, agent, contact, handoff, transcript }) {
  const L = ["", "## Phone call",
    "You are on a live phone call (" + (call.direction === "outbound" ? "you called them" : "they called in") + "). Speak naturally and briefly: one or two sentences at a time, then let the caller talk. " +
    "Never read out links, markdown or long lists. Say numbers and times the way people say them."];
  if (call.direction === "inbound" && call.from_number) L.push("The caller's number is " + call.from_number + ".");
  if (contact) {
    L.push("You are calling " + (contact.name || "this person") + " at " + contact.phone + ".");
    const v = Object.entries(contact.variables || {}).filter(([, x]) => x !== "" && x != null).slice(0, 20);
    if (v.length) L.push("What we know about them: " + v.map(([k, x]) => k + ": " + String(x).slice(0, 200)).join("; ") + ".");
  }
  if (transfers.agents.length) L.push("If the caller needs something another agent handles better, use transfer_to_agent. Agents you can hand over to: " + transfers.agents.map((a) => a.name + " (" + a.type + ")").join(", ") + ".");
  if (transfers.human) L.push("If the caller asks for a person, or you cannot help, say you will connect them and call transfer_to_human.");
  if (agent.tools && agent.tools.take_message) L.push("To take a message, collect their name, the best number to call back, and the message, then call take_message.");
  L.push("When the conversation is finished, say goodbye and call end_call.");
  if (mode === "after_hours") L.push("", "## The office is closed now", "Start by telling the caller: \"" + (agent.after_hours_message || "We're closed right now.") + "\" Then offer to take a message. Do not transfer to a person.");
  if (mode === "missed_transfer") L.push("", "## The transfer did not go through", "You tried to connect the caller to a person but nobody answered. Apologize, say someone will call them back, and take a message (name, best number, message). Then call take_message with wants_callback true.");
  if (handoff) L.push("", "## You are taking over this call", "The caller was talking with " + handoff.from + ". Reason for the handover: " + (handoff.reason || "a better fit") + ". Do not start over: continue from where they were.");
  if (transcript) L.push("", "## The call so far", transcript);
  return L.join("\n");
}

class PhoneCall {
  // deps: { tel, store, runtime, openUpstream, providers, voices, config, carrier, ref, publicUrl, sign, fetchImpl, onEnd, finalize, kbFallback }
  // opts: { transport: "relay"|"sip", ws (relay: carrier socket), sideband (sip: OpenAI socket factory), control (sip: call control), mode, call, number, school, agent, contact }
  constructor(opts, deps) {
    this.d = deps;
    this.o = opts;
    this.id = crypto.randomBytes(6).toString("hex");
    this.call = opts.call; this.number = opts.number; this.school = opts.school; this.agent = opts.agent; this.contact = opts.contact || null;
    this.mode = opts.mode || "normal";
    this.state = "starting";
    this.resp = null;
    this.pending = new Set();
    this.timers = {};
    this.inState = {}; this.outState = {};
    this.playUntil = 0;
    this.streamSid = opts.streamSid || null;
    this.writes = Promise.resolve();
    this.userTurns = 0; this.lastUser = "";
    this.pendingWrites = new Map();
    // Exact OpenAI credit: response.done usage, and reply latency (caller stops -> first agent audio).
    this.usage = null; this.latencies = []; this.stoppedAt = 0; this.sip = false;
    this.liveLog = [];              // Live Now: the transcript so far, in memory
    this.liveStarted = Date.now();
  }

  // Public shape of the call for webhooks.
  eventCall(extra = {}) {
    const c = this.call;
    return { id: c.id, direction: c.direction, from: c.from_number, to: c.to_number, agent_id: this.agent.id, agent_name: this.agent.name, campaign_id: c.campaign_id || null, ...extra };
  }
  emit(event, data) {
    if (this.d.events) this.d.events.emit(this.call.school_id, event, data, { crmSchoolId: this.school.crm_school_id });
    deliverAgentWebhook({ fetchImpl: this.d.fetchImpl, agent: this.agent, schoolId: this.call.school_id, event, data }).catch(() => {});
  }
  // Post call memory (Global settings): what this caller talked about last time.
  async memoryBlock() {
    const m = settingsOf(this.agent).memory;
    if (!m.enabled) return "";
    const number = this.call.direction === "inbound" ? this.call.from_number : this.call.to_number;
    const past = await this.d.tel.calls.recentFor(this.call.school_id, number, { days: m.days, excludeId: this.call.id }).catch(() => []);
    if (!past.length) return "";
    const lines = past.map((p) => `- ${new Date(p.created_at).toISOString().slice(0, 10)}: ${p.summary}${p.extracted ? " Details: " + JSON.stringify(p.extracted) : ""}`);
    return "\n\n## This caller's earlier calls (last " + m.days + " days)\nUse this to pick up where you left off. Don't read it out; mention it only if it helps.\n" + lines.join("\n");
  }
  // Silence timeout (Global settings > Call settings): no speech either way for N seconds ends the call.
  touch() {
    clearTimeout(this.timers.silence);
    if (this.state !== "live") return;
    const sec = settingsOf(this.agent).call.silence_timeout_sec;
    this.timers.silence = setTimeout(() => { if (this.state === "live" && !this.transferring && Date.now() - this.playUntil > 1000) { this.action("tool", "silence_timeout", { seconds: sec }, {}, true); this.hangup("silence"); } else this.touch(); }, sec * 1000);
  }

  // ---------- setup ----------
  async start(handoff) {
    const base = this.d.config.globalSettings ? this.d.config.globalSettings() : {};
    this.settings = applyAgent(base, this.agent, this.school);
    // The agent's prompt (single prompt or compiled flow) and its scoped knowledge.
    const pr = this.d.runtime.promptFor ? await this.d.runtime.promptFor(this.agent, this.school).catch(() => null) : null;
    const kb = pr ? pr.kb : await this.d.runtime.kbFor(this.agent.school_id, this.agent.id).catch(() => null);
    const picked = this.agent.knowledge && this.agent.knowledge.mode === "selected";
    this.kb = kb && (kb.docs().length || picked) ? kb : this.d.kbFallback || kb;
    this.transfers = await this.transferTargets();
    // CRM (Phase 4): only with the school's CRM actions feature, a saved CRM
    // connection, and at least one CRM permission on the agent.
    const t = this.agent.tools || {};
    this.crm = null;
    if (this.d.crm && this.school.features && this.school.features.crm_actions && (t.lookup || t.book || t.update)) {
      this.crm = await this.d.crm.adapterFor(this.school.id).catch((e) => { log.warn("phone_crm_unavailable", { cid: this.id, code: e.status || e.name }); return null; });
    }
    if (this.crm && t.lookup && !handoff && this.caller === undefined && this.call.direction === "inbound" && this.call.from_number) await this.lookupCaller();
    const vars = { school_name: this.school.name, name: this.contact ? this.contact.name : "", ...(this.contact ? this.contact.variables : {}) };
    this.vars = vars;
    const transcript = handoff ? await this.transcriptText() : "";
    this.instructions = fill(fillSchool(pr ? pr.instructions : this.agent.instructions + hoursBlock(this.agent, this.school), this.school), vars) +
      phoneBlock({ mode: this.mode, call: this.call, transfers: this.transfers, agent: this.agent, contact: this.contact, handoff, transcript }) + this.crmBlock() + (handoff ? "" : await this.memoryBlock());
    this.handoff = handoff || null;
    if (this.o.transport === "sip") return this.startSip();
    return this.connectProvider();
  }

  async transferTargets() {
    const t = this.agent.tools || {};
    if (!t.transfer) return { agents: [], human: "" };
    const agents = [];
    for (const id of (this.agent.transfer_agent_ids || []).slice(0, 10)) {
      if (id === this.agent.id) continue;
      const a = await this.d.store.agents.get(this.agent.school_id, id);   // same school only
      if (a && a.status === "active" && !["in_app_assistant", "student_assistant"].includes(a.type)) agents.push(a);
    }
    return { agents, human: this.mode === "after_hours" || this.mode === "missed_transfer" ? "" : this.agent.transfer_number || "" };
  }

  // Inbound caller ID: find the caller in the CRM before the greeting.
  async lookupCaller() {
    this.caller = null;
    const t0 = Date.now();
    try {
      const r = await Promise.race([this.crm.find({ phone: this.call.from_number }), new Promise((res) => setTimeout(() => res({ timeout: true }), 2500))]);
      if (r && r.timeout) { this.action("crm", "caller_lookup", { phone: this.call.from_number }, { error: "timed out" }, false); return; }
      const m = r && r.matches && r.matches[0];
      this.action("crm", "caller_lookup", { phone: this.call.from_number }, m ? { found: true, id: m.id, name: m.name, type: m.type, ms: Date.now() - t0 } : { found: false });
      if (m) {
        this.caller = m;
        if (m.name) this.queue(() => this.d.tel.calls.update(this.call.school_id, this.call.id, { caller_name: String(m.name).slice(0, 120) }));
      }
    } catch (e) { this.action("crm", "caller_lookup", { phone: this.call.from_number }, { error: String(e.message).slice(0, 200) }, false); }
  }

  crmBlock() {
    if (!this.crm) return "";
    const L = ["", "## The school's CRM"];
    const p = this.caller;
    if (p) {
      L.push("This caller is already in the CRM: " + (p.name || "unknown name") + " (" + (p.type || "student") + ", id " + p.id + ")" + (p.email ? ", email " + p.email : "") + ".");
      const up = (p.upcoming_lessons || []).slice(0, 5);
      if (up.length) L.push("Their upcoming lessons: " + up.map((l) => (l.lesson_type || "lesson") + " on " + l.start + (l.location ? " at " + l.location : "") + " (lesson id " + l.lesson_id + ")").join("; ") + ".");
      L.push("Greet them by their first name. Use their id with the CRM tools; don't ask for details you already have.");
    }
    L.push("Before any booking or change: read the details back and get a clear yes. Call the tool with confirmed false first; it gives you the exact words to read back. Only after the caller says yes, call it again with the same details and confirmed true.");
    return L.join("\n");
  }

  tools() {
    const list = [];
    const search = (this.d.config.tools ? this.d.config.tools() : []).find((x) => x.name === "search_site");
    if (search && this.kb) { const { runs, ...def } = search; list.push(def); }
    list.push({ type: "function", name: "end_call", description: "Hang up after you have said goodbye.", parameters: { type: "object", properties: { reason: { type: "string" } }, required: [] } });
    const t = this.agent.tools || {};
    if (this.transfers.agents.length) list.push({ type: "function", name: "transfer_to_agent", description: "Hand this live call to another agent of the school (the caller stays on the line).",
      parameters: { type: "object", properties: { agent: { type: "string", enum: this.transfers.agents.map((a) => a.name) }, reason: { type: "string" } }, required: ["agent"] } });
    if (this.transfers.human) list.push({ type: "function", name: "transfer_to_human", description: "Connect the caller to a person at the school. Say that you are connecting them first.",
      parameters: { type: "object", properties: { reason: { type: "string" } }, required: [] } });
    if (t.take_message) list.push({ type: "function", name: "take_message", description: "Save a message for the school team.",
      parameters: { type: "object", properties: { caller_name: { type: "string" }, callback_number: { type: "string" }, message: { type: "string" }, best_time: { type: "string" }, wants_callback: { type: "boolean" } }, required: ["message"] } });
    if (this.crm) list.push(...crmTools.definitions(t));
    if (t.lookup) for (const w of this.agent.webhooks || []) {
      const props = {}; const req = [];
      for (const p of w.params || []) { props[p.name] = { type: "string", description: p.description || "" }; if (p.required) req.push(p.name); }
      list.push({ type: "function", name: w.name, description: w.description, parameters: { type: "object", properties: props, required: req } });
    }
    return list;
  }

  sessionConfig() {
    const tools = this.tools();
    if (this.provider === "openai") {
      return { type: "session.update", session: {
        type: "realtime", instructions: this.instructions, output_modalities: ["audio"], tools, tool_choice: "auto",
        audio: {
          input: { format: { type: "audio/pcm", rate: 24000 }, transcription: transcriptionFor(this.agent), turn_detection: vadFor(this.agent) },
          output: { format: { type: "audio/pcm", rate: 24000 }, voice: this.voice, ...(this.settings.speed && Number(this.settings.speed) !== 1 ? { speed: Number(this.settings.speed) } : {}) },
        },
      } };
    }
    return { type: "session.update", session: {
      voice: this.voice, instructions: this.instructions, turn_detection: { type: "server_vad" }, tools,
      audio: { input: { format: { type: "audio/pcm", rate: 24000 }, transcription: { model: "grok-transcribe" } }, output: { format: { type: "audio/pcm", rate: 24000 } } },
    } };
  }

  openingLine() {
    if (this.handoff) return "Introduce yourself in one short sentence as " + this.agent.name + ", say you're taking over, and continue helping.";
    if (this.mode === "after_hours") return "Say the after-hours message from your instructions, then offer to take a message.";
    if (this.mode === "missed_transfer") return "Say sorry, nobody could pick up right now, and offer to take a message so someone calls them back.";
    const g = fill(fillSchool(this.agent.greeting, this.school), this.vars);
    const first = this.caller && this.caller.name ? String(this.caller.name).trim().split(/\s+/)[0] : "";
    const who = first ? ` The caller is ${this.caller.name}, a known ${this.caller.type || "student"}: greet them by name, for example "Hi ${first}!"` : "";
    return (g ? `Start the call now by saying this opening line naturally, then wait: "${g}"` : "Greet the caller briefly and ask how you can help.") + who;
  }

  async connectProvider() {
    let order = this.d.providers ? this.d.providers.order(this.settings) : ["grok"];
    if (this.settings.fallbackProvider === "none") order = order.filter((p) => p === (this.settings.voiceProvider === "openai" ? "openai" : "grok"));
    if (!order.length) throw new Error("no voice provider configured");
    const voiceIds = this.d.voices && this.d.voices.list ? (await this.d.voices.list().catch(() => ({ ids: [] }))).ids : [];
    let up = null;
    for (const p of order) {
      try { up = await this.openProvider(p, voiceIds); break; }
      catch (e) { log.warn("phone_provider_unavailable", { cid: this.id, provider: p, code: String((e && (e.code || e.message)) || "").slice(0, 60) }); if (this.state === "ended") return; }
    }
    if (!up) throw new Error("all voice providers unavailable");
    if (this.state === "ended") { try { up.close(); } catch (_) {} return; }
    this.attach(up);
    const first = !this.started;
    this.started = true;
    await this.d.tel.calls.update(this.call.school_id, this.call.id, { provider: this.provider, status: "in_progress", answered_at: this.call.answered_at || new Date().toISOString(), agent_id: this.agent.id, agent_name: this.agent.name });
    this.call.answered_at = this.call.answered_at || new Date().toISOString();
    if (first && this.mode !== "missed_transfer") this.emit("call.started", { call: this.eventCall({ status: "in_progress", started_at: this.call.answered_at, caller: this.caller ? { id: this.caller.id, name: this.caller.name, type: this.caller.type } : null }) });
  }

  async openProvider(p, voiceIds) {
    this.provider = p;
    this.voice = p === "openai" ? this.settings.openaiVoice : (this.d.voices && this.d.voices.resolve ? this.d.voices.resolve(this.settings.voice, this.settings.fallbackVoice, voiceIds) : this.settings.voice);
    const ws = await this.d.openUpstream(p, this.settings);
    if (ws.readyState === 1) return ws;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => done(Object.assign(new Error("timeout"), { code: "timeout" })), 10000);
      const done = (err) => {
        clearTimeout(t); ws.removeAllListeners("open"); ws.removeAllListeners("error"); ws.removeAllListeners("close"); ws.removeAllListeners("unexpected-response");
        if (err) { ws.on("error", () => {}); try { ws.terminate ? ws.terminate() : ws.close(); } catch (_) {} reject(err); } else resolve(ws);
      };
      ws.once("open", () => done()); ws.once("error", (e) => done(e || new Error("error")));
      ws.once("unexpected-response", (q, r) => done(Object.assign(new Error("refused"), { code: "http_" + (r && r.statusCode) })));
      ws.once("close", () => done(new Error("closed before open")));
    });
  }

  attach(up) {
    this.up = up;
    up.on("message", (data) => this.onUpstream(data));
    up.on("close", () => { if (this.up === up && !this.swapping && this.state !== "ended") this.hangup("provider_closed"); });
    up.on("error", () => {});
    this.send(this.sessionConfig());
    this.state = "live";
    this.send({ type: "response.create", response: { instructions: this.openingLine() } });
    const max = Math.max(1, Number(this.agent.max_minutes) || 20) * 60000;
    clearTimeout(this.timers.max);
    this.timers.max = setTimeout(() => { this.action("tool", "max_duration", {}, {}, true); this.hangup("max_duration"); }, max);
    this.touch();
    log.info("phone_call_live", { cid: this.id, provider: this.provider, mode: this.mode, transport: this.o.transport });
  }

  send(o) { if (this.up && this.up.readyState === 1) this.up.send(JSON.stringify(o)); }

  // ---------- carrier -> us (relay) ----------
  onCarrierAudio(buf) {
    if (this.state !== "live" || this.swapping) return;
    const pcm = ulawToPcm24k(buf, this.inState);
    this.send({ type: "input_audio_buffer.append", audio: pcm.toString("base64") });
  }

  // ---------- provider -> us ----------
  onUpstream(data) {
    let m; try { m = JSON.parse(String(data)); } catch (_) { return; }
    switch (m.type) {
      case "input_audio_buffer.speech_stopped":
        this.stoppedAt = Date.now();
        break;
      case "input_audio_buffer.speech_started":
        this.stoppedAt = 0;
        this.touch();
        // Barge-in: drop what the caller has not heard yet.
        if (this.o.transport === "relay" && this.o.ws && this.streamSid) this.o.ws.send(this.d.carrier.media.clear(this.streamSid));
        this.playUntil = Date.now();
        break;
      case "conversation.item.input_audio_transcription.completed":
        if (typeof m.transcript === "string" && m.transcript.trim()) this.msg("user", m.transcript.trim());
        break;
      case "response.created":
        if (this.resp && this.resp.said) this.msg("agent", this.resp.said);
        this.resp = { said: "" };
        break;
      case "response.output_audio_transcript.delta": case "response.audio_transcript.delta":
        if (this.resp && typeof m.delta === "string") this.resp.said += m.delta;
        break;
      case "response.output_audio.delta": case "response.audio.delta":
        if (this.stoppedAt) { const ms = Date.now() - this.stoppedAt; if (ms > 0 && ms < 15000) this.latencies.push(ms); this.stoppedAt = 0; }
        if (typeof m.delta === "string" && this.o.transport === "relay" && this.o.ws && this.streamSid) {
          const pcm = Buffer.from(m.delta, "base64");
          const ulaw = pcm24kToUlaw(pcm, this.outState);
          if (ulaw.length) this.o.ws.send(this.d.carrier.media.audio(this.streamSid, ulaw));
          this.playUntil = Math.max(this.playUntil, Date.now()) + (pcm.length / PCM_BYTES_PER_SEC) * 1000;
        }
        break;
      case "response.done": case "response.cancelled":
        if (m.response && m.response.usage && this.provider === "openai") this.usage = pricing.addUsage(this.usage, m.response.usage);
        if (this.resp && this.resp.said) this.msg("agent", this.resp.said);
        this.resp = null;
        if (this.endAfterSpeech && this.pending.size === 0) this.hangupAfterSpeech();
        break;
      case "response.function_call_arguments.done":
        this.runTool(String(m.call_id || ""), m.name, m.arguments);
        break;
      case "error":
        log.warn("phone_upstream_error", { cid: this.id, code: String((m.error && (m.error.code || m.error.type)) || "").slice(0, 60) });
        break;
      default: break;
    }
  }

  msg(role, content) {
    const c = this.call;
    if (role === "user") { this.userTurns++; this.lastUser = content; }
    this.liveLog.push({ role, content: String(content || "").slice(0, 2000), at: new Date().toISOString() });
    if (this.liveLog.length > 300) this.liveLog.shift();
    const stored = settingsOf(this.agent).security.pii_redaction ? redact(content) : content;
    this.queue(() => this.d.tel.calls.addMessage(c.school_id, c.id, { role, content: stored, agent_name: role === "agent" ? this.agent.name : null }));
    this.touch();
  }
  action(kind, name, input, output, ok = true) {
    const c = this.call;
    return this.queue(() => this.d.tel.calls.addAction(c.school_id, c.id, { kind, name, input, output, ok }));
  }
  queue(fn) { this.writes = this.writes.then(fn).catch((e) => log.warn("phone_write_failed", { cid: this.id, code: e && (e.code || e.name) })); return this.writes; }

  async transcriptText() {
    const rows = await this.d.tel.calls.messages(this.call.school_id, this.call.id).catch(() => []);
    return rows.slice(-30).map((r) => (r.role === "user" ? "Caller: " : r.role === "agent" ? (r.agent_name || "Agent") + ": " : "") + r.content).join("\n").slice(-6000);
  }

  toolOut(callId, value) {
    this.pending.delete(callId);
    let output = typeof value === "string" ? value : JSON.stringify(value == null ? null : value);
    if (output.length > MAX_TOOL_OUTPUT) output = output.slice(0, MAX_TOOL_OUTPUT);
    this.send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output } });
    clearTimeout(this.timers.cont);
    this.timers.cont = setTimeout(() => { if (this.pending.size === 0 && this.state === "live" && !this.swapping) this.send({ type: "response.create" }); }, 120);
  }

  // ---------- tools ----------
  async runTool(callId, name, argsJson) {
    let args = {}; try { args = JSON.parse(argsJson || "{}") || {}; } catch (_) {}
    const known = this.tools().some((t) => t.name === name);
    if (!known) return this.toolOut(callId, { error: "tool not available" });
    this.pending.add(callId);
    try {
      if (name === "search_site") {
        const r = this.kb.search(String(args.query || "").slice(0, 300), "");
        this.action("tool", "search_site", { query: args.query }, { results: r.results.length });
        return this.toolOut(callId, r.results.length ? { results: r.results } : { results: [], note: "Nothing found. Say so honestly and offer to take a message." });
      }
      if (name === "end_call") {
        this.action("tool", "end_call", args, {});
        if (args && args.reason === "opt_out") { this.optOut = true; this.d.tel.calls.update(this.call.school_id, this.call.id, { end_reason: "opt_out" }).catch(() => {}); }
        this.endAfterSpeech = true;
        this.pending.delete(callId);
        this.send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: "{\"ok\":true}" } });
        if (!this.resp) this.hangupAfterSpeech();
        return;
      }
      if (name === "take_message") {
        const out = { caller_name: String(args.caller_name || "").slice(0, 120), callback_number: String(args.callback_number || "").slice(0, 40), message: String(args.message || "").slice(0, 2000), best_time: String(args.best_time || "").slice(0, 120), wants_callback: args.wants_callback !== false };
        this.action("message", "take_message", out, { saved: true });
        const c = this.call;
        this.queue(() => this.d.tel.calls.update(c.school_id, c.id, { callback_requested: out.wants_callback || this.mode === "missed_transfer", needs_attention: true }));
        this.emit("message.taken", { call_id: c.id, caller: this.caller ? { id: this.caller.id, name: this.caller.name } : null, message: out });
        return this.toolOut(callId, { ok: true, note: "Message saved for the team." });
      }
      if (name === "transfer_to_agent") {
        const target = this.transfers.agents.find((a) => a.name === args.agent);
        if (!target) return this.toolOut(callId, { error: "That agent is not available." });
        this.pending.delete(callId);
        this.send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: "{\"ok\":true}" } });
        return this.switchAgent(target, String(args.reason || "").slice(0, 300));
      }
      if (name === "transfer_to_human") {
        this.pending.delete(callId);
        this.send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: callId, output: "{\"ok\":true,\"note\":\"Connecting now.\"}" } });
        return this.transferHuman(String(args.reason || "").slice(0, 300));
      }
      if (crmTools.isCrmTool(name)) return this.toolOut(callId, await this.crmTool(name, args));
      const hook = (this.agent.webhooks || []).find((w) => w.name === name);
      if (hook) return this.toolOut(callId, await this.callWebhook(hook, args));
      return this.toolOut(callId, { error: "tool not available" });
    } catch (e) {
      log.warn("phone_tool_failed", { cid: this.id, tool: name, code: e && (e.code || e.name) });
      this.action("tool", name, args, { error: String(e && e.message).slice(0, 200) }, false);
      return this.toolOut(callId, { error: "That did not work. Apologize and offer to take a message." });
    }
  }

  // CRM tool with the read-back guardrail for writes. Every call is logged.
  async crmTool(name, args) {
    const input = { ...args }; delete input.confirmed;
    if (crmTools.isWrite(name)) {
      const key = crmTools.detailsKey(name, args);
      const pending = this.pendingWrites.get(key);
      if (args.confirmed !== true || !pending) {
        const readback = crmTools.describe(name, args);
        this.pendingWrites.set(key, { turns: this.userTurns, readback });
        this.action("crm", name, input, { step: "read_back", readback });
        return { status: "confirm_first", read_back: readback, next: "Read this back to the caller and ask for a clear yes. If they say yes, call " + name + " again with exactly the same details and confirmed: true. If anything changes, call it again with confirmed: false." };
      }
      // The yes must come from the caller AFTER the read-back. The transcript can
      // arrive a moment after the tool call, so wait briefly for it.
      for (let i = 0; i < 15 && this.userTurns <= pending.turns; i++) await new Promise((r) => setTimeout(r, 100));
      if (this.userTurns <= pending.turns || !crmTools.saidYes(this.lastUser)) {
        this.action("crm", name, input, { step: "blocked", reason: "no clear yes", heard: String(this.lastUser || "").slice(0, 200) }, false);
        return { status: "not_confirmed", note: "The caller has not clearly said yes to: " + pending.readback + " Ask again and wait for a clear yes." };
      }
      this.pendingWrites.delete(key);
    }
    try {
      const out = await crmTools.run(this.crm, name, input);
      this.action("crm", name, input, out);
      if (name === "book_lesson_or_class" && out && out.ok) this.emit("booking.created", { call_id: this.call.id, caller: this.caller ? { id: this.caller.id, name: this.caller.name } : null, lesson: out.lesson });
      return out;
    } catch (e) {
      this.action("crm", name, input, { error: String(e.message).slice(0, 300) }, false);
      return { error: e.message || "The CRM could not do that.", note: "Apologize, and offer another option or to take a message." };
    }
  }

  async callWebhook(hook, args) {
    const body = JSON.stringify({ tool: hook.name, args, call: { id: this.call.id, direction: this.call.direction, from: this.call.from_number, to: this.call.to_number }, school: { id: this.school.id, crm_school_id: this.school.crm_school_id || null, name: this.school.name }, agent: { id: this.agent.id, name: this.agent.name } });
    const headers = { "Content-Type": "application/json" };
    const secret = hook.secret_ref ? process.env[hook.secret_ref] : "";
    if (secret) headers["X-Signature"] = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await (this.d.fetchImpl || fetch)(hook.url, { method: "POST", headers, body, signal: ctrl.signal, redirect: "error" });
      const text = (await r.text()).slice(0, 6000);
      this.action("webhook", hook.name, args, { status: r.status, body: text.slice(0, 1000) }, r.ok);
      if (!r.ok) return { error: "The lookup failed (" + r.status + ")." };
      try { return JSON.parse(text); } catch (_) { return { result: text }; }
    } catch (e) {
      this.action("webhook", hook.name, args, { error: e.name }, false);
      return { error: "The lookup did not answer in time." };
    } finally { clearTimeout(t); }
  }

  // Agent-to-agent: same call, new instructions/voice/knowledge. Caller stays on the line.
  async switchAgent(target, reason) {
    const from = this.agent;
    this.action("transfer_agent", target.name, { from: from.name, reason }, { to_agent_id: target.id });
    this.msg("system", "Transferred from " + from.name + " to " + target.name + (reason ? " (" + reason + ")" : ""));
    await this.writes;
    if (this.o.transport === "sip") {
      this.agent = target;
      await this.start({ from: from.name, reason });
      await this.d.tel.calls.update(this.call.school_id, this.call.id, { agent_id: target.id, agent_name: target.name });
      return;
    }
    this.swapping = true;
    const old = this.up;
    // Let the last sentence play before switching voices.
    await new Promise((r) => setTimeout(r, Math.min(4000, Math.max(0, this.playUntil - Date.now()))));
    try { old && old.close(); } catch (_) {}
    this.agent = target;
    this.mode = "normal";
    this.inState = {}; this.outState = {};
    try {
      await this.start({ from: from.name, reason });
      this.swapping = false;
      log.info("phone_agent_transfer", { cid: this.id, to: target.type });
    } catch (e) {
      this.swapping = false;
      log.warn("phone_agent_transfer_failed", { cid: this.id, code: e && (e.code || e.message) });
      this.action("transfer_agent", target.name, {}, { error: "could not start" }, false);
      this.hangup("transfer_failed");
    }
  }

  // Agent-to-human: the carrier rings the person; if nobody answers, the
  // dial-result webhook brings the caller back to an agent to take a message.
  // number: a staff member taking the call over from Live Now (else the agent's transfer number).
  async transferHuman(reason, number) {
    const to = number || this.transfers.human;
    this.action("transfer_human", to, { reason }, { started: true });
    this.transferring = true;
    await this.writes;
    await this.d.tel.calls.update(this.call.school_id, this.call.id, { status: "transferring" });
    await new Promise((r) => setTimeout(r, Math.min(5000, Math.max(300, this.playUntil - Date.now() + 300))));
    try {
      if (this.o.transport === "sip") await this.o.control.refer(to);
      else {
        const url = this.d.publicUrl + "/twilio/dial-result?call=" + this.call.id + "&agent=" + this.agent.id + "&sig=" + this.d.sign(this.call.id + ":dial");
        await this.d.carrier.redirect(this.d.ref, this.call.carrier_call_sid, this.d.carrier.dialTwiml({ number: to, callerId: this.call.direction === "inbound" ? this.call.to_number : this.call.from_number, actionUrl: url }));
      }
      this.close("transferred");
    } catch (e) {
      this.transferring = false;
      log.warn("phone_transfer_failed", { cid: this.id, code: e && (e.code || e.name) });
      this.action("transfer_human", to, { reason }, { error: String(e && e.message).slice(0, 200) }, false);
      await this.d.tel.calls.update(this.call.school_id, this.call.id, { status: "in_progress", needs_attention: true });
      this.send({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: "[The transfer failed. Apologize and take a message so the team can call back.]" }] } });
      this.send({ type: "response.create" });
    }
  }

  // Live Now "Takeover": the agent says a colleague is joining, then the call is
  // handed to the staff member's number (same path as a human transfer).
  async takeover(number, byName) {
    if (this.state !== "live" || this.transferring) throw Object.assign(new Error("not_live"), { status: 409, problems: ["This call is not live any more."] });
    this.action("takeover", number, { by: byName || "" }, { started: true });
    this.send({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text: "[A colleague from the school is joining now. In one short sentence, tell the caller you are connecting them to a colleague. Do not ask anything.]" }] } });
    this.send({ type: "response.create" });
    await new Promise((r) => setTimeout(r, 1500));
    return this.transferHuman("Taken over from Live Now" + (byName ? " by " + byName : ""), number);
  }

  hangupAfterSpeech() {
    clearTimeout(this.timers.bye);
    this.timers.bye = setTimeout(() => this.hangup("agent_hangup"), Math.min(8000, Math.max(400, this.playUntil - Date.now() + 500)));
  }

  async hangup(reason) {
    if (this.state === "ended") return;
    try {
      if (this.o.transport === "sip") await this.o.control.hangup();
      else if (this.call.carrier_call_sid) await this.d.carrier.hangup(this.d.ref, this.call.carrier_call_sid);
    } catch (e) { log.warn("phone_hangup_failed", { cid: this.id, code: e && (e.code || e.name) }); }
    this.close(reason);
  }

  // The call (or our part of it) is over. A human transfer keeps the call open.
  close(reason) {
    if (this.state === "ended") return;
    this.state = "ended";
    for (const t of Object.values(this.timers)) clearTimeout(t);
    if (this.resp && this.resp.said) this.msg("agent", this.resp.said);
    try { this.up && this.up.close(); } catch (_) {}
    try { if (this.o.transport === "relay" && this.o.ws && this.o.ws.readyState === 1) this.o.ws.close(); } catch (_) {}
    const transferring = this.transferring;
    log.info("phone_call_closed", { cid: this.id, reason, transferring: !!transferring });
    this.writes.then(() => this.saveUsage()).then(() => {
      if (!transferring && this.d.finalize) return this.d.finalize(this.call, { endReason: reason });
    }).catch(() => {}).finally(() => this.d.onEnd && this.d.onEnd(this));
  }

  // The model actually billed (SIP calls use the SIP model).
  realtimeModel() { return this.sip ? (process.env.OPENAI_SIP_MODEL || "gpt-realtime") : (this.settings && this.settings.openaiModel) || "gpt-realtime-mini"; }

  // Exact OpenAI credit for this call, written before finalize prices it.
  async saveUsage() {
    if (this.provider !== "openai") return;
    const model = this.realtimeModel();
    const avg = this.latencies.length ? Math.round(this.latencies.reduce((a, b) => a + b, 0) / this.latencies.length) : null;
    let usd, detail;
    if (this.usage && this.usage.responses) { usd = pricing.costFromUsage(this.usage, model); detail = { ...this.usage, model, source: "usage" }; }
    else {
      const secs = this.call.answered_at ? Math.max(0, (Date.now() - new Date(this.call.answered_at)) / 1000) : 0;
      usd = pricing.costFromDuration(secs, model); detail = { model, source: "duration" };
    }
    const u = this.usage || pricing.EMPTY();
    await this.d.tel.calls.update(this.call.school_id, this.call.id, {
      openai_cost_usd: usd, input_tokens: u.input_tokens, output_tokens: u.output_tokens, cached_tokens: u.cached_tokens, avg_latency_ms: avg, usage_detail: detail,
    }).catch((e) => log.warn("phone_usage_save_failed", { cid: this.id, code: e && (e.code || e.name) }));
  }

  // ---------- SIP (OpenAI direct) ----------
  async startSip() {
    this.provider = "openai"; this.sip = true;
    this.voice = this.settings.openaiVoice;
    const cfg = this.sessionConfig().session;
    if (!this.accepted) { await this.o.control.accept(cfg); this.accepted = true; }
    if (!this.up) {
      const ws = await this.o.sideband();
      await new Promise((res, rej) => { if (ws.readyState === 1) return res(); ws.once("open", res); ws.once("error", rej); });
      this.up = ws;
      ws.on("message", (d) => this.onUpstream(d));
      ws.on("close", () => { if (this.state !== "ended") this.close("call_ended"); });
      ws.on("error", () => {});
    } else {
      this.send({ type: "session.update", session: { type: "realtime", instructions: this.instructions, tools: this.tools() } });
    }
    this.state = "live";
    this.send({ type: "response.create", response: { instructions: this.openingLine() } });
    await this.d.tel.calls.update(this.call.school_id, this.call.id, { provider: "openai", status: "in_progress", answered_at: this.call.answered_at || new Date().toISOString(), agent_id: this.agent.id, agent_name: this.agent.name });
    this.call.answered_at = this.call.answered_at || new Date().toISOString();
  }
}

module.exports = { PhoneCall, phoneBlock };
