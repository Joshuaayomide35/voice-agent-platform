"use strict";
// Phase 3 telephony: carrier webhooks, the live audio socket, outbound calls,
// the campaign worker and the admin API for numbers, calls and campaigns.
//
// Routes (carrier side, verified by carrier signature + our own signed ids):
//   POST /twilio/voice            inbound call to one of our numbers
//   POST /twilio/outbound         an outbound call was answered (or hit voicemail)
//   POST /twilio/status           call status changes (ringing, completed, no-answer...)
//   POST /twilio/dial-result      result of a transfer to a person
//   WS   /twilio/stream           live audio (Twilio Media Streams)
//   POST /openai/sip              OpenAI "realtime.call.incoming" (SIP direct mode)
const crypto = require("crypto");
const { requireFeature } = require("../features");
const { settingsOf, deliverAgentWebhook } = require("../agent-settings");
const WebSocket = require("ws");
const log = require("../../log");
const { telephonyStore, isUuid } = require("./store");
const { createCarriers } = require("./carriers");
const { createTwilio } = require("./carriers/twilio");
const { routeInbound, afterHoursLine } = require("./routing");
const { PhoneCall } = require("./phone-call");
const { finalizeCall, createCallSummarizer, rates } = require("./finalize");
const { campaignWindow } = require("./hours");
const { readContacts, toE164 } = require("./contacts-import");

const E164 = /^\+[1-9]\d{6,14}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const RESULTS = ["no_answer", "busy", "failed", "voicemail"];

function bad(status, ...problems) { return Object.assign(new Error("bad_request"), { status, problems }); }
const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const e164 = (v) => str(v, 24).replace(/[\s().-]/g, "");

function readForm(req, max = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > max) { reject(bad(413, "Too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { const raw = Buffer.concat(chunks).toString("utf8"); resolve({ raw, params: Object.fromEntries(new URLSearchParams(raw)) }); });
    req.on("error", reject);
  });
}
function readRaw(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > max) { reject(bad(413, "File too large. The limit is " + Math.round(max / 1048576) + " MB.")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function createTelephony({ env, store, runtime, config, openUpstream, providers, voices, kbFallback, fetchImpl = globalThis.fetch, carriers, summarizeCall, rateTable, now = () => new Date(), crm, events, secrets, onFinalized, twilioAccount = null }) {
  const tel = telephonyStore((t, p) => store.pool.query(t, p), store.pool);
  // Carrier credentials: environment / Key Vault, or a school's own (encrypted) account.
  // The account connected in Platform > Telephony comes first, then Key Vault / server settings.
  carriers = carriers || createCarriers({ env: process.env, fetchImpl, lookup: (name) => {
    if (twilioAccount && /^TWILIO_(ACCOUNT_SID|AUTH_TOKEN)$/.test(name)) return twilioAccount.peek(name);   // the one platform account, "" when disconnected
    const v = secrets ? secrets.peek(name) : "";
    return v || undefined;
  } });
  let twLoaded = false;
  const warm = async () => {
    if (twilioAccount && !twLoaded) { await twilioAccount.load().catch(() => {}); twLoaded = true; }
    if (secrets) await secrets.load().catch(() => {});
  };
  const summarize = summarizeCall !== undefined ? summarizeCall : createCallSummarizer({ env, fetchImpl });
  const secret = process.env.TELEPHONY_SECRET || crypto.randomBytes(32).toString("hex");
  if (!process.env.TELEPHONY_SECRET) log.info("telephony_secret_generated", { note: "set TELEPHONY_SECRET when running more than one server" });
  const sign = (data) => crypto.createHmac("sha256", secret).update(String(data)).digest("base64url").slice(0, 32);
  const signed = (data, sig) => { const a = Buffer.from(sign(data)), b = Buffer.from(String(sig || "")); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  const live = new Set();
  const finalizing = new Map();

  const configuredBase = String(process.env.TELEPHONY_PUBLIC_URL || "").replace(/\/$/, "");
  const baseOf = (req) => configuredBase || ((req && req.headers["x-forwarded-proto"] ? String(req.headers["x-forwarded-proto"]).split(",")[0] : "https") + "://" + (req ? req.headers.host : "localhost"));
  const wsBase = (base) => base.replace(/^http/, "ws");

  // ---------- call end ----------
  async function finalize(call, { status, endReason, endedAt } = {}) {
    // Browser test calls: summary, cost and usage, but no school events or agent webhooks.
    const quiet = call.channel === "web" && call.is_test;
    if (finalizing.has(call.id)) return finalizing.get(call.id);
    const p = (async () => {
      // The agent's post-call extraction fields (Global settings).
      const agentRow = call.agent_id ? await store.agents.get(call.school_id, call.agent_id).catch(() => null) : null;
      const fields = agentRow ? settingsOf(agentRow).extraction : [];
      const done = await finalizeCall({ tel, schoolId: call.school_id, callId: call.id, status, endReason, endedAt: endedAt || now(), summarizeCall: summarize, rateTable, fields });
      if (done && done.contact_id) await settleContact(done).catch((e) => log.warn("contact_settle_failed", { code: e.code || e.name }));
      if (done && events && !quiet) {
        const pub = publicCall(done);
        await events.emit(done.school_id, "call.ended", { call: pub });
        if (done.needs_attention) await events.emit(done.school_id, "needs_attention", { call: pub });
      }
      if (done && agentRow && !quiet) {
        const pub = publicCall(done);
        deliverAgentWebhook({ fetchImpl, agent: agentRow, schoolId: done.school_id, event: "call.ended", data: { call: { ...pub, extracted: done.extracted || null } } }).catch(() => {});
        if (done.needs_attention) deliverAgentWebhook({ fetchImpl, agent: agentRow, schoolId: done.school_id, event: "needs_attention", data: { call: pub } }).catch(() => {});
      }
      // Phase 5: usage roll-up and email alerts (never block the call end).
      if (done && onFinalized) await Promise.resolve(onFinalized(done)).catch((e) => log.warn("after_call_failed", { code: e.code || e.name }));
      return done;
    })();
    finalizing.set(call.id, p);
    try { return await p; } finally { setTimeout(() => finalizing.delete(call.id), 60000).unref?.(); }
  }

  // The call as API users and webhooks see it.
  function publicCall(c) {
    return { id: c.id, direction: c.direction, channel: c.channel, from: c.from_number, to: c.to_number, agent_id: c.agent_id, agent_name: c.agent_name, caller_name: c.caller_name || null,
      campaign_id: c.campaign_id, contact_id: c.contact_id, status: c.status, end_reason: c.end_reason, outcome: c.outcome, summary: c.summary, mood: c.mood,
      needs_attention: c.needs_attention, callback_requested: c.callback_requested, after_hours: c.after_hours, duration_sec: c.duration_sec, cost_cents: c.cost_cents,
      created_at: c.created_at, answered_at: c.answered_at, ended_at: c.ended_at };
  }

  // Campaign contact after its call: done, retry later, or give up.
  async function settleContact(call) {
    const c = await tel.campaigns.contact(call.school_id, call.contact_id);
    if (!c || c.status !== "calling") return;
    const camp = await tel.campaigns.get(call.school_id, c.campaign_id);
    const result = call.status === "completed" && call.answered_at ? "answered" : call.status === "completed" ? "no_answer" : call.status;
    let patch;
    if (result === "answered") patch = { status: "done", last_result: call.outcome || "answered" };
    else if (camp && (camp.retry_on || []).includes(result) && c.attempts < camp.max_attempts) patch = { status: "retry", last_result: result, next_attempt_at: new Date(now().getTime() + camp.retry_minutes * 60000).toISOString() };
    else patch = { status: "failed", last_result: result };
    await tel.campaigns.setContact(call.school_id, c.id, { ...patch, last_call_id: call.id, locked_at: null });
    if (camp) await tel.campaigns.finishIfDone(call.school_id, camp.id);
  }

  // ---------- outbound ----------
  async function placeCall({ schoolId, agent, number, to, campaign, contact, user, isTest, base }) {
    await warm();
    if (!isTest) {   // prepaid minutes used up: no new calls (test calls from the editor are free)
      const sch = await store.school.get(schoolId);
      if (sch && sch.minutes_enabled && Number(sch.minutes_balance) <= 0) throw bad(402, "This school has no call minutes left. The platform admin can add more in Schools.");
    }
    const carrier = carriers.get(number.carrier);
    if (!carrier.configured(number.credential_ref)) throw bad(503, "Phone calls are not set up yet: add the Twilio account details (" + number.credential_ref + "_ACCOUNT_SID and " + number.credential_ref + "_AUTH_TOKEN) to Key Vault or the server settings.");
    base = base || configuredBase;
    if (!base) throw bad(503, "Set TELEPHONY_PUBLIC_URL so the carrier can reach this server.");
    const call = await tel.calls.create(schoolId, { direction: "outbound", from_number: number.e164, to_number: to, agent_id: agent.id, agent_name: agent.name, phone_number_id: number.id, carrier: carrier.name,
      campaign_id: campaign ? campaign.id : null, contact_id: contact ? contact.id : null, is_test: !!isTest, created_by: user ? user.id : null });
    const q = "?call=" + call.id + "&sig=" + sign(call.id + ":out");
    try {
      const dialTo = number.source === "sip" && number.sip_uri ? "sip:" + to + "@" + String(number.sip_uri).replace(/^sips?:/, "").replace(/^[^@]*@/, "") : to;
      const callerId = number.source === "forwarded" && number.caller_id_status === "verified" && number.caller_id_e164 ? number.caller_id_e164 : number.e164;
      const r = await carrier.createCall(number.credential_ref, { to: dialTo, from: callerId, answerUrl: base + "/twilio/outbound" + q, statusUrl: base + "/twilio/status" + q, detectMachine: !!campaign && settingsOf(agent).call.voicemail_detection });
      return tel.calls.update(schoolId, call.id, { carrier_call_sid: r.callSid, status: r.status === "queued" ? "queued" : r.status });
    } catch (e) {
      await tel.calls.update(schoolId, call.id, { status: "failed", end_reason: "carrier_error" });
      await tel.calls.addAction(schoolId, call.id, { kind: "tool", name: "dial", input: { to }, output: { error: String(e.message).slice(0, 200) }, ok: false });
      await finalize(await tel.calls.get(schoolId, call.id), { status: "failed", endReason: "carrier_error" });
      throw e.status ? e : bad(502, "The carrier could not place the call: " + e.message);
    }
  }

  // ---------- campaign worker (database job queue) ----------
  async function tick() {
    await tel.campaigns.releaseStale(15);
    let placed = 0;
    for (const c of await tel.campaigns.active()) {
      try {
        const school = await store.school.get(c.school_id);
        if (!school || school.status !== "active") continue;   // the platform admin may run a campaign for a school whose switch is off
        if (school.minutes_enabled && Number(school.minutes_balance) <= 0) continue;   // no minutes left: the campaign waits until more are added
        if (!campaignWindow(c, school.timezone, now()).ok) continue;
        const agent = c.agent_id && await store.agents.get(c.school_id, c.agent_id);
        const number = c.phone_number_id && await tel.numbers.get(c.school_id, c.phone_number_id);
        if (!agent || agent.status !== "active" || !number || number.status !== "active") continue;
        const slots = c.max_concurrent - await tel.campaigns.calling(c.school_id, c.id);
        for (const contact of await tel.campaigns.claim(c.school_id, c.id, slots, now())) {
          try { await placeCall({ schoolId: c.school_id, agent, number, to: contact.phone, campaign: c, contact }); placed++; }
          catch (e) { log.warn("campaign_call_failed", { campaign: c.id, code: e.code || e.status }); }
        }
      } catch (e) { log.warn("campaign_tick_failed", { campaign: c.id, code: e.code || e.name }); }
    }
    return placed;
  }
  let workerTimer = null;
  function startWorker(everyMs = 15000) {
    if (workerTimer) return;
    workerTimer = setInterval(() => tick().catch((e) => log.warn("campaign_worker_error", { code: e.code || e.name })), everyMs);
    workerTimer.unref();
    log.info("campaign_worker_on", { everyMs });
  }
  function stopWorker() { clearInterval(workerTimer); workerTimer = null; }

  // ---------- carrier webhooks ----------
  async function verifyCarrier(req, form, ref) {
    await warm();
    const carrier = carriers.get("twilio");
    const url = baseOf(req) + req.url;
    return carrier.verify({ ref: ref || "TWILIO", url, params: form.params, header: req.headers["x-twilio-signature"] });
  }
  const xmlOut = (res, body) => { res.writeHead(200, { "Content-Type": "text/xml; charset=utf-8", "Cache-Control": "no-store" }); res.end(body); };
  const deny = (res) => { res.writeHead(403, { "Content-Type": "text/plain" }); res.end("Forbidden"); };

  function streamFor(base, call, mode, extra = {}) {
    const carrier = carriers.get(call.carrier || "twilio");
    return carrier.streamTwiml({ url: wsBase(base) + "/twilio/stream", params: { call: call.id, mode, sig: sign(call.id + ":" + mode), ...extra } });
  }

  async function inbound(req, res) {
    const form = await readForm(req);
    const twilio = carriers.get("twilio");
    const info = twilio.inbound(form.params);
    const number = await tel.numbers.byE164(info.to);
    if (!(await verifyCarrier(req, form, number ? number.credential_ref : "TWILIO"))) return deny(res);
    const r = await routeInbound({ store, tel, to: info.to, now: now() });
    if (!r.ok) {
      log.info("inbound_rejected", { reason: r.reason });
      return xmlOut(res, twilio.sayTwiml("Sorry, this number is not available right now. Goodbye."));
    }
    const existing = await tel.calls.bySid("twilio", info.callSid);
    const call = existing || await tel.calls.create(r.number.school_id, { direction: "inbound", from_number: info.from, to_number: info.to, agent_id: r.agent.id, agent_name: r.agent.name,
      phone_number_id: r.number.id, carrier: "twilio", carrier_call_sid: info.callSid, status: "ringing", after_hours: !r.open });
    if (r.mode === "closed") {
      await tel.calls.addAction(call.school_id, call.id, { kind: "after_hours", name: "closed", input: {}, output: { said: afterHoursLine(r.agent, r.school) } });
      await tel.calls.update(call.school_id, call.id, { status: "completed", end_reason: "after_hours" });
      finalize(call, { status: "completed", endReason: "after_hours" }).catch(() => {});
      return xmlOut(res, twilio.sayTwiml(afterHoursLine(r.agent, r.school)));
    }
    if (r.mode === "after_hours") await tel.calls.addAction(call.school_id, call.id, { kind: "after_hours", name: "take_message", input: {}, output: {} });
    if (r.number.audio_path === "sip_openai" && process.env.OPENAI_SIP_PROJECT_ID) {
      return xmlOut(res, twilio.sipTwiml({ uri: "sip:" + process.env.OPENAI_SIP_PROJECT_ID + "@sip.api.openai.com;transport=tls?X-Platform-Call=" + call.id + "&X-Platform-Mode=" + r.mode }));
    }
    return xmlOut(res, streamFor(baseOf(req), call, r.mode));
  }

  async function outboundAnswer(req, res, u) {
    const form = await readForm(req);
    const call = await tel.calls.byId(u.searchParams.get("call"));
    if (!call || !signed(call.id + ":out", u.searchParams.get("sig"))) return deny(res);
    const number = call.phone_number_id && await tel.numbers.get(call.school_id, call.phone_number_id);
    if (!(await verifyCarrier(req, form, number ? number.credential_ref : "TWILIO"))) return deny(res);
    const twilio = carriers.get(call.carrier || "twilio");
    const st = twilio.status(form.params);
    if (st.machine) {
      const camp = call.campaign_id && await tel.campaigns.get(call.school_id, call.campaign_id);
      const agent = call.agent_id && await store.agents.get(call.school_id, call.agent_id);
      const school = await store.school.get(call.school_id);
      const leave = camp && camp.voicemail_action === "leave_message" && agent && agent.voicemail_message;
      const text = leave ? require("./routing").fillSchool(agent.voicemail_message, school) : "";
      await tel.calls.addAction(call.school_id, call.id, { kind: "voicemail", name: leave ? "left_message" : "hung_up", input: { answered_by: st.answeredBy }, output: leave ? { said: text } : {} });
      await tel.calls.update(call.school_id, call.id, { status: "voicemail", end_reason: "voicemail" });
      return xmlOut(res, leave ? twilio.sayTwiml(text) : twilio.hangupTwiml());
    }
    await tel.calls.update(call.school_id, call.id, { status: "in_progress", answered_at: now().toISOString() });
    return xmlOut(res, streamFor(baseOf(req), call, "normal"));
  }

  async function statusHook(req, res, u) {
    const form = await readForm(req);
    const twilio = carriers.get("twilio");
    const st = twilio.status(form.params);
    let call = null;
    const id = u.searchParams.get("call");
    if (id) { call = await tel.calls.byId(id); if (!call || !signed(call.id + ":out", u.searchParams.get("sig"))) return deny(res); }
    else call = await tel.calls.bySid("twilio", st.callSid);
    if (!call) { res.writeHead(204); return res.end(); }
    const number = call.phone_number_id && await tel.numbers.get(call.school_id, call.phone_number_id);
    if (!(await verifyCarrier(req, form, number ? number.credential_ref : "TWILIO"))) return deny(res);
    if (!call.carrier_call_sid && st.callSid) await tel.calls.update(call.school_id, call.id, { carrier_call_sid: st.callSid });
    const terminal = ["completed", "no_answer", "busy", "failed", "canceled"].includes(st.status);
    if (terminal) {
      const status = call.status === "voicemail" ? "voicemail" : st.status === "completed" && !call.answered_at && call.direction === "outbound" ? "no_answer" : st.status;
      await finalize(call, { status, endReason: call.end_reason || (status === "completed" ? "hangup" : status) });
    } else if (["ringing", "in_progress"].includes(st.status) && !["in_progress", "transferring", "voicemail"].includes(call.status)) {
      await tel.calls.update(call.school_id, call.id, { status: st.status });
    }
    res.writeHead(204); res.end();
  }

  async function dialResult(req, res, u) {
    const form = await readForm(req);
    const call = await tel.calls.byId(u.searchParams.get("call"));
    if (!call || !signed(call.id + ":dial", u.searchParams.get("sig"))) return deny(res);
    const number = call.phone_number_id && await tel.numbers.get(call.school_id, call.phone_number_id);
    if (!(await verifyCarrier(req, form, number ? number.credential_ref : "TWILIO"))) return deny(res);
    const twilio = carriers.get(call.carrier || "twilio");
    return xmlOut(res, await afterDial(call, twilio.dialResult(form.params), u.searchParams.get("agent"), baseOf(req)));
  }

  // Result of verifying a school's own number as caller ID.
  async function callerIdHook(req, res, u) {
    const form = await readForm(req);
    const id = u.searchParams.get("number"), sid = u.searchParams.get("school");
    if (!isUuid(id) || !isUuid(sid) || !signed(sid + ":" + id + ":cid", u.searchParams.get("sig"))) return deny(res);
    if (!(await verifyCarrier(req, form, "TWILIO"))) return deny(res);
    const ok = form.params.VerificationStatus === "success";
    await tel.numbers.update(sid, id, { caller_id_status: ok ? "verified" : "none" });
    res.writeHead(204); res.end();
  }

  // Shared by the webhook and tests: the person answered, or not.
  async function afterDial(call, d, agentId, base) {
    const twilio = carriers.get(call.carrier || "twilio");
    if (d.answered) {
      await tel.calls.addAction(call.school_id, call.id, { kind: "transfer_human", name: "answered", input: {}, output: { seconds: d.duration, status: d.status } });
      await tel.calls.update(call.school_id, call.id, { status: "in_progress", end_reason: "transferred" });
      return twilio.hangupTwiml();
    }
    await tel.calls.addAction(call.school_id, call.id, { kind: "transfer_human", name: "not_answered", input: {}, output: { status: d.status || "no-answer" }, ok: false });
    await tel.calls.update(call.school_id, call.id, { status: "in_progress", needs_attention: true, callback_requested: true });
    await tel.calls.addMessage(call.school_id, call.id, { role: "system", content: "Transfer to a person was not answered (" + (d.status || "no-answer") + "). The agent took over to take a message." });
    return streamFor(base, call, "missed_transfer", agentId && isUuid(agentId) ? { agent: agentId } : {});
  }

  // ---------- live audio socket ----------
  const wss = new WebSocket.Server({ noServer: true, maxPayload: 256 * 1024 });
  function handleUpgrade(req, socket, head) {
    wss.handleUpgrade(req, socket, head, (ws) => onStream(ws));
  }
  function onStream(ws) {
    const carrier = carriers.get("twilio");
    let pc = null; const early = [];
    const t = setTimeout(() => { if (!pc) ws.close(); }, 10000);
    ws.on("message", async (raw) => {
      const m = carrier.media.parse(raw);
      if (m.kind === "media") { if (pc) pc.onCarrierAudio(m.audio); return; }
      if (m.kind === "stop") { if (pc && !pc.transferring) pc.close("caller_hangup"); return; }
      if (m.kind !== "start" || pc || early.length) return;
      early.push(1);
      try {
        const p = m.params || {};
        const mode = ["normal", "after_hours", "missed_transfer"].includes(p.mode) ? p.mode : "normal";
        const call = await tel.calls.byId(p.call);
        if (!call || !signed(call.id + ":" + mode, p.sig)) { ws.close(); return; }
        pc = await startCall({ call, mode, agentId: p.agent, transport: "relay", ws, streamSid: m.streamSid });
        clearTimeout(t);
      } catch (e) {
        log.warn("stream_start_failed", { code: e.code || e.message });
        try { ws.close(); } catch (_) {}
      }
    });
    ws.on("close", () => { clearTimeout(t); if (pc && pc.state !== "ended" && !pc.transferring) pc.close("caller_hangup"); });
    ws.on("error", () => {});
  }

  async function startCall({ call, mode, agentId, transport, ws, streamSid, control, sideband }) {
    const school = await store.school.get(call.school_id);
    const id = mode === "missed_transfer" && isUuid(agentId) ? agentId : call.agent_id;
    const agent = id && await store.agents.get(call.school_id, id);
    if (!school || !agent) throw new Error("call setup: school or agent missing");
    const number = call.phone_number_id && await tel.numbers.get(call.school_id, call.phone_number_id);
    const contact = call.contact_id && await tel.campaigns.contact(call.school_id, call.contact_id);
    const carrier = carriers.get(call.carrier || "twilio");
    const pc = new PhoneCall({ transport, ws, streamSid, control, sideband, mode, call, number, school, agent, contact }, {
      tel, store, runtime, openUpstream, providers, voices, config, carrier, ref: number ? number.credential_ref : "TWILIO",
      publicUrl: configuredBase || lastBase, sign, fetchImpl, kbFallback, crm, events,
      finalize: (c, o) => finalize(c, o), onEnd: (x) => live.delete(x),
    });
    live.add(pc);
    await pc.start();
    return pc;
  }
  let lastBase = configuredBase;

  // ---------- OpenAI SIP direct ----------
  function verifyOpenAiWebhook(req, raw) {
    const s = process.env.OPENAI_WEBHOOK_SECRET || "";
    if (!s) return false;
    const id = req.headers["webhook-id"], ts = req.headers["webhook-timestamp"], sig = String(req.headers["webhook-signature"] || "");
    if (!id || !ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
    const key = Buffer.from(s.replace(/^whsec_/, ""), "base64");
    const want = crypto.createHmac("sha256", key).update(id + "." + ts + "." + raw).digest("base64");
    return sig.split(" ").some((part) => { const v = part.split(",")[1] || ""; return v.length === want.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(want)); });
  }
  async function openaiSip(req, res) {
    const raw = (await readRaw(req, 256 * 1024)).toString("utf8");
    if (!verifyOpenAiWebhook(req, raw)) return deny(res);
    let ev; try { ev = JSON.parse(raw); } catch (_) { res.writeHead(400); return res.end(); }
    res.writeHead(200); res.end();
    if (ev.type !== "realtime.call.incoming") return;
    const sipCall = ev.data && ev.data.call_id;
    const headers = Object.fromEntries(((ev.data && ev.data.sip_headers) || []).map((h) => [String(h.name).toLowerCase(), h.value]));
    const call = await tel.calls.byId(headers["x-platform-call"]);
    if (!call || !sipCall) return log.warn("sip_call_unknown");
    const mode = ["normal", "after_hours"].includes(headers["x-platform-mode"]) ? headers["x-platform-mode"] : "normal";
    const api = (path, body) => fetchImpl("https://api.openai.com/v1/realtime/calls/" + encodeURIComponent(sipCall) + path, { method: "POST", headers: { Authorization: "Bearer " + env.openaiKey, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
      .then((r) => { if (!r.ok) throw new Error("openai " + path + " " + r.status); });
    const control = {
      accept: (session) => api("/accept", { ...session, model: process.env.OPENAI_SIP_MODEL || "gpt-realtime" }),
      refer: (to) => api("/refer", { target_uri: "tel:" + to }),
      hangup: () => api("/hangup"),
    };
    const sideband = async () => new WebSocket("wss://api.openai.com/v1/realtime?call_id=" + encodeURIComponent(sipCall), { headers: { Authorization: "Bearer " + env.openaiKey } });
    startCall({ call, mode, transport: "sip", control, sideband }).catch((e) => log.warn("sip_start_failed", { code: e.message }));
  }

  // ---------- HTTP entry ----------
  function handle(req, res) {
    const u = new URL(req.url || "/", "http://x");
    const p = u.pathname;
    if (!p.startsWith("/twilio/") && p !== "/openai/sip") return false;
    if (req.method !== "POST") { res.writeHead(405); res.end(); return true; }
    lastBase = baseOf(req);
    const run = p === "/twilio/voice" ? inbound(req, res)
      : p === "/twilio/outbound" ? outboundAnswer(req, res, u)
      : p === "/twilio/status" ? statusHook(req, res, u)
      : p === "/twilio/dial-result" ? dialResult(req, res, u)
      : p === "/twilio/caller-id" ? callerIdHook(req, res, u)
      : p === "/openai/sip" ? openaiSip(req, res)
      : null;
    if (!run) { res.writeHead(404); res.end(); return true; }
    run.catch((e) => {
      log.error("telephony_webhook_error", { path: p, msg: String(e && e.message).slice(0, 160) });
      if (!res.headersSent) { res.writeHead(500, { "Content-Type": "text/xml" }); res.end(carriers.get("twilio").sayTwiml("Sorry, something went wrong. Please call again later.")); }
    });
    return true;
  }

  // ---------- admin API (/platform/api/schools/:sid/{phone-numbers,calls,campaigns}) ----------
  function campaignInput(b, partial) {
    const o = {};
    const has = (k) => b[k] !== undefined;
    if (!partial || has("name")) { o.name = str(b.name, 120); if (!o.name) throw bad(400, "Give the campaign a name."); }
    if (has("agent_id")) o.agent_id = b.agent_id || null;
    if (has("phone_number_id")) o.phone_number_id = b.phone_number_id || null;
    if (has("schedule")) {
      const s = b.schedule || {}; const out = {};
      if (s.start_date) { if (!DATE.test(s.start_date)) throw bad(400, "Start date is not valid."); out.start_date = s.start_date; }
      if (s.end_date) { if (!DATE.test(s.end_date)) throw bad(400, "End date is not valid."); out.end_date = s.end_date; }
      if (out.start_date && out.end_date && out.end_date < out.start_date) throw bad(400, "The end date is before the start date.");
      if (Array.isArray(s.days)) out.days = s.days.filter((d) => DAYS.includes(d));
      if (s.window_start || s.window_end) {
        if (!HHMM.test(s.window_start || "") || !HHMM.test(s.window_end || "") || s.window_start >= s.window_end) throw bad(400, "Calling hours: the start must be before the end.");
        out.window_start = s.window_start; out.window_end = s.window_end;
      }
      o.schedule = out;
    }
    if (has("quiet_hours")) {
      const q = b.quiet_hours || {};
      if (q.start || q.end) { if (!HHMM.test(q.start || "") || !HHMM.test(q.end || "") || q.start === q.end) throw bad(400, "Quiet hours need a start and an end time."); o.quiet_hours = { start: q.start, end: q.end }; }
      else o.quiet_hours = {};
    }
    if (has("max_attempts")) { o.max_attempts = Math.round(Number(b.max_attempts)); if (!(o.max_attempts >= 1 && o.max_attempts <= 10)) throw bad(400, "Attempts must be 1 to 10."); }
    if (has("retry_minutes")) { o.retry_minutes = Math.round(Number(b.retry_minutes)); if (!(o.retry_minutes >= 5 && o.retry_minutes <= 10080)) throw bad(400, "Wait between attempts must be 5 minutes to 7 days."); }
    if (has("retry_on")) o.retry_on = (Array.isArray(b.retry_on) ? b.retry_on : []).filter((x) => RESULTS.includes(x));
    if (has("voicemail_action")) { if (!["hangup", "leave_message"].includes(b.voicemail_action)) throw bad(400, "Pick what to do on voicemail."); o.voicemail_action = b.voicemail_action; }
    if (has("max_concurrent")) { o.max_concurrent = Math.round(Number(b.max_concurrent)); if (!(o.max_concurrent >= 1 && o.max_concurrent <= 20)) throw bad(400, "Calls at the same time must be 1 to 20."); }
    if (!partial) o.kind = b.kind === "auto" ? "auto" : "standard";   // the type is set when the campaign is made
    if (has("enroll")) o.enroll = enrollInput(b.enroll);
    return o;
  }
  // Auto-enroll rules: which finished calls add the caller to the campaign, and how long to wait first.
  const ENROLL_RULES = ["callback_requested", "after_hours", "needs_attention", "missed", "all_callers"];
  function enrollInput(e) {
    const src = e && typeof e === "object" ? e : {};
    const rules = {};
    for (const k of ENROLL_RULES) rules[k] = !!(src.rules && src.rules[k]);
    const delay = Math.round(Number(src.delay_minutes == null ? 5 : src.delay_minutes));
    if (!(delay >= 0 && delay <= 10080)) throw bad(400, "Wait before calling must be 0 minutes to 7 days.");
    return { rules, delay_minutes: delay };
  }
  // After every finished inbound call: add the caller to the school's active auto-enroll campaigns
  // whose rules match. Each number is added once per campaign. Never throws.
  async function autoEnroll(call) {
    try {
      if (!call || call.is_test || call.direction !== "inbound" || !/^\+[1-9]\d{6,14}$/.test(call.from_number || "")) return 0;
      const list = (await tel.campaigns.active()).filter((c) => c.school_id === call.school_id && c.kind === "auto");
      let n = 0;
      for (const c of list) {
        const r = (c.enroll && c.enroll.rules) || {};
        const missed = (call.duration_sec || 0) < 15 || ["no_answer", "failed", "busy"].includes(call.status);
        const why = r.all_callers ? "called the school" : r.callback_requested && call.callback_requested ? "asked for a callback"
          : r.after_hours && call.after_hours ? "called after hours" : r.needs_attention && call.needs_attention ? "call needs attention"
          : r.missed && missed ? "missed or very short call" : null;
        if (!why) continue;
        const at = new Date(now().getTime() + Number((c.enroll && c.enroll.delay_minutes) || 0) * 60000);
        const a = await tel.campaigns.addContacts(call.school_id, c.id, [{ phone: call.from_number, name: call.caller_name || "", at,
          variables: { reason: why, from_call: call.id, ...(call.summary ? { last_call_summary: String(call.summary).slice(0, 300) } : {}) } }]);
        n += a.added;
      }
      return n;
    } catch (e) { log.warn("auto_enroll_failed", { code: e.code || e.name }); return 0; }
  }
  async function checkRefs(sid, o) {
    if (o.agent_id) { const a = await store.agents.get(sid, o.agent_id); if (!a) throw bad(400, "That agent is not in this school."); if (["in_app_assistant", "student_assistant"].includes(a.type)) throw bad(400, "Chat assistants can't take phone calls."); }
    if (o.phone_number_id && !(await tel.numbers.get(sid, o.phone_number_id))) throw bad(400, "That number is not in this school.");
  }

  async function school(req, res, sid, parts, ctx, actor, audit, { send, readBody }) {
    const m = req.method;
    const [sub, id, more] = parts;
    const u = new URL(req.url || "/", "http://x");
    if (!["phone-numbers", "calls", "campaigns"].includes(sub)) return null;
    const sch = await store.school.get(sid);
    if (!sch) return send(res, 404, { error: "not_found" });
    const twilio = carriers.get("twilio");
    lastBase = configuredBase || lastBase;

    // ----- phone numbers -----
    if (sub === "phone-numbers") {
      if (m !== "GET") requireFeature(sch, "phone_calls", ctx);   // adding, buying or changing numbers needs phone calls on
      if (!id && m === "GET") await warm();
      if (!id && m === "GET") return send(res, 200, { numbers: await tel.numbers.list(sid), carrierReady: twilio.configured("TWILIO"), webhookUrl: (configuredBase || baseOf(req)) + "/twilio/voice", phoneCallsOn: !!sch.features.phone_calls });
      if (id === "carrier" && m === "GET") {
        const ref = /^[A-Z][A-Z0-9_]{0,40}$/.test(u.searchParams.get("ref") || "") ? u.searchParams.get("ref") : "TWILIO";
        if (!twilio.configured(ref)) return send(res, 200, { numbers: [], configured: false });
        return send(res, 200, { numbers: await twilio.listNumbers(ref), configured: true });
      }
      const base = configuredBase || baseOf(req);
      const addNumber = async (n, extra = {}) => {
        await checkRefs(sid, { agent_id: n.agent_id });
        let row;
        try { row = await tel.numbers.create(sid, n); } catch (e) { if (e.code === "23505") throw bad(409, "This number is already added (here or in another school)."); throw e; }
        if (Object.keys(extra).length) row = await tel.numbers.update(sid, row.id, extra);
        return row;
      };
      // (1) Buy from the platform's Twilio account
      if (id === "available" && m === "GET") {
        await warm();
        if (!twilio.configured("TWILIO")) return send(res, 200, { numbers: [], configured: false });
        return send(res, 200, { configured: true, numbers: await twilio.searchAvailable("TWILIO", { country: (u.searchParams.get("country") || "US").toUpperCase(), areaCode: u.searchParams.get("area_code"), contains: u.searchParams.get("contains"), type: u.searchParams.get("type") || "Local" }) });
      }
      if (id === "buy" && m === "POST") {
        const b = await readBody(req);
        const num = e164(b.e164);
        if (!E164.test(num)) throw bad(400, "Pick a number to buy.");
        if (b.confirm !== true) throw bad(400, "Confirm the purchase: the number is billed monthly to the platform's Twilio account.");
        await warm();
        const bought = await twilio.buyNumber("TWILIO", { e164: num, voiceUrl: base + "/twilio/voice", statusUrl: base + "/twilio/status", label: str(b.label, 60) || sch.name });
        const row = await addNumber({ e164: bought.e164, label: str(b.label, 80), carrier: "twilio", carrier_sid: bought.sid, credential_ref: "TWILIO", agent_id: b.agent_id || null }, { source: "platform" });
        await audit("phone_number.bought", "phone_number", row.id, null, { e164: row.e164 });
        return send(res, 201, { number: row, connected: true });
      }
      // (2) Forward the school's existing number to one of the platform's numbers
      if (id === "forward" && m === "POST") {
        const b = await readBody(req);
        const from = e164(b.forward_from);
        if (!E164.test(from)) throw bad(400, "Enter your existing number in international format, like +15551234567.");
        const target = e164(b.e164);
        if (!E164.test(target)) throw bad(400, "Pick the platform number your calls will be forwarded to.");
        const row = await addNumber({ e164: target, label: str(b.label, 80) || "Forwarded from " + from, carrier: "twilio", carrier_sid: str(b.carrier_sid, 64) || null, credential_ref: "TWILIO", agent_id: b.agent_id || null }, { source: "forwarded", forward_from: from, caller_id_e164: from, caller_id_status: "none" });
        await warm();
        let connected = false;
        if (row.carrier_sid && twilio.configured("TWILIO")) { try { await twilio.pointNumber("TWILIO", row.carrier_sid, { voiceUrl: base + "/twilio/voice", statusUrl: base + "/twilio/status" }); connected = true; } catch (_) {} }
        await audit("phone_number.forward_added", "phone_number", row.id, null, { e164: row.e164, forward_from: from });
        return send(res, 201, { number: row, connected });
      }
      // (3) The school's own Twilio account, or its SIP trunk
      if (id === "import" && m === "POST") {
        const b = await readBody(req);
        if (b.kind === "sip") {
          const num = e164(b.e164);
          if (!E164.test(num)) throw bad(400, "Enter the number in international format.");
          const uri = str(b.sip_uri, 200);
          if (!/^sips?:[A-Za-z0-9._+%-]*@?[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:\d+)?(;[A-Za-z0-9=._-]+)*$/.test(uri)) throw bad(400, "Enter the SIP trunk address, like sip:trunk.example.com or sips:pbx.example.com:5061.");
          const row = await addNumber({ e164: num, label: str(b.label, 80), carrier: "twilio", credential_ref: "TWILIO", agent_id: b.agent_id || null }, { source: "sip", sip_uri: uri });
          await audit("phone_number.sip_added", "phone_number", row.id, null, { e164: row.e164 });
          return send(res, 201, { number: row, inboundUrl: base + "/twilio/voice" });
        }
        const accountSid = str(b.account_sid, 64), authToken = str(b.auth_token, 128);
        if (!/^AC[0-9a-f]{32}$/i.test(accountSid) || authToken.length < 16) throw bad(400, "Enter your Twilio Account SID (starts with AC) and Auth Token.");
        const temp = createTwilio({ env: { BYO_ACCOUNT_SID: accountSid, BYO_AUTH_TOKEN: authToken }, fetchImpl });
        let list;
        try { list = await temp.listNumbers("BYO"); } catch (e) { throw bad(400, "Twilio did not accept these details: " + e.message.replace(/^Twilio: /, "")); }
        if (!b.number_sid) return send(res, 200, { numbers: list });   // step 1: show the account's numbers
        const pick = list.find((x) => x.sid === b.number_sid);
        if (!pick) throw bad(400, "That number is not in this Twilio account.");
        if (!secrets) throw bad(503, "Secret storage is not available on this server.");
        const ref = secrets.newName("TW");
        await secrets.set(sid, ref + "_ACCOUNT_SID", accountSid);
        await secrets.set(sid, ref + "_AUTH_TOKEN", authToken);
        const row = await addNumber({ e164: pick.e164, label: str(b.label, 80) || pick.label, carrier: "twilio", carrier_sid: pick.sid, credential_ref: ref, agent_id: b.agent_id || null }, { source: "byo_twilio" });
        let connected = false;
        try { await temp.pointNumber("BYO", pick.sid, { voiceUrl: base + "/twilio/voice", statusUrl: base + "/twilio/status" }); connected = true; } catch (_) {}
        await audit("phone_number.imported", "phone_number", row.id, null, { e164: row.e164, source: "byo_twilio" });
        return send(res, 201, { number: row, connected });
      }
      if (!id && m === "POST") {
        const b = await readBody(req);
        const n = { e164: e164(b.e164), label: str(b.label, 80), carrier: "twilio", carrier_sid: str(b.carrier_sid, 64) || null,
          // School admins can't point a number at other credentials; platform admins can pick a Key Vault name.
          credential_ref: ctx.isSuper && /^[A-Z][A-Z0-9_]{0,40}$/.test(b.credential_ref || "") && !/^S_/.test(b.credential_ref) ? b.credential_ref : "TWILIO",
          audio_path: b.audio_path === "sip_openai" ? "sip_openai" : "relay", agent_id: b.agent_id || null };
        if (!E164.test(n.e164)) throw bad(400, "Enter the number in international format, like +15551234567.");
        await checkRefs(sid, { agent_id: n.agent_id });
        let row;
        try { row = await tel.numbers.create(sid, n); } catch (e) { if (e.code === "23505") throw bad(409, "This number is already added (here or in another school)."); throw e; }
        let connected = false;
        if (b.connect !== false && n.carrier_sid && twilio.configured(n.credential_ref)) {
          const base = configuredBase || baseOf(req);
          try { await twilio.pointNumber(n.credential_ref, n.carrier_sid, { voiceUrl: base + "/twilio/voice", statusUrl: base + "/twilio/status" }); connected = true; }
          catch (e) { log.warn("number_point_failed", { code: e.carrierCode || e.code }); }
        }
        await audit("phone_number.added", "phone_number", row.id, null, { e164: row.e164, agent_id: row.agent_id });
        return send(res, 201, { number: row, connected });
      }
      const cur = id && await tel.numbers.get(sid, id);
      if (!cur) return send(res, 404, { error: "not_found" });
      if (!more && m === "PATCH") {
        const b = await readBody(req); const p = {};
        if (b.label !== undefined) p.label = str(b.label, 80);
        if (b.agent_id !== undefined) { p.agent_id = b.agent_id || null; await checkRefs(sid, { agent_id: p.agent_id }); }
        if (b.status !== undefined) { if (!["active", "disabled"].includes(b.status)) throw bad(400, "Status must be active or disabled."); p.status = b.status; }
        if (b.audio_path !== undefined) p.audio_path = b.audio_path === "sip_openai" ? "sip_openai" : "relay";
        const row = await tel.numbers.update(sid, id, p);
        await audit("phone_number.updated", "phone_number", id, { agent_id: cur.agent_id, status: cur.status, label: cur.label }, p);
        return send(res, 200, { number: row });
      }
      if (more === "verify-caller-id" && m === "POST") {
        if (!cur.caller_id_e164) throw bad(400, "This number has no existing number to verify.");
        await warm();
        if (!twilio.configured("TWILIO")) throw bad(503, "Twilio is not connected on this server yet.");
        const r = await twilio.verifyCallerId("TWILIO", { e164: cur.caller_id_e164, label: sch.name, statusUrl: base + "/twilio/caller-id?school=" + sid + "&number=" + id + "&sig=" + sign(sid + ":" + id + ":cid") });
        await tel.numbers.update(sid, id, { caller_id_status: "pending" });
        return send(res, 200, { validationCode: r.validationCode });
      }
      if (more === "caller-id-status" && m === "POST") {
        await warm();
        const ok = cur.caller_id_e164 && twilio.configured("TWILIO") && await twilio.isCallerIdVerified("TWILIO", cur.caller_id_e164);
        const row = await tel.numbers.update(sid, id, { caller_id_status: ok ? "verified" : cur.caller_id_status === "verified" ? "none" : cur.caller_id_status });
        return send(res, 200, { number: row });
      }
      if (!more && m === "DELETE") { await tel.numbers.remove(sid, id); await audit("phone_number.removed", "phone_number", id, { e164: cur.e164 }, null); return send(res, 200, { ok: true }); }
      return send(res, 405, { error: "method_not_allowed" });
    }

    // ----- calls -----
    if (sub === "calls") {
      if (!id && m === "GET") {
        const f = Object.fromEntries(u.searchParams);
        const r = await tel.calls.list(sid, { agentId: f.agent, direction: f.direction, channel: f.channel, attention: f.attention === "1", campaignId: f.campaign, q: f.q,
          from: DATE.test(f.from || "") ? f.from : undefined, to: DATE.test(f.to || "") ? f.to : undefined, limit: f.limit, offset: f.offset });
        return send(res, 200, r);
      }
      if (id === "stats" && m === "GET") return send(res, 200, { stats: await tel.calls.stats(sid, 30) });
      if (id === "outbound" && m === "POST") {
        const b = await readBody(req);
        requireFeature(sch, "phone_calls", ctx);
        const to = e164(b.to);
        if (!E164.test(to)) throw bad(400, "Enter the number to call in international format, like +15551234567.");
        const agent = b.agent_id && await store.agents.get(sid, b.agent_id);
        if (!agent || ["in_app_assistant", "student_assistant"].includes(agent.type)) throw bad(400, "Pick an agent for the call.");
        const number = b.phone_number_id && await tel.numbers.get(sid, b.phone_number_id);
        if (!number || number.status !== "active") throw bad(400, "Pick one of this school's active numbers to call from.");
        const call = await placeCall({ schoolId: sid, agent, number, to, user: actor, isTest: b.test !== false, base: configuredBase || baseOf(req) });
        await audit("call.outbound_started", "call", call.id, null, { to, agent_id: agent.id });
        return send(res, 201, { call });
      }
      const call = id && await tel.calls.get(sid, id);
      if (!call) return send(res, 404, { error: "not_found" });
      if (m === "GET") {
        const [messages, actions] = await Promise.all([tel.calls.messages(sid, id), tel.calls.actions(sid, id)]);
        return send(res, 200, { call, messages, actions });
      }
      if (m === "PATCH") {
        const b = await readBody(req);
        const p = {};
        if (b.needs_attention !== undefined) p.needs_attention = !!b.needs_attention;
        // Clearing the flag is "mark as handled": remember who and when.
        if (b.needs_attention === false) { p.handled_at = now(); p.handled_by = actor.id; }
        if (b.needs_attention === true) { p.handled_at = null; p.handled_by = null; }
        const row = await tel.calls.update(sid, id, p);
        await audit(b.needs_attention === false ? "call.handled" : "call.updated", "call", id, { needs_attention: call.needs_attention }, p);
        return send(res, 200, { call: row });
      }
      return send(res, 405, { error: "method_not_allowed" });
    }

    // ----- campaigns -----
    if (sub === "campaigns" && m !== "GET") { requireFeature(sch, "phone_calls", ctx); requireFeature(sch, "outbound_campaigns", ctx); }
    if (!id && m === "GET") return send(res, 200, { campaigns: await tel.campaigns.list(sid), campaignsOn: !!sch.features.outbound_campaigns, timezone: sch.timezone });
    if (!id && m === "POST") {
      const o = campaignInput(await readBody(req), false);
      await checkRefs(sid, o);
      const c = await tel.campaigns.create(sid, o, actor);
      await audit("campaign.created", "campaign", c.id, null, { name: c.name });
      return send(res, 201, { campaign: c });
    }
    const camp = id && await tel.campaigns.get(sid, id);
    if (!camp) return send(res, 404, { error: "not_found" });
    if (!more && m === "GET") {
      const f = Object.fromEntries(u.searchParams);
      const [contacts, calls] = await Promise.all([tel.campaigns.contacts(sid, id, { status: f.status, limit: f.limit, offset: f.offset }), tel.calls.list(sid, { campaignId: id, limit: 50 })]);
      return send(res, 200, { campaign: camp, ...contacts, calls: calls.calls, window: campaignWindow(camp, sch.timezone, now()) });
    }
    if (!more && m === "PATCH") {
      const b = await readBody(req);
      const o = campaignInput(b, true);
      if (b.status !== undefined) {
        if (!["active", "paused", "draft"].includes(b.status)) throw bad(400, "Status must be active or paused.");
        if (b.status === "active") {
          requireFeature(sch, "outbound_campaigns", ctx);
          const next = { ...camp, ...o };
          if (!next.agent_id || !next.phone_number_id) throw bad(400, "Pick an agent and a number to call from before starting.");
        }
        o.status = b.status;
      }
      await checkRefs(sid, o);
      const row = await tel.campaigns.update(sid, id, o);
      await audit(b.status === "active" ? "campaign.started" : b.status === "paused" ? "campaign.paused" : "campaign.updated", "campaign", id, { status: camp.status }, o);
      return send(res, 200, { campaign: row });
    }
    if (!more && m === "DELETE") { await tel.campaigns.remove(sid, id); await audit("campaign.deleted", "campaign", id, { name: camp.name }, null); return send(res, 200, { ok: true }); }
    // Add one contact (the Conductor, or "Add a contact" in the app). JSON: { phone, name, variables, delay_minutes }
    if (more === "enroll" && m === "POST") {
      const b = await readBody(req);
      const phone = toE164(b.phone, "1");
      if (!phone) throw bad(400, "Enter a phone number with the country code, like +1 555 123 4567.");
      const vars = b.variables && typeof b.variables === "object" && !Array.isArray(b.variables) ? Object.fromEntries(Object.entries(b.variables).slice(0, 20).map(([k, v]) => [str(k, 40), str(v, 300)])) : {};
      const delay = Math.max(0, Math.min(10080, Math.round(Number(b.delay_minutes) || 0)));
      const a = await tel.campaigns.addContacts(sid, id, [{ phone, name: str(b.name, 120), variables: vars, at: new Date(now().getTime() + delay * 60000) }]);
      await audit("campaign.contact_added", "campaign", id, null, { added: a.added });
      return send(res, 200, { added: a.added, duplicate: a.added === 0 });
    }
    if (more === "contacts" && m === "POST") {
      const buf = await readRaw(req, 10 * 1024 * 1024);
      const r = readContacts(buf, u.searchParams.get("filename") || "", { defaultCountry: /^\d{1,3}$/.test(u.searchParams.get("country") || "") ? u.searchParams.get("country") : "1" });
      const a = await tel.campaigns.addContacts(sid, id, r.contacts);
      await audit("campaign.contacts_added", "campaign", id, null, { added: a.added, rows: r.total });
      return send(res, 200, { added: a.added, duplicates: a.skipped, invalid: r.skipped, rows: r.total });
    }
    return send(res, 405, { error: "method_not_allowed" });
  }

  return { tel, publicCall, warm, campaignInput, checkRefs, autoEnroll, handle, handleUpgrade, school, tick, startWorker, stopWorker, placeCall, finalize, settleContact, afterDial, startCall, sign, live, carriers };
}

module.exports = { createTelephony, rates };
