"use strict";
// The platform's one Twilio account, connected and disconnected from Platform > Telephony.
// Saved in platform.platform_settings (key "twilio_account"), the Auth Token encrypted with
// PLATFORM_ENCRYPTION_KEY. This is the only account the platform uses.
// Moving in: if nothing was ever saved and the server settings have TWILIO_ACCOUNT_SID /
// TWILIO_AUTH_TOKEN, they are copied in once. After a Disconnect they are never used again.
const KEY = "twilio_account";
const API = "https://api.twilio.com/2010-04-01";
const bad = (status, message) => Object.assign(new Error(message), { status, problems: [message] });

function createTwilioAccount({ pool, secrets, fetchImpl = globalThis.fetch, env = process.env }) {
  const q = (sql, args) => pool.query(sql, args);
  const fromEnv = () => (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN ? { sid: env.TWILIO_ACCOUNT_SID, token: env.TWILIO_AUTH_TOKEN, friendly_name: "", type: "", connected_at: null, by: "" } : null);
  let cache = fromEnv();   // until the saved account is read: { sid, token, friendly_name, type, connected_at, by }

  async function load() {
    const r = await q("SELECT value, updated_at FROM platform.platform_settings WHERE key = $1", [KEY]);
    const v = r.rows[0] && r.rows[0].value;
    if (!r.rows[0]) {   // never set up here: move the server settings in, once
      cache = fromEnv();
      if (cache && secrets.canStore && secrets.canStore()) {
        await q(`INSERT INTO platform.platform_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`,
          [KEY, JSON.stringify({ account_sid: cache.sid, auth_token_enc: secrets.encrypt(cache.token), connected_at: new Date().toISOString(), by: "Moved from the server settings" })]);
        cache.by = "Moved from the server settings";
      }
      return cache;
    }
    if (!v || !v.account_sid || !v.auth_token_enc) { cache = null; return null; }   // disconnected
    const token = secrets.decrypt(v.auth_token_enc);
    cache = token ? { sid: v.account_sid, token, friendly_name: v.friendly_name || "", type: v.type || "", connected_at: v.connected_at || r.rows[0].updated_at, by: v.by || "" } : null;
    return cache;
  }
  // For the Twilio carrier: the saved account wins over the server settings.
  function peek(name) {
    if (!cache) return "";
    if (name === "TWILIO_ACCOUNT_SID") return cache.sid;
    if (name === "TWILIO_AUTH_TOKEN") return cache.token;
    return "";
  }

  async function check(accountSid, authToken) {
    let r, j = {};
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
      r = await fetchImpl(`${API}/Accounts/${accountSid}.json`, { signal: ctrl.signal, headers: { Authorization: "Basic " + Buffer.from(accountSid + ":" + authToken).toString("base64") } });
      clearTimeout(t);
      j = await r.json().catch(() => ({}));
    } catch (_) { throw bad(502, "Couldn't reach Twilio. Try again in a moment."); }
    if (r.status === 401 || r.status === 404) throw bad(400, "Twilio didn't accept that Account SID and Auth Token. Copy both again from the Twilio console (Account > API keys & tokens).");
    if (!r.ok) throw bad(502, "Twilio answered with an error (" + r.status + "). Try again.");
    if (j.status && j.status !== "active") throw bad(400, `This Twilio account is ${j.status}. Use an active account.`);
    return { friendly_name: j.friendly_name || "", type: j.type || "", status: j.status || "active" };
  }

  async function connect(b, user) {
    const accountSid = String(b.account_sid || "").trim(), authToken = String(b.auth_token || "").trim();
    if (!/^AC[0-9a-fA-F]{32}$/.test(accountSid)) throw bad(400, "The Account SID starts with AC and has 34 characters.");
    if (!/^[0-9a-fA-F]{32}$/.test(authToken)) throw bad(400, "The Auth Token has 32 letters and numbers. Copy it from the Twilio console.");
    if (!secrets.canStore || !secrets.canStore()) throw bad(503, "The server can't store secrets yet: set PLATFORM_ENCRYPTION_KEY first.");
    const a = await check(accountSid, authToken);
    const value = { account_sid: accountSid, auth_token_enc: secrets.encrypt(authToken), friendly_name: a.friendly_name, type: a.type, connected_at: new Date().toISOString(), by: (user && (user.name || user.email)) || "" };
    await q(`INSERT INTO platform.platform_settings (key, value, updated_by) VALUES ($1, $2, $3)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`, [KEY, JSON.stringify(value), (user && user.id) || null]);
    await load();
    return a;
  }
  // Kept as a "disconnected" row, so the server settings are never moved in again.
  async function disconnect(user) {
    await q(`INSERT INTO platform.platform_settings (key, value, updated_by) VALUES ($1, $2, $3)
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [KEY, JSON.stringify({ disconnected: true, at: new Date().toISOString() }), (user && user.id) || null]);
    cache = null;
  }
  const info = () => (cache ? { saved: true, account_sid: cache.sid, friendly_name: cache.friendly_name, type: cache.type, connected_at: cache.connected_at, by: cache.by } : { saved: false });

  return { load, peek, connect, disconnect, info, check };
}

module.exports = { createTwilioAccount };
