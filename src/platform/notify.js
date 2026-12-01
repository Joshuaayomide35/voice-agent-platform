"use strict";
// Email alerts for callbacks and "needs attention" calls.
// Provider, first one configured (Key Vault / .env):
//   RESEND_API_KEY      Resend (https://resend.com)
//   SENDGRID_API_KEY    SendGrid
//   SMTP_URL            smtp(s)://user:pass@host:port   (needs the optional "nodemailer" package)
// From: ALERT_FROM_EMAIL (e.g. "Voice Agents <alerts@danubenet.com>").
// With none set, alerts are only written to platform.notification_log (status
// "logged") so the preview shows exactly what would have been sent.
// Who gets them: the school's list (School Settings > Notifications) and
// PLATFORM_ALERT_EMAILS (platform admins, comma separated).
const log = require("../log");

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

function createNotifier({ pool, secrets, fetchImpl = globalThis.fetch, appUrl = "" }) {
  const q = (t, p) => pool.query(t, p);
  // Key Vault secrets in DEFAULT_SECRETS are loaded into the environment at start.
  const val = async (name) => process.env[name] || (secrets ? secrets.peek(name) : "") || "";

  async function provider() {
    if (await val("RESEND_API_KEY")) return "resend";
    if (await val("SENDGRID_API_KEY")) return "sendgrid";
    if (await val("SMTP_URL")) return "smtp";
    return null;
  }

  async function deliver(to, subject, text) {
    const p = await provider();
    const from = process.env.ALERT_FROM_EMAIL || "Voice Agents <alerts@localhost>";
    if (!p) return { status: "logged", provider: null };
    if (p === "resend") {
      const r = await fetchImpl("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + (await val("RESEND_API_KEY")), "Content-Type": "application/json" }, body: JSON.stringify({ from, to, subject, text }) });
      if (!r.ok) throw new Error("Resend " + r.status);
    } else if (p === "sendgrid") {
      const m = /<([^>]+)>/.exec(from); const fromEmail = m ? m[1] : from;
      const r = await fetchImpl("https://api.sendgrid.com/v3/mail/send", { method: "POST", headers: { Authorization: "Bearer " + (await val("SENDGRID_API_KEY")), "Content-Type": "application/json" },
        body: JSON.stringify({ personalizations: [{ to: to.map((email) => ({ email })) }], from: { email: fromEmail }, subject, content: [{ type: "text/plain", value: text }] }) });
      if (!r.ok) throw new Error("SendGrid " + r.status);
    } else {
      let nodemailer;
      try { nodemailer = require("nodemailer"); } catch (_) { throw new Error("SMTP_URL is set but the nodemailer package is not installed (npm i nodemailer)"); }
      await nodemailer.createTransport(await val("SMTP_URL")).sendMail({ from, to: to.join(", "), subject, text });
    }
    return { status: "sent", provider: p };
  }

  function settingsOf(school) {
    const n = (school && school.notifications) || {};
    return { emails: (Array.isArray(n.emails) ? n.emails : []).filter((e) => EMAIL.test(e)), on_callback: n.on_callback !== false, on_needs_attention: n.on_needs_attention !== false };
  }

  async function record(schoolId, callId, kind, recipients, subject, body, res) {
    await q("INSERT INTO platform.notification_log (school_id, call_id, kind, recipients, subject, body, status, provider, error) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [schoolId, callId || null, kind, recipients, subject, body.slice(0, 4000), res.status, res.provider || null, res.error || null]);
  }

  // A call was flagged. Never throws.
  async function callFlagged(callRow) {
    try {
      if (!callRow || !(callRow.needs_attention || callRow.callback_requested)) return null;
      const school = (await q("SELECT id, name, notifications FROM platform.schools WHERE id = $1", [callRow.school_id])).rows[0];
      if (!school) return null;
      const st = settingsOf(school);
      const kind = callRow.callback_requested ? "callback" : "needs_attention";
      const wanted = kind === "callback" ? st.on_callback : st.on_needs_attention;
      const platformTo = String(process.env.PLATFORM_ALERT_EMAILS || "").split(",").map((s) => s.trim()).filter((e) => EMAIL.test(e));
      const to = [...new Set([...(wanted ? st.emails : []), ...platformTo])];
      const msg = (await q("SELECT input FROM platform.call_actions WHERE school_id = $1 AND call_id = $2 AND kind = 'message' ORDER BY at DESC LIMIT 1", [callRow.school_id, callRow.id])).rows[0];
      const m = msg ? msg.input : null;
      const who = (m && m.caller_name) || callRow.caller_name || (callRow.direction === "inbound" ? callRow.from_number : callRow.to_number) || "A caller";
      const subject = (kind === "callback" ? "Callback requested: " : "Needs attention: ") + who + " (" + school.name + ")";
      const body = [
        kind === "callback" ? `${who} asked for a call back.` : `A call needs someone from the school to follow up.`,
        "",
        `Number: ${(m && m.callback_number) || (callRow.direction === "inbound" ? callRow.from_number : callRow.to_number) || "-"}`,
        m && m.message ? `Message: ${m.message}` : null,
        m && m.best_time ? `Best time: ${m.best_time}` : null,
        callRow.summary ? `Summary: ${callRow.summary}` : null,
        callRow.mood ? `Mood: ${callRow.mood}` : null,
        `Agent: ${callRow.agent_name || "-"}`,
        "",
        appUrl ? `Open the follow-ups: ${appUrl.replace(/\/$/, "")}/app/calls?tab=follow-ups` : null,
      ].filter((x) => x !== null).join("\n");
      if (!to.length) { await record(callRow.school_id, callRow.id, kind, [], subject, body, { status: "logged", provider: null, error: "no recipients set" }); return { status: "logged" }; }
      let res;
      try { res = await deliver(to, subject, body); } catch (e) { res = { status: "failed", provider: await provider(), error: String(e.message).slice(0, 200) }; log.warn("alert_email_failed", { msg: res.error }); }
      await record(callRow.school_id, callRow.id, kind, to, subject, body, res);
      return res;
    } catch (e) { log.warn("alert_failed", { code: e.code || e.name }); return null; }
  }

  async function sendTest(schoolId, to) {
    const list = (Array.isArray(to) ? to : [to]).filter((e) => EMAIL.test(e));
    if (!list.length) throw Object.assign(new Error("bad"), { status: 400, problems: ["Add at least one email address first."] });
    const subject = "Test alert from Voice Agents";
    const body = "This is a test. Callback and needs-attention alerts for this school will arrive like this.";
    let res;
    try { res = await deliver(list, subject, body); } catch (e) { res = { status: "failed", provider: await provider(), error: String(e.message).slice(0, 200) }; }
    await record(schoolId, null, "test", list, subject, body, res);
    return res;
  }

  async function recent(schoolId, limit = 20) {
    return (await q("SELECT id, call_id, kind, recipients, subject, body, status, provider, error, created_at FROM platform.notification_log WHERE school_id = $1 ORDER BY created_at DESC LIMIT $2", [schoolId, limit])).rows;
  }

  return { callFlagged, sendTest, recent, provider, settingsOf, EMAIL };
}

module.exports = { createNotifier };
