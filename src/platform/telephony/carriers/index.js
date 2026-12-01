"use strict";
// The carrier interface. Telephony code asks for carriers by name
// (phone_numbers.carrier) and only uses these methods:
//
//   configured(ref)                         credentials present?
//   verify({ ref, url, params, header })    webhook signature check
//   inbound(params) / status(params) / dialResult(params)
//   streamTwiml / sayTwiml / hangupTwiml / dialTwiml / sipTwiml
//   createCall(ref, {...}) / redirect(ref, callSid, xml) / hangup(ref, callSid)
//   listNumbers(ref) / pointNumber(ref, sid, {...})
//   media.parse / media.audio / media.clear / media.mark   (live audio)
//   audio: { encoding, rate }
//
// To add a carrier, write one file with the same shape and register it here.
const { createTwilio } = require("./twilio");

const NAMES = ["twilio"];

function createCarriers({ env, fetchImpl, lookup, overrides = {} } = {}) {
  const list = { twilio: overrides.twilio || createTwilio({ env, fetchImpl, lookup }) };
  return {
    names: NAMES,
    get(name) {
      const c = list[name || "twilio"];
      if (!c) throw Object.assign(new Error("Unknown carrier: " + name), { status: 400 });
      return c;
    },
  };
}

module.exports = { createCarriers, NAMES };
