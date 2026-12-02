"use strict";
// Verifies the short-lived RS256 token the CRM issues for the logged-in user.
// Rules (agreed with the client's security team):
//   - algorithm must be RS256 (anything else is rejected, including "none")
//   - signature checked with the CRM's PUBLIC key (we never hold the private key)
//   - iss must match, aud must be "chat-agent", exp required, nbf/iat respected
//   - only sub, username, schoolId are used (plus optional level, firstName, schoolName, onboarding)
const crypto = require("crypto");

class TokenError extends Error {
  constructor(code) { super(code); this.code = code; }
}

function b64urlDecode(s) {
  if (typeof s !== "string" || !/^[A-Za-z0-9_-]*$/.test(s)) throw new TokenError("malformed");
  return Buffer.from(s, "base64url");
}

function parseJson(buf) {
  try { const v = JSON.parse(buf.toString("utf8")); if (v && typeof v === "object" && !Array.isArray(v)) return v; } catch (_) {}
  throw new TokenError("malformed");
}

// extraKeys: more CRMs that may log admins in (for example a test CRM and the
// real staging CRM side by side). Each key only accepts tokens with its own iss.
function createVerifier({ publicKeyPem, issuer, audience, clockSkewSec = 30, maxLifetimeSec = 3600, extraKeys = [] }) {
  if (!publicKeyPem) throw new Error("JWT public key is missing");
  const rsa = (pem) => {
    const k = crypto.createPublicKey(pem);
    if (k.asymmetricKeyType !== "rsa") throw new Error("JWT public key must be an RSA key");
    return k;
  };
  const mainKey = rsa(publicKeyPem);
  const extra = new Map(extraKeys.filter((x) => x && x.issuer && x.pem).map((x) => [x.issuer, rsa(x.pem)]));

  return function verify(token, nowSec = Math.floor(Date.now() / 1000)) {
    if (typeof token !== "string" || token.length > 8192) throw new TokenError("malformed");
    const parts = token.split(".");
    if (parts.length !== 3) throw new TokenError("malformed");
    const header = parseJson(b64urlDecode(parts[0]));
    if (header.alg !== "RS256") throw new TokenError("bad_alg");
    if (header.typ && String(header.typ).toUpperCase() !== "JWT") throw new TokenError("malformed");
    if (header.crit) throw new TokenError("malformed");

    // Pick the key: an extra key is only used for its own issuer.
    const claimed = parseJson(b64urlDecode(parts[1]));
    const useExtra = typeof claimed.iss === "string" && extra.has(claimed.iss) && claimed.iss !== issuer;
    const key = useExtra ? extra.get(claimed.iss) : mainKey;
    const ok = crypto.verify("RSA-SHA256", Buffer.from(parts[0] + "." + parts[1]), key, b64urlDecode(parts[2]));
    if (!ok) throw new TokenError("bad_signature");

    const c = claimed;
    if (!useExtra && issuer && c.iss !== issuer) throw new TokenError("bad_issuer");
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    if (!aud.includes(audience)) throw new TokenError("bad_audience");
    if (typeof c.exp !== "number") throw new TokenError("no_expiry");
    if (nowSec > c.exp + clockSkewSec) throw new TokenError("expired");
    if (typeof c.nbf === "number" && nowSec + clockSkewSec < c.nbf) throw new TokenError("not_yet_valid");
    if (typeof c.iat === "number" && c.iat > nowSec + clockSkewSec) throw new TokenError("not_yet_valid");
    if (typeof c.iat === "number" && c.exp - c.iat > maxLifetimeSec) throw new TokenError("lifetime_too_long");

    const sub = c.sub, schoolId = c.schoolId;
    if ((typeof sub !== "string" && typeof sub !== "number") || String(sub) === "") throw new TokenError("no_subject");
    if ((typeof schoolId !== "string" && typeof schoolId !== "number") || String(schoolId) === "") throw new TokenError("no_school");

    // portal "student": the student portal (Nicky for students). The subject is
    // kept apart from admin ids so a student never shares an admin's history.
    const student = c.portal === "student";
    return {
      sub: (student ? "student:" : "") + String(sub),
      audience: student ? "student" : "admin",
      schoolId: String(schoolId),
      username: typeof c.username === "string" ? c.username.slice(0, 200) : "",
      level: ["new", "experienced"].includes(c.level) ? c.level : null,
      // Optional extras from the CRM, so Nicky knows who she is talking to.
      firstName: typeof c.firstName === "string" ? c.firstName.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 60) : "",
      schoolName: typeof c.schoolName === "string" ? c.schoolName.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 120) : "",
      onboarding: typeof c.onboarding === "string" ? c.onboarding.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 200) : "",
      // Used by the platform's CRM single sign-on.
      issuer: typeof c.iss === "string" ? c.iss.slice(0, 200) : "",
      email: typeof c.email === "string" ? c.email.trim().slice(0, 254) : "",
      lastName: typeof c.lastName === "string" ? c.lastName.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 60) : "",
      platformRole: typeof c.platformRole === "string" ? c.platformRole.slice(0, 40) : "",
      exp: c.exp,
    };
  };
}

// Test tokens for the "Try Nicky" panel of the settings page. Signed with a
// key that only exists in this process's memory, so they cannot be forged and
// stop working when the service restarts. Marked test: no history is saved.
const TEST_ISSUER = "nicky-settings-test";
function createTestTokens(audience) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = publicKey.export({ type: "spki", format: "pem" });
  const verifyTest = createVerifier({ publicKeyPem: pem, issuer: TEST_ISSUER, audience, maxLifetimeSec: 600 });
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return {
    // extra: { agentId, platformSchoolId } for the platform's "Test agent" panel.
    issue(adminName, minutes = 5, extra = {}) {
      const now = Math.floor(Date.now() / 1000);
      const more = {};
      if (extra.agentId && extra.platformSchoolId) { more.agentId = String(extra.agentId); more.platformSchoolId = String(extra.platformSchoolId); }
      if (extra.portal === "student") more.portal = "student";
      if (extra.firstName) more.firstName = String(extra.firstName).slice(0, 60);
      const head = enc({ alg: "RS256", typ: "JWT" }) + "." + enc({ iss: TEST_ISSUER, aud: audience, sub: "settings-test:" + adminName, username: "", schoolId: "__settings_test__", iat: now, exp: now + minutes * 60, ...more });
      return head + "." + crypto.sign("RSA-SHA256", Buffer.from(head), privateKey).toString("base64url");
    },
    verify(token) {
      const id = { ...verifyTest(token), test: true };
      // Signed by our own in-memory key, so these claims can be trusted.
      const c = parseJson(b64urlDecode(token.split(".")[1]));
      if (typeof c.agentId === "string" && typeof c.platformSchoolId === "string") { id.agentId = c.agentId; id.platformSchoolId = c.platformSchoolId; }
      return id;
    },
  };
}

// Reads the (unverified) issuer, only to pick which key checks the token.
function peekIssuer(token) {
  try { return JSON.parse(Buffer.from(String(token).split(".")[1], "base64url").toString("utf8")).iss; } catch (_) { return undefined; }
}

module.exports = { createVerifier, createTestTokens, peekIssuer, TEST_ISSUER, TokenError };
