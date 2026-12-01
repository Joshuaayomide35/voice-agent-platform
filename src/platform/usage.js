"use strict";
// Usage & cost. platform.usage_daily is rebuilt from platform.calls (days in
// the school's time zone), priced with platform.usage_rates:
//   carrier: each started minute of a phone call (inbound or outbound rate)
//   AI:      seconds of voice model time, by provider (Grok / OpenAI)
// Web chats have no carrier part. Rates are US cents per minute.
const crypto = require("crypto");
const { rates: envRates } = require("./telephony/finalize");

const NUM = (v) => Math.round(Number(v || 0) * 1000) / 1000;
const RATE_KEYS = ["carrier_in", "carrier_out", "grok", "openai"];

function createUsage({ pool }) {
  const q = (t, p) => pool.query(t, p);

  function defaults() {
    const r = envRates();
    return { carrier_in: r.carrierIn, carrier_out: r.carrierOut, grok: r.grok, openai: r.openai };
  }
  // School override, else the platform row, else environment defaults.
  async function ratesFor(schoolId) {
    const r = await q("SELECT school_id, carrier_in::float, carrier_out::float, grok::float, openai::float, updated_at FROM platform.usage_rates WHERE school_id = $1 OR school_id IS NULL ORDER BY school_id NULLS LAST LIMIT 1", [schoolId || null]);
    const row = r.rows[0];
    return row ? { ...Object.fromEntries(RATE_KEYS.map((k) => [k, Number(row[k])])), source: row.school_id ? "school" : "platform", updated_at: row.updated_at } : { ...defaults(), source: "default" };
  }
  async function setRates(schoolId, rates, user) {
    for (const k of RATE_KEYS) {
      const v = Number(rates[k]);
      if (!Number.isFinite(v) || v < 0 || v > 1000) throw Object.assign(new Error("bad"), { status: 400, problems: ["Rates are cents per minute, 0 to 1000."] });
    }
    const vals = RATE_KEYS.map((k) => Number(rates[k]));
    if (schoolId) {
      await q(`INSERT INTO platform.usage_rates (id, school_id, carrier_in, carrier_out, grok, openai, updated_by) VALUES ($1,$2,$3,$4,$5,$6,$7)
        ON CONFLICT (school_id) WHERE school_id IS NOT NULL DO UPDATE SET carrier_in = $3, carrier_out = $4, grok = $5, openai = $6, updated_by = $7, updated_at = now()`, [crypto.randomUUID(), schoolId, ...vals, user ? user.id : null]);
    } else {
      const u = await q("UPDATE platform.usage_rates SET carrier_in = $1, carrier_out = $2, grok = $3, openai = $4, updated_by = $5, updated_at = now() WHERE school_id IS NULL", [...vals, user ? user.id : null]);
      if (!u.rowCount) await q("INSERT INTO platform.usage_rates (id, school_id, carrier_in, carrier_out, grok, openai, updated_by) VALUES ($1, NULL, $2,$3,$4,$5,$6)", [crypto.randomUUID(), ...vals, user ? user.id : null]);
    }
  }

  // Rebuild one school's days [from, to] (YYYY-MM-DD, school time zone).
  async function rollup(schoolId, from, to) {
    const s = (await q("SELECT timezone FROM platform.schools WHERE id = $1", [schoolId])).rows[0];
    if (!s) return 0;
    const r = await ratesFor(schoolId);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM platform.usage_daily WHERE school_id = $1 AND day BETWEEN $2 AND $3", [schoolId, from, to]);
      const ins = await client.query(`
        INSERT INTO platform.usage_daily (school_id, day, agent_id, agent_name, channel, direction, provider, calls, answered, ai_seconds, carrier_minutes, ai_cents, carrier_cents, total_cents)
        SELECT school_id, d, agent_id, max(agent_name), channel, direction, coalesce(provider, ''), count(*)::int,
               count(*) FILTER (WHERE duration_sec > 0)::int,
               sum(duration_sec)::int,
               sum(CASE WHEN channel = 'phone' AND duration_sec > 0 THEN ceil(duration_sec / 60.0) ELSE 0 END)::int,
               round(sum(CASE WHEN openai_cost_usd IS NOT NULL THEN openai_cost_usd * 100 ELSE duration_sec / 60.0 * CASE WHEN provider = 'openai' THEN $5::numeric ELSE $6::numeric END END)::numeric, 3),
               round(sum(CASE WHEN channel = 'phone' AND duration_sec > 0 THEN ceil(duration_sec / 60.0) * (CASE WHEN direction = 'outbound' THEN $7::numeric ELSE $8::numeric END) ELSE 0 END)::numeric, 3),
               0
        FROM (SELECT *, (created_at AT TIME ZONE $4::text)::date AS d FROM platform.calls WHERE school_id = $1) c
        WHERE d BETWEEN $2::date AND $3::date
        GROUP BY school_id, d, agent_id, channel, direction, coalesce(provider, '')`,
      [schoolId, from, to, s.timezone || "UTC", r.openai, r.grok, r.carrier_out, r.carrier_in]);
      await client.query("UPDATE platform.usage_daily SET total_cents = ai_cents + carrier_cents WHERE school_id = $1 AND day BETWEEN $2 AND $3", [schoolId, from, to]);
      await client.query("COMMIT");
      return ins.rowCount;
    } catch (e) { await client.query("ROLLBACK").catch(() => {}); throw e; }
    finally { client.release(); }
  }
  // The day of a timestamp in the school's zone, then roll that day up.
  async function rollupCall(schoolId, at) {
    const r = await q("SELECT ($2::timestamptz AT TIME ZONE coalesce(timezone, 'UTC'))::date::text AS d FROM platform.schools WHERE id = $1", [schoolId, at || new Date()]);
    if (r.rows[0]) await rollup(schoolId, r.rows[0].d, r.rows[0].d);
  }
  // After a rate change: rebuild everything for one school (or all).
  async function recalc(schoolId) {
    const schools = schoolId ? [schoolId] : (await q("SELECT id FROM platform.schools")).rows.map((x) => x.id);
    let n = 0;
    for (const id of schools) {
      const r = await q("SELECT min((c.created_at AT TIME ZONE coalesce(s.timezone,'UTC'))::date)::text AS a, max((c.created_at AT TIME ZONE coalesce(s.timezone,'UTC'))::date)::text AS b FROM platform.calls c JOIN platform.schools s ON s.id = c.school_id WHERE c.school_id = $1", [id]);
      if (r.rows[0].a) n += await rollup(id, r.rows[0].a, r.rows[0].b);
    }
    return n;
  }

  // Report rows. schoolId null = every school (platform admins). group: day | agent | school | provider
  async function report({ schoolId, from, to, group = "day", agentId, channel }) {
    const where = ["u.day BETWEEN $1 AND $2"], vals = [from, to];
    if (schoolId) { vals.push(schoolId); where.push("u.school_id = $" + vals.length); }
    if (agentId) { vals.push(agentId); where.push("u.agent_id = $" + vals.length); }
    if (channel === "phone" || channel === "web") { vals.push(channel); where.push("u.channel = $" + vals.length); }
    const key = { day: "u.day::text", agent: "coalesce(u.agent_name, '')", school: "s.name", provider: "CASE WHEN u.channel = 'web' THEN 'web/' ELSE 'phone/' END || coalesce(nullif(u.provider, ''), 'none')" }[group] || "u.day::text";
    const r = await q(`SELECT ${key} AS key, ${group === "agent" ? "max(s.name) AS school," : group === "day" ? "" : ""}
        sum(u.calls)::int AS calls, sum(u.answered)::int AS answered, sum(u.ai_seconds)::int AS ai_seconds, sum(u.carrier_minutes)::int AS carrier_minutes,
        sum(u.ai_seconds) FILTER (WHERE u.provider = 'grok')::int AS grok_seconds, sum(u.ai_seconds) FILTER (WHERE u.provider = 'openai')::int AS openai_seconds,
        round(sum(u.ai_cents), 3)::float AS ai_cents, round(sum(u.carrier_cents), 3)::float AS carrier_cents, round(sum(u.total_cents), 3)::float AS total_cents
      FROM platform.usage_daily u JOIN platform.schools s ON s.id = u.school_id
      WHERE ${where.join(" AND ")} GROUP BY 1 ORDER BY ${group === "day" ? "1" : "total_cents DESC, 1"}`, vals);
    const rows = r.rows.map((x) => ({ ...x, grok_seconds: x.grok_seconds || 0, openai_seconds: x.openai_seconds || 0 }));
    const totals = rows.reduce((t, x) => { for (const k of ["calls", "answered", "ai_seconds", "carrier_minutes", "grok_seconds", "openai_seconds", "ai_cents", "carrier_cents", "total_cents"]) t[k] = NUM((t[k] || 0) + x[k]); return t; }, {});
    return { rows, totals };
  }

  function csv({ rows, totals }, group) {
    const head = [group === "day" ? "date" : group, "calls", "answered", "ai_minutes", "grok_minutes", "openai_minutes", "phone_minutes", "ai_cost_usd", "phone_cost_usd", "total_cost_usd"];
    const esc = (v) => { const s = String(v == null ? "" : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const line = (k, x) => [k, x.calls, x.answered, (x.ai_seconds / 60).toFixed(2), (x.grok_seconds / 60).toFixed(2), (x.openai_seconds / 60).toFixed(2), x.carrier_minutes,
      (x.ai_cents / 100).toFixed(4), (x.carrier_cents / 100).toFixed(4), (x.total_cents / 100).toFixed(4)].map(esc).join(",");
    return [head.join(","), ...rows.map((x) => line(x.key, x)), line("TOTAL", { calls: 0, answered: 0, ai_seconds: 0, grok_seconds: 0, openai_seconds: 0, carrier_minutes: 0, ai_cents: 0, carrier_cents: 0, total_cents: 0, ...totals })].join("\r\n") + "\r\n";
  }

  // Safety net: every so often rebuild yesterday and today for schools with
  // recent calls (call end already does this; this catches anything missed).
  let timer = null;
  async function catchUp() {
    const r = await q(`SELECT s.id, ((now() AT TIME ZONE coalesce(s.timezone,'UTC'))::date - 1)::text AS a, (now() AT TIME ZONE coalesce(s.timezone,'UTC'))::date::text AS b
      FROM platform.schools s WHERE EXISTS (SELECT 1 FROM platform.calls c WHERE c.school_id = s.id AND c.created_at > now() - interval '2 days')`);
    for (const x of r.rows) await rollup(x.id, x.a, x.b);
    return r.rowCount;
  }
  function startWorker(ms = 3600000) {
    if (timer) return;
    const run = () => catchUp().catch((e) => require("../log").warn("usage_rollup_failed", { code: e.code || e.name }));
    setTimeout(run, 30000).unref?.();
    timer = setInterval(run, ms); timer.unref?.();
  }
  function stopWorker() { clearInterval(timer); timer = null; }

  return { ratesFor, setRates, rollup, rollupCall, recalc, report, csv, defaults, catchUp, startWorker, stopWorker, RATE_KEYS };
}

module.exports = { createUsage };
