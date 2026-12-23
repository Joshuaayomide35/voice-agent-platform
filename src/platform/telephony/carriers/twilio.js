"use strict";
// Twilio carrier. Everything Twilio-specific lives here: webhook signatures,
// TwiML, the REST API and the Media Streams message format. The rest of the
// telephony code only talks to the carrier interface (see ./index.js).
//
// Credentials come from the environment, which Azure Key Vault fills at
// startup (src/vault.js): <REF>_ACCOUNT_SID and <REF>_AUTH_TOKEN, where REF is
// phone_numbers.credential_ref (default TWILIO). Nothing secret is stored in
// PostgreSQL.
const crypto = require("crypto");

const API = "https://api.twilio.com/2010-04-01";
const xml = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const twiml = (inner) => '<?xml version="1.0" encoding="UTF-8"?><Response>' + inner + "</Response>";

// Twilio's <Say> voice for short system lines (after hours, voicemail).
const SAY_VOICE = "Polly.Joanna-Neural";

function createTwilio({ env = process.env, fetchImpl = globalThis.fetch, lookup } = {}) {
  // lookup(name): Key Vault / environment, or a school's own encrypted Twilio account (S_ names).
  // lookup(name) returns undefined when it has no say (then the environment is used), or a value ("" = not set).
  const read = (name) => { const v = lookup ? lookup(name) : undefined; return v !== undefined && v !== null ? String(v) : env[name] || ""; };
  function credentials(ref = "TWILIO") {
    const accountSid = read(ref + "_ACCOUNT_SID");
    const authToken = read(ref + "_AUTH_TOKEN");
    return accountSid && authToken ? { accountSid, authToken } : null;
  }

  // X-Twilio-Signature: base64(HMAC-SHA1(authToken, url + sorted(key+value)...)).
  function signature(authToken, url, params) {
    const data = url + Object.keys(params || {}).sort().map((k) => k + params[k]).join("");
    return crypto.createHmac("sha1", authToken).update(data, "utf8").digest("base64");
  }
  function verify({ ref, url, params, header }) {
    const c = credentials(ref);
    if (!c || !header) return false;
    const want = Buffer.from(signature(c.authToken, url, params));
    const got = Buffer.from(String(header));
    return want.length === got.length && crypto.timingSafeEqual(want, got);
  }

  // Plain-language Twilio errors for the admin app (trial limits, regulatory bundles...).
  function twilioMessage(status, j) {
    const code = Number(j && j.code), msg = String((j && j.message) || "");
    if (status === 401 || code === 20003) return "Twilio rejected the Account SID / Auth Token. Connect the account again in Platform > Telephony.";
    if (/trial/i.test(msg) || code === 21404 || code === 21452) return "This Twilio account is a trial account, which can only hold one phone number (and can only call verified numbers). Upgrade the Twilio account to buy more numbers.";
    if ([21631, 21649, 21615, 21612, 21650, 21651].includes(code) || /bundle|regulat|address/i.test(msg)) return "This country needs a regulatory bundle or address on the Twilio account before numbers can be bought. Add it in the Twilio console (Phone Numbers > Regulatory Compliance), then try again.";
    if (code === 21422 || /not available/i.test(msg)) return "That number was just taken. Search again and pick another one.";
    if (code === 20404) return "Twilio couldn't find that number or resource.";
    if (status === 429) return "Twilio is rate limiting requests. Wait a moment and try again.";
    return "Twilio said: " + (msg || "error " + status) + (code ? ` (code ${code})` : "");
  }
  function twilioStatus(status, j) { return status === 401 ? 502 : status === 429 ? 429 : status >= 400 && status < 500 ? 400 : 502; }

  async function api(ref, method, path, form) {
    const c = credentials(ref);
    if (!c) throw Object.assign(new Error("Twilio is not set up (" + ref + "_ACCOUNT_SID / " + ref + "_AUTH_TOKEN)."), { code: "carrier_not_configured", status: 503 });
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const body = form ? new URLSearchParams(Object.entries(form).filter(([, v]) => v !== undefined && v !== null).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, String(x)]) : [[k, String(v)]]))) : undefined;
      const r = await fetchImpl(API + "/Accounts/" + c.accountSid + path, {
        method, signal: ctrl.signal, body,
        headers: { Authorization: "Basic " + Buffer.from(c.accountSid + ":" + c.authToken).toString("base64"), ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error("Twilio: " + (j.message || "error " + r.status)), { code: "carrier_error", status: twilioStatus(r.status, j), carrierCode: j.code, problems: [twilioMessage(r.status, j)] });
      return j;
    } finally { clearTimeout(t); }
  }

  const STATUS = { queued: "queued", initiated: "queued", ringing: "ringing", "in-progress": "in_progress", completed: "completed", busy: "busy", "no-answer": "no_answer", failed: "failed", canceled: "canceled" };

  return {
    name: "twilio",
    audio: { encoding: "mulaw", rate: 8000 },
    configured: (ref) => !!credentials(ref),
    verify,
    signature,   // for tests

    // ---- webhooks in ----
    inbound: (p) => ({ callSid: p.CallSid || "", from: p.From || "", to: p.To || "", direction: /outbound/.test(p.Direction || "") ? "outbound" : "inbound" }),
    status: (p) => ({
      callSid: p.CallSid || "",
      status: STATUS[p.CallStatus] || "failed",
      duration: Number(p.CallDuration || 0) || 0,
      answeredBy: p.AnsweredBy || "",   // human | machine_start | machine_end_beep | fax | unknown
      machine: /^machine|^fax/.test(p.AnsweredBy || ""),
    }),
    dialResult: (p) => ({ status: p.DialCallStatus || "", answered: p.DialCallStatus === "completed" || p.DialCallStatus === "answered", duration: Number(p.DialCallDuration || 0) || 0 }),

    // ---- TwiML out ----
    // Connects the call to our media relay. Custom parameters reach the WS "start" message.
    streamTwiml: ({ url, params }) => twiml("<Connect><Stream url=\"" + xml(url) + "\">" +
      Object.entries(params || {}).map(([k, v]) => "<Parameter name=\"" + xml(k) + "\" value=\"" + xml(v) + "\"/>").join("") + "</Stream></Connect>"),
    sayTwiml: (text, { hangup = true } = {}) => twiml("<Say voice=\"" + SAY_VOICE + "\">" + xml(text) + "</Say>" + (hangup ? "<Hangup/>" : "")),
    hangupTwiml: () => twiml("<Hangup/>"),
    // Rings a person; Twilio calls actionUrl with DialCallStatus when it ends or fails.
    dialTwiml: ({ number, callerId, actionUrl, timeout = 20, say }) => twiml((say ? "<Say voice=\"" + SAY_VOICE + "\">" + xml(say) + "</Say>" : "") +
      "<Dial timeout=\"" + Math.max(5, Math.min(60, timeout)) + "\" action=\"" + xml(actionUrl) + "\" method=\"POST\"" + (callerId ? " callerId=\"" + xml(callerId) + "\"" : "") + ">" + xml(number) + "</Dial>"),
    // SIP direct to OpenAI Realtime (audio does not pass through us).
    sipTwiml: ({ uri }) => twiml("<Dial><Sip>" + xml(uri) + "</Sip></Dial>"),

    // ---- REST ----
    async createCall(ref, { to, from, answerUrl, statusUrl, detectMachine }) {
      const j = await api(ref, "POST", "/Calls.json", {
        To: to, From: from, Url: answerUrl, Method: "POST",
        StatusCallback: statusUrl, StatusCallbackMethod: "POST", StatusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
        MachineDetection: detectMachine ? "DetectMessageEnd" : undefined, AsyncAmd: detectMachine ? "false" : undefined,
        Timeout: 25,
      });
      return { callSid: j.sid, status: STATUS[j.status] || "queued" };
    },
    async redirect(ref, callSid, xmlBody) { await api(ref, "POST", "/Calls/" + encodeURIComponent(callSid) + ".json", { Twiml: xmlBody }); },
    async hangup(ref, callSid) { await api(ref, "POST", "/Calls/" + encodeURIComponent(callSid) + ".json", { Status: "completed" }); },
    async listNumbers(ref) {
      const j = await api(ref, "GET", "/IncomingPhoneNumbers.json?PageSize=100");
      return (j.incoming_phone_numbers || []).map((n) => ({ sid: n.sid, e164: n.phone_number, label: n.friendly_name || "", voiceUrl: n.voice_url || "" }));
    },
    // Numbers for sale. country: ISO code (US, CA, GB...), areaCode: digits, contains: digits/letters.
    // The account itself (Telephony settings: test connection). Never returns the token.
    async account(ref = "TWILIO") {
      const c = credentials(ref);
      if (!c) return { configured: false };
      const j = await api(ref, "GET", ".json");
      return { configured: true, sid: c.accountSid, friendly_name: j.friendly_name || "", status: j.status || "", type: j.type || "" };
    },
    async searchAvailable(ref, { country = "US", areaCode, contains, type = "Local" } = {}) {
      const qs = new URLSearchParams({ PageSize: "20", VoiceEnabled: "true" });
      if (areaCode) qs.set("AreaCode", String(areaCode).replace(/\D/g, "").slice(0, 3));
      if (contains) qs.set("Contains", String(contains).replace(/[^0-9A-Za-z*]/g, "").slice(0, 10));
      const cc = /^[A-Z]{2}$/.test(country) ? country : "US";
      const kind = ["Local", "TollFree", "Mobile"].includes(type) ? type : "Local";
      if (kind === "TollFree") qs.delete("AreaCode");
      const j = await api(ref, "GET", "/AvailablePhoneNumbers/" + cc + "/" + kind + ".json?" + qs);
      return (j.available_phone_numbers || []).map((n) => ({ e164: n.phone_number, label: n.friendly_name || "", locality: [n.locality, n.region].filter(Boolean).join(", "), type: kind,
        sms: !!(n.capabilities && (n.capabilities.SMS || n.capabilities.sms)), address_required: n.address_requirements && n.address_requirements !== "none" ? n.address_requirements : null }));
    },
    async buyNumber(ref, { e164, voiceUrl, statusUrl, label }) {
      const j = await api(ref, "POST", "/IncomingPhoneNumbers.json", { PhoneNumber: e164, FriendlyName: label || undefined, VoiceUrl: voiceUrl, VoiceMethod: "POST", StatusCallback: statusUrl, StatusCallbackMethod: "POST" });
      return { sid: j.sid, e164: j.phone_number };
    },
    // Verify a number the school already owns, so outbound calls can show it.
    // Twilio calls that number and the person types the returned code.
    async verifyCallerId(ref, { e164, label, statusUrl }) {
      const j = await api(ref, "POST", "/OutgoingCallerIds.json", { PhoneNumber: e164, FriendlyName: label || undefined, StatusCallback: statusUrl, StatusCallbackMethod: "POST" });
      return { validationCode: j.validation_code, callSid: j.call_sid };
    },
    async isCallerIdVerified(ref, e164) {
      const j = await api(ref, "GET", "/OutgoingCallerIds.json?PhoneNumber=" + encodeURIComponent(e164));
      return (j.outgoing_caller_ids || []).some((x) => x.phone_number === e164);
    },
    async pointNumber(ref, numberSid, { voiceUrl, statusUrl }) {
      await api(ref, "POST", "/IncomingPhoneNumbers/" + encodeURIComponent(numberSid) + ".json", { VoiceUrl: voiceUrl, VoiceMethod: "POST", StatusCallback: statusUrl, StatusCallbackMethod: "POST" });
    },

    // ---- Media Streams (WebSocket) ----
    media: {
      // -> { kind: "start"|"media"|"mark"|"stop"|"other", streamSid, callSid, params, audio(Buffer) }
      parse(raw) {
        let m; try { m = JSON.parse(String(raw)); } catch (_) { return { kind: "other" }; }
        if (m.event === "start") return { kind: "start", streamSid: m.start && m.start.streamSid || m.streamSid, callSid: m.start && m.start.callSid, params: (m.start && m.start.customParameters) || {} };
        if (m.event === "media" && m.media && typeof m.media.payload === "string") return { kind: "media", audio: Buffer.from(m.media.payload, "base64"), track: m.media.track };
        if (m.event === "mark") return { kind: "mark", name: m.mark && m.mark.name };
        if (m.event === "stop") return { kind: "stop" };
        return { kind: "other" };
      },
      audio: (streamSid, buf) => JSON.stringify({ event: "media", streamSid, media: { payload: buf.toString("base64") } }),
      clear: (streamSid) => JSON.stringify({ event: "clear", streamSid }),
      mark: (streamSid, name) => JSON.stringify({ event: "mark", streamSid, mark: { name } }),
    },
  };
}

module.exports = { createTwilio };
