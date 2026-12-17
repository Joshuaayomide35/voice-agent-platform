"use strict";
// Platform email: invite and password links, and alerts for callbacks and "needs attention" calls.
// Provider, first one configured (Key Vault / .env):
//   RESEND_API_KEY                    Resend (https://resend.com)
//   SENDGRID_API_KEY                  SendGrid
//   GMAIL_USER + GMAIL_APP_PASSWORD   a Gmail account with an app password
//   SMTP_URL                          smtp(s)://user:pass@host:port
// From: ALERT_FROM_EMAIL (e.g. "DSS Voice <alerts@danubenet.com>").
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
    if ((await val("GMAIL_USER")) && (await val("GMAIL_APP_PASSWORD"))) return "gmail";
    if (await val("SMTP_URL")) return "smtp";
    return null;
  }

  async function deliver(to, subject, text, html) {
    const p = await provider();
    const gmailUser = await val("GMAIL_USER");
    const from = process.env.ALERT_FROM_EMAIL || (p === "gmail" ? `DSS Voice <${gmailUser}>` : "DSS Voice <alerts@localhost>");
    if (!p) return { status: "logged", provider: null };
    if (p === "resend") {
      const r = await fetchImpl("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + (await val("RESEND_API_KEY")), "Content-Type": "application/json" }, body: JSON.stringify({ from, to, subject, text, ...(html ? { html } : {}) }) });
      if (!r.ok) throw new Error("Resend " + r.status);
    } else if (p === "sendgrid") {
      const m = /<([^>]+)>/.exec(from); const fromEmail = m ? m[1] : from;
      const r = await fetchImpl("https://api.sendgrid.com/v3/mail/send", { method: "POST", headers: { Authorization: "Bearer " + (await val("SENDGRID_API_KEY")), "Content-Type": "application/json" },
        body: JSON.stringify({ personalizations: [{ to: to.map((email) => ({ email })) }], from: { email: fromEmail }, subject, content: [{ type: "text/plain", value: text }, ...(html ? [{ type: "text/html", value: html }] : [])] }) });
      if (!r.ok) throw new Error("SendGrid " + r.status);
    } else {
      const nodemailer = require("nodemailer");
      const transport = p === "gmail"
        ? nodemailer.createTransport({ service: "gmail", auth: { user: gmailUser, pass: (await val("GMAIL_APP_PASSWORD")).replace(/\s+/g, "") } })
        : nodemailer.createTransport(await val("SMTP_URL"));
      await transport.sendMail({ from, to: to.join(", "), subject, text, ...(html ? { html } : {}) });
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
    const subject = "Test alert from DSS Voice";
    const body = "This is a test. Callback and needs-attention alerts for this school will arrive like this.";
    let res;
    try { res = await deliver(list, subject, body); } catch (e) { res = { status: "failed", provider: await provider(), error: String(e.message).slice(0, 200) }; }
    await record(schoolId, null, "test", list, subject, body, res);
    return res;
  }

  // Invite or password link for one person. Throws if no email service is set up or sending fails.
  // The log keeps who/when/what, never the link (it signs the person in).
  async function sendAccountEmail({ to, kind, link, name, schoolName, expiresInHours, schoolId = null }) {
    if (!(await provider())) throw Object.assign(new Error("no email service"), { code: "no_provider" });
    const m = accountEmail({ kind, link, name, schoolName, expiresInHours });
    let res;
    try { res = await deliver([to], m.subject, m.text, m.html); }
    catch (e) { res = { status: "failed", provider: await provider(), error: String(e.message).slice(0, 200) }; }
    await record(schoolId, null, kind === "invite" ? "invite" : "password_reset", [to], m.subject, m.logText, res).catch(() => {});
    if (res.status !== "sent") throw Object.assign(new Error(res.error || "send failed"), { code: "send_failed" });
    return res;
  }

  // Prepaid minutes ran low or out (Milestone 2): the school's admins, its alert emails and the platform.
  async function minutesLow(schoolId, balance, { empty = false } = {}) {
    try {
      const school = (await q("SELECT id, name, notifications FROM platform.schools WHERE id = $1", [schoolId])).rows[0];
      if (!school) return null;
      const admins = (await q("SELECT email FROM platform.users WHERE school_id = $1 AND role = 'school_admin' AND status = 'active'", [schoolId])).rows.map((r) => r.email);
      const platformTo = String(process.env.PLATFORM_ALERT_EMAILS || "").split(",").map((s) => s.trim());
      const to = [...new Set([...admins, ...settingsOf(school).emails, ...platformTo])].filter((e) => EMAIL.test(e));
      const mins = Math.max(0, Math.floor(Number(balance)));
      const subject = empty ? `No call minutes left: ${school.name}` : `Call minutes running low: ${school.name}`;
      const body = [
        empty ? `${school.name} has used all its prepaid minutes. New calls won't be answered until more minutes are added.` : `${school.name} has ${mins} prepaid minutes left.`,
        "",
        "Contact your DSS Voice platform admin to add more minutes.",
        appUrl ? `Check the balance: ${appUrl.replace(/\/$/, "")}/app/settings` : null,
      ].filter((x) => x !== null).join("\n");
      if (!to.length) { await record(schoolId, null, empty ? "minutes_empty" : "minutes_low", [], subject, body, { status: "logged", provider: null, error: "no recipients set" }); return { status: "logged" }; }
      let res;
      try { res = await deliver(to, subject, body); } catch (e) { res = { status: "failed", provider: await provider(), error: String(e.message).slice(0, 200) }; }
      await record(schoolId, null, empty ? "minutes_empty" : "minutes_low", to, subject, body, res);
      return res;
    } catch (e) { log.warn("minutes_alert_failed", { code: e.code || e.name }); return null; }
  }

  async function recent(schoolId, limit = 20) {
    return (await q("SELECT id, call_id, kind, recipients, subject, body, status, provider, error, created_at FROM platform.notification_log WHERE school_id = $1 ORDER BY created_at DESC LIMIT $2", [schoolId, limit])).rows;
  }

  return { callFlagged, sendTest, sendAccountEmail, minutesLow, recent, provider, settingsOf, EMAIL };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// The invite / password email: plain text plus a simple HTML version in DSS Voice's colours.
function accountEmail({ kind, link, name, schoolName, expiresInHours }) {
  const invite = kind === "invite";
  const hi = name ? `Hi ${name},` : "Hi,";
  const where = schoolName ? `${schoolName} on DSS Voice` : "DSS Voice";
  const subject = invite ? `You're invited to ${where}` : "Reset your DSS Voice password";
  const lead = invite
    ? `You've been added to ${where}, the voice and chat agent platform from DrivingSchoolSoftware.com. Set your password to sign in and set up your school's agents.`
    : "Someone asked to reset the password for this email on DSS Voice. If it was you, choose a new password below.";
  const action = invite ? "Set your password" : "Choose a new password";
  const hours = expiresInHours || (invite ? 72 : 2);
  const foot = `This link works for ${hours} hours and only once.` + (invite ? "" : " If you didn't ask for this, ignore this email; your password stays the same.");
  const text = [hi, "", lead, "", `${action}: ${link}`, "", foot, "", "DSS Voice"].join("\n");
  const logText = [hi, "", lead, "", `${action}: (link not stored)`, "", foot].join("\n");
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e4e4e7;border-radius:8px">
<tr><td style="padding:24px 28px 0;font-size:15px;font-weight:600;color:#005696">DSS Voice</td></tr>
<tr><td style="padding:16px 28px 0;font-size:18px;font-weight:600">${esc(subject)}</td></tr>
<tr><td style="padding:12px 28px 0;font-size:14px;line-height:1.55;color:#3f3f46">${esc(hi)}<br><br>${esc(lead)}</td></tr>
<tr><td style="padding:24px 28px"><a href="${esc(link)}" style="display:inline-block;background:#005696;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:6px">${esc(action)}</a></td></tr>
<tr><td style="padding:0 28px 24px;font-size:12px;line-height:1.5;color:#71717a">${esc(foot)}<br><br>If the button doesn't work, copy this address into your browser:<br><span style="word-break:break-all;color:#3f3f46">${esc(link)}</span></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, logText, html };
}

module.exports = { createNotifier, accountEmail };
