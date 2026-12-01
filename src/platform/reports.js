"use strict";
// Phase 5 reports: Analytics, Usage & Cost, Live Now and the Follow-ups queue.
//
//   GET  /platform/api/reports/analytics?school=&agent=&channel=&from=&to=&bucket=
//   GET  /platform/api/reports/usage?school=&agent=&channel=&from=&to=&group=[&format=csv]
//   GET  /platform/api/reports/rates?school=            PUT (platform admins)
//   POST /platform/api/reports/rates/recalculate        (platform admins)
//   GET  /platform/api/reports/live?school=
//   GET  /platform/api/reports/live/:key                live transcript
//   POST /platform/api/reports/live/:key/takeover       { number }  (phone calls)
//   POST /platform/api/reports/live/:key/listen         501 for now (hook)
//   GET  /platform/api/reports/follow-ups?school=&state=open|handled
//   POST /platform/api/reports/follow-ups/:callId/handled    { handled: true|false }
//   GET|PUT /platform/api/schools/:sid/notifications, POST .../notifications/test
//
// School scope: school admins and staff always get their own school, whatever
// "school" says. Platform admins pass a school id, or "all" (or nothing while
// not viewing as a school) for every school.
const log = require("../log");
const { access } = require("./tenancy");
const { liveMood } = require("./live-mood");

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const E164 = /^\+[1-9]\d{6,14}$/;
const bad = (status, ...problems) => Object.assign(new Error("bad_request"), { status, problems });

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000) + 1;

// Which school(s) a report covers. Returns a school id, or null for all schools.
function scopeOf(ctx, requested) {
  if (!ctx.isSuper) return ctx.homeSchoolId;
  if (requested === "all") return null;
  if (requested && UUID.test(requested)) return requested;
  return ctx.actingSchoolId || null;
}

function rangeOf(sp, now = new Date()) {
  let to = DATE.test(sp.get("to") || "") ? sp.get("to") : iso(now);
  let from = DATE.test(sp.get("from") || "") ? sp.get("from") : addDays(to, -6);
  if (from > to) [from, to] = [to, from];
  if (daysBetween(from, to) > 400) from = addDays(to, -399);
  const n = daysBetween(from, to);
  return { from, to, days: n, prevFrom: addDays(from, -n), prevTo: addDays(from, -1) };
}

function createReports({ store, telephony, usage, notifier, send, readBody, now = () => new Date(), webSessions = () => [] }) {
  const pool = store.pool;
  const q = (t, p) => pool.query(t, p);

  // ---------- Analytics ----------
  function filters(schoolId, sp, vals) {
    const where = ["NOT c.is_test"];
    const add = (sql, v) => { vals.push(v); where.push(sql.replace("?", "$" + vals.length)); };
    if (schoolId) add("c.school_id = ?", schoolId);
    if (UUID.test(sp.get("agent") || "")) add("c.agent_id = ?", sp.get("agent"));
    if (["phone", "web"].includes(sp.get("channel"))) add("c.channel = ?", sp.get("channel"));
    return where.join(" AND ");
  }
  const BASE = (where) => `SELECT c.*, s.name AS school_name, (c.created_at AT TIME ZONE coalesce(s.timezone, 'UTC'))::date AS d
    FROM platform.calls c JOIN platform.schools s ON s.id = c.school_id WHERE ${where}`;
  const MISSED = "(c.status IN ('no_answer','busy','failed','canceled','voicemail') OR (c.duration_sec = 0 AND c.answered_at IS NULL))";
  const KPI_COLS = `count(*)::int AS calls, coalesce(sum(c.duration_sec), 0)::int AS seconds,
    count(*) FILTER (WHERE NOT ${MISSED})::int AS answered,
    count(*) FILTER (WHERE c.outcome = 'booked')::int AS bookings,
    count(*) FILTER (WHERE c.outcome IN ('booked', 'info_given'))::int AS successes,
    count(*) FILTER (WHERE ${MISSED})::int AS missed,
    count(*) FILTER (WHERE c.outcome = 'transferred')::int AS transferred,
    count(*) FILTER (WHERE c.needs_attention OR c.callback_requested)::int AS attention`;

  function kpis(row) {
    const r = row || {};
    const calls = r.calls || 0;
    return {
      calls, minutes: Math.round(((r.seconds || 0) / 60) * 10) / 10, answered: r.answered || 0, bookings: r.bookings || 0,
      success_rate: r.answered ? r.successes / r.answered : null,
      missed: r.missed || 0, transferred: r.transferred || 0,
      missed_transferred_rate: calls ? ((r.missed || 0) + (r.transferred || 0)) / calls : null,
      attention: r.attention || 0,
    };
  }

  async function analytics(schoolId, sp) {
    const rg = rangeOf(sp, now());
    const bucket = ["day", "week", "month"].includes(sp.get("bucket")) ? sp.get("bucket") : "day";
    const vals = [];
    const where = filters(schoolId, sp, vals);
    const n = vals.length;
    const P = (i) => "$" + (n + i);
    const all = [...vals, rg.from, rg.to];
    const prevAll = [...vals, rg.prevFrom, rg.prevTo];
    const inCur = `x.d BETWEEN ${P(1)} AND ${P(2)}`;
    const [cur, prev, series, reasons, moods, agents] = await Promise.all([
      q(`SELECT ${KPI_COLS.replace(/c\./g, "x.")} FROM (${BASE(where)}) x WHERE ${inCur}`, all),
      q(`SELECT ${KPI_COLS.replace(/c\./g, "x.")} FROM (${BASE(where)}) x WHERE ${inCur}`, prevAll),
      q(`SELECT date_trunc('${bucket}', x.d)::date::text AS bucket, count(*)::int AS calls, round(coalesce(sum(x.duration_sec), 0) / 60.0, 1)::float AS minutes
         FROM (${BASE(where)}) x WHERE ${inCur} GROUP BY 1 ORDER BY 1`, all),
      q(`SELECT coalesce(nullif(x.end_reason, ''), x.status) AS key, count(*)::int AS count FROM (${BASE(where)}) x WHERE ${inCur} GROUP BY 1 ORDER BY 2 DESC, 1`, all),
      q(`SELECT coalesce(x.mood, 'unknown') AS mood, count(*)::int AS count FROM (${BASE(where)}) x WHERE ${inCur} GROUP BY 1`, all),
      q(`SELECT x.agent_id, max(x.agent_name) AS agent_name, max(x.school_name) AS school_name, ${KPI_COLS.replace(/c\./g, "x.")},
           count(*) FILTER (WHERE x.mood = 'frustrated')::int AS frustrated, round(coalesce(sum(x.cost_cents), 0), 2)::float AS cost_cents
         FROM (${BASE(where)}) x WHERE ${inCur} GROUP BY x.agent_id ORDER BY calls DESC, agent_name`, all),
    ]);
    // Every bucket in the range, also the empty ones.
    const seen = new Map(series.rows.map((r) => [r.bucket, r]));
    const points = [];
    const start = new Date(rg.from + "T00:00:00Z");
    if (bucket === "week") start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    if (bucket === "month") start.setUTCDate(1);
    for (let d = start; iso(d) <= rg.to; ) {
      const k = iso(d);
      points.push(seen.get(k) || { bucket: k, calls: 0, minutes: 0 });
      if (bucket === "day") d.setUTCDate(d.getUTCDate() + 1);
      else if (bucket === "week") d.setUTCDate(d.getUTCDate() + 7);
      else d.setUTCMonth(d.getUTCMonth() + 1);
    }
    return {
      range: rg, bucket, school: schoolId,
      kpis: kpis(cur.rows[0]), previous: kpis(prev.rows[0]),
      series: points,
      end_reasons: reasons.rows,
      moods: ["happy", "neutral", "frustrated", "unknown"].map((m) => ({ mood: m, count: (moods.rows.find((r) => r.mood === m) || { count: 0 }).count })),
      agents: agents.rows.map((a) => ({ agent_id: a.agent_id, agent_name: a.agent_name || "Deleted agent", school_name: a.school_name, ...kpis(a),
        avg_sec: a.calls ? Math.round(a.seconds / a.calls) : 0, frustrated: a.frustrated, cost_cents: a.cost_cents })),
    };
  }

  async function filterOptions(ctx, schoolId) {
    const schools = ctx.isSuper ? (await q("SELECT id, name FROM platform.schools ORDER BY name")).rows : [];
    const agents = (await q(`SELECT a.id, a.name, s.name AS school_name FROM platform.agents a JOIN platform.schools s ON s.id = a.school_id
      WHERE ${schoolId ? "a.school_id = $1" : "true"} ORDER BY s.name, a.name LIMIT 500`, schoolId ? [schoolId] : [])).rows;
    return { schools, agents };
  }

  // ---------- Live Now ----------
  function phoneEntry(pc) {
    const c = pc.call;
    const log_ = pc.liveLog || [];
    const mood = liveMood(log_);
    const startedAt = new Date(pc.liveStarted || Date.now()).toISOString();
    return {
      key: "p_" + c.id, kind: "phone", call_id: c.id, school_id: c.school_id, school_name: pc.school ? pc.school.name : "",
      agent_name: pc.agent ? pc.agent.name : c.agent_name, channel: "phone", direction: c.direction,
      caller: (pc.caller && pc.caller.name) || c.caller_name || (c.direction === "inbound" ? c.from_number : c.to_number) || "Unknown caller",
      number: c.direction === "inbound" ? c.from_number : c.to_number,
      started_at: startedAt, state: pc.transferring ? "transferring" : pc.state, provider: pc.provider || null,
      mood: mood.mood, attention: mood.attention || !!c.needs_attention, attention_reason: mood.reason, turns: log_.length,
      can_takeover: pc.state === "live" && !pc.transferring, is_test: !!c.is_test,
    };
  }
  function webEntry(s) {
    const lg = s.liveLog || [];
    const mood = liveMood(lg);
    const id = s.identity || {};
    return {
      key: "w_" + s.id, kind: "web", call_id: null, school_id: s.platformSchoolId, school_name: s._schoolName || "",
      agent_name: s.agentName || "Nicky", channel: "web", direction: "inbound",
      caller: [id.firstName, id.username].filter(Boolean)[0] || (id.test ? "Test chat" : "Signed-in user"), number: null,
      started_at: new Date(s.startedAt).toISOString(), state: "live", provider: s.provider || null,
      mood: mood.mood, attention: mood.attention, attention_reason: mood.reason, turns: lg.length, can_takeover: false, is_test: !!id.test,
    };
  }
  const schoolNames = new Map();
  async function nameOf(id) {
    if (!id) return "";
    if (!schoolNames.has(id)) { const r = await q("SELECT name FROM platform.schools WHERE id = $1", [id]); schoolNames.set(id, r.rows[0] ? r.rows[0].name : ""); setTimeout(() => schoolNames.delete(id), 60000).unref?.(); }
    return schoolNames.get(id);
  }
  function liveObjects() {
    const out = [];
    if (telephony) for (const pc of telephony.live) if (pc.state !== "ended" && pc.call) out.push({ key: "p_" + pc.call.id, obj: pc, kind: "phone" });
    for (const s of webSessions()) if (s.state !== "ended" && s.startedAt && s.platformSchoolId) out.push({ key: "w_" + s.id, obj: s, kind: "web" });
    return out;
  }
  async function liveList(schoolId) {
    const items = [];
    for (const it of liveObjects()) {
      const sid = it.kind === "phone" ? it.obj.call.school_id : it.obj.platformSchoolId;
      if (schoolId && sid !== schoolId) continue;
      if (it.kind === "web") it.obj._schoolName = await nameOf(sid);
      items.push(it.kind === "phone" ? phoneEntry(it.obj) : webEntry(it.obj));
    }
    return items.sort((a, b) => a.started_at.localeCompare(b.started_at));
  }
  function liveFind(key) { return liveObjects().find((x) => x.key === key) || null; }

  // ---------- Follow-ups ----------
  async function followUps(schoolId, state, limit = 100) {
    const handled = state === "handled";
    const vals = [];
    const where = [handled ? "c.handled_at IS NOT NULL AND c.handled_at > now() - interval '30 days'" : "(c.needs_attention OR c.callback_requested) AND c.handled_at IS NULL"];
    if (schoolId) { vals.push(schoolId); where.push("c.school_id = $" + vals.length); }
    const r = await q(`SELECT c.id, c.school_id, s.name AS school_name, c.agent_name, c.channel, c.direction, c.from_number, c.to_number, c.caller_name,
        c.summary, c.mood, c.outcome, c.needs_attention, c.callback_requested, c.after_hours, c.duration_sec, c.created_at, c.handled_at,
        u.name AS handled_by_name, u.email AS handled_by_email,
        (SELECT a.input FROM platform.call_actions a WHERE a.school_id = c.school_id AND a.call_id = c.id AND a.kind = 'message' ORDER BY a.at DESC LIMIT 1) AS message
      FROM platform.calls c JOIN platform.schools s ON s.id = c.school_id LEFT JOIN platform.users u ON u.id = c.handled_by
      WHERE ${where.join(" AND ")} ORDER BY ${handled ? "c.handled_at" : "c.created_at"} DESC LIMIT ${Math.min(500, Number(limit) || 100)}`, vals);
    const count = await q(`SELECT count(*)::int AS n FROM platform.calls c WHERE (c.needs_attention OR c.callback_requested) AND c.handled_at IS NULL${schoolId ? " AND c.school_id = $1" : ""}`, schoolId ? [schoolId] : []);
    return { items: r.rows, open: count.rows[0].n };
  }

  // Marks a follow-up handled (or opens it again). Audited with who and when.
  async function markHandled(ctx, actor, callId, handled, auditFn) {
    const r = await q("SELECT id, school_id, needs_attention, callback_requested, handled_at FROM platform.calls WHERE id = $1", [callId]);
    const c = r.rows[0];
    if (!c) throw bad(404, "That call was not found.");
    access(ctx, c.school_id, "write");
    const at = now();
    if (handled) {
      await q("UPDATE platform.calls SET handled_at = $3, handled_by = $4, needs_attention = false WHERE school_id = $1 AND id = $2", [c.school_id, c.id, at, actor.id]);
    } else {
      await q("UPDATE platform.calls SET handled_at = NULL, handled_by = NULL, needs_attention = true WHERE school_id = $1 AND id = $2", [c.school_id, c.id]);
    }
    await auditFn(c.school_id, handled ? "call.handled" : "call.reopened", "call", c.id,
      { needs_attention: c.needs_attention, handled_at: c.handled_at }, handled ? { handled_at: at.toISOString(), handled_by: actor.email } : { needs_attention: true });
    return { id: c.id, handled, handled_at: handled ? at.toISOString() : null, handled_by_name: handled ? actor.name : null };
  }

  // ---------- routes ----------
  async function route(req, res, parts, ctx, actor, auditFn) {
    const m = req.method;
    const u = new URL(req.url, "http://x");
    const sp = u.searchParams;
    const what = parts[0];
    const schoolId = scopeOf(ctx, sp.get("school"));
    if (schoolId) access(ctx, schoolId, "read");

    if (what === "analytics" && m === "GET") {
      const [data, options] = await Promise.all([analytics(schoolId, sp), filterOptions(ctx, schoolId)]);
      return send(res, 200, { ...data, options });
    }
    if (what === "usage" && m === "GET") {
      const rg = rangeOf(sp, now());
      const group = ["day", "agent", "school", "provider"].includes(sp.get("group")) ? sp.get("group") : "day";
      if (group === "school" && !ctx.isSuper) throw bad(403, "Only platform admins can compare schools.");
      const rep = await usage.report({ schoolId, from: rg.from, to: rg.to, group, agentId: UUID.test(sp.get("agent") || "") ? sp.get("agent") : null, channel: sp.get("channel") });
      if (sp.get("format") === "csv") {
        const body = usage.csv(rep, group);
        res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="usage-${group}-${rg.from}-to-${rg.to}.csv"`, "Cache-Control": "no-store" });
        return res.end(body);
      }
      const [rates, byDay] = await Promise.all([usage.ratesFor(schoolId), group === "day" ? null : usage.report({ schoolId, from: rg.from, to: rg.to, group: "day", channel: sp.get("channel") })]);
      return send(res, 200, { range: rg, group, school: schoolId, ...rep, rates, by_day: byDay ? byDay.rows : rep.rows });
    }
    if (what === "rates") {
      if (m === "GET") {
        const out = { platform: await usage.ratesFor(null), school: schoolId ? await usage.ratesFor(schoolId) : null, defaults: usage.defaults(), can_edit: !!ctx.isSuper };
        return send(res, 200, out);
      }
      if (!ctx.isSuper) throw bad(403, "Only platform admins can change rates.");
      if (parts[1] === "recalculate" && m === "POST") {
        const rows = await usage.recalc(schoolId);
        await auditFn(schoolId, "usage.recalculated", "usage", null, null, { rows });
        return send(res, 200, { ok: true, rows });
      }
      if (m === "PUT") {
        const b = await readBody(req);
        const target = b.scope === "school" ? schoolId : null;
        if (b.scope === "school" && !target) throw bad(400, "Pick a school first.");
        const before = await usage.ratesFor(target);
        await usage.setRates(target, b, actor);
        const after = await usage.ratesFor(target);
        await auditFn(target, "usage.rates_updated", "usage_rates", target, before, after);
        const rows = await usage.recalc(target);
        return send(res, 200, { rates: after, recalculated: rows });
      }
    }
    if (what === "live") {
      const key = parts[1];
      if (!key && m === "GET") return send(res, 200, { items: await liveList(schoolId), at: now().toISOString() });
      const it = key && liveFind(key);
      if (!it) return send(res, 404, { error: "not_found", problems: ["This conversation has ended."] });
      const sid = it.kind === "phone" ? it.obj.call.school_id : it.obj.platformSchoolId;
      access(ctx, sid, m === "GET" ? "read" : "write");
      if (!parts[2] && m === "GET") {
        if (it.kind === "web") it.obj._schoolName = await nameOf(sid);
        return send(res, 200, { item: it.kind === "phone" ? phoneEntry(it.obj) : webEntry(it.obj), transcript: (it.obj.liveLog || []).slice(-200) });
      }
      if (parts[2] === "takeover" && m === "POST") {
        if (it.kind !== "phone") throw bad(501, "Taking over a web chat is not available yet. Phone calls can be taken over.");
        const b = await readBody(req);
        const number = String(b.number || "").replace(/[\s().-]/g, "");
        if (!E164.test(number)) throw bad(400, "Enter the number to ring in international format, like +15551234567.");
        await auditFn(sid, "call.takeover", "call", it.obj.call.id, null, { number });
        it.obj.takeover(number, actor.name || actor.email).catch((e) => log.warn("takeover_failed", { code: e.code || e.name }));
        return send(res, 202, { ok: true });
      }
      if (parts[2] === "listen" && m === "POST") {
        return send(res, 501, { error: "not_available", problems: ["Listening in is not available yet. The live transcript updates every few seconds."] });
      }
    }
    if (what === "follow-ups") {
      if (!parts[1] && m === "GET") return send(res, 200, await followUps(schoolId, sp.get("state"), sp.get("limit")));
      if (UUID.test(parts[1] || "") && parts[2] === "handled" && m === "POST") {
        const b = await readBody(req);
        return send(res, 200, await markHandled(ctx, actor, parts[1], b.handled !== false, auditFn));
      }
    }
    return send(res, 404, { error: "not_found" });
  }

  // /platform/api/schools/:sid/notifications
  async function notifications(req, res, sid, parts, ctx, auditFn) {
    const m = req.method;
    const school = await store.school.get(sid);
    if (!school) return send(res, 404, { error: "not_found" });
    const row = (await q("SELECT notifications FROM platform.schools WHERE id = $1", [sid])).rows[0];
    const current = notifier.settingsOf({ notifications: row ? row.notifications : {} });
    if (!parts[0] && m === "GET") {
      return send(res, 200, { settings: current, provider: await notifier.provider(), log: await notifier.recent(sid, 15) });
    }
    if (!parts[0] && m === "PUT") {
      const b = await readBody(req);
      const emails = [...new Set((Array.isArray(b.emails) ? b.emails : String(b.emails || "").split(/[\s,;]+/)).map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
      const badOnes = emails.filter((e) => !notifier.EMAIL.test(e));
      if (badOnes.length) throw bad(400, "These addresses don't look right: " + badOnes.slice(0, 3).join(", "));
      if (emails.length > 20) throw bad(400, "Add up to 20 addresses.");
      const next = { emails, on_callback: b.on_callback !== false, on_needs_attention: b.on_needs_attention !== false };
      await q("UPDATE platform.schools SET notifications = $2 WHERE id = $1", [sid, JSON.stringify(next)]);
      await auditFn(sid, "school.notifications_updated", "school", sid, current, next);
      return send(res, 200, { settings: next });
    }
    if (parts[0] === "test" && m === "POST") {
      const r = await notifier.sendTest(sid, current.emails);
      await auditFn(sid, "school.notification_test", "school", sid, null, { status: r.status });
      return send(res, 200, { result: r, log: await notifier.recent(sid, 15) });
    }
    return send(res, 404, { error: "not_found" });
  }

  // A web chat ended: keep it in platform.calls (channel "web") so Analytics
  // and Usage see it. Only chats with a platform agent; never throws.
  async function recordWebChat(sess, reason) {
    try {
      if (!sess || !sess.platformSchoolId || !sess.startedAt) return null;
      const id = sess.identity || {};
      const seconds = Math.max(0, Math.round((Date.now() - sess.startedAt) / 1000));
      const lines = sess.liveLog || [];
      const mood = liveMood(lines);
      const call = await telephony.tel.calls.create(sess.platformSchoolId, {
        agent_id: sess.agentId || null, agent_name: sess.agentName || "", channel: "web", direction: "inbound", provider: sess.provider || null,
        status: "completed", is_test: !!id.test,
      });
      const started = new Date(sess.startedAt);
      await telephony.tel.calls.update(sess.platformSchoolId, call.id, {
        end_reason: reason, answered_at: started, ended_at: now(), duration_sec: seconds, caller_name: [id.firstName, id.username].filter(Boolean)[0] || null,
        mood: lines.length >= 2 ? mood.mood : null, outcome: lines.some((l) => l.role === "user") ? "info_given" : "other",
        needs_attention: mood.mood === "frustrated",
      });
      await q("UPDATE platform.calls SET created_at = $3 WHERE school_id = $1 AND id = $2", [sess.platformSchoolId, call.id, started]);
      for (const l of lines.slice(-300)) await telephony.tel.calls.addMessage(sess.platformSchoolId, call.id, { role: l.role === "user" ? "user" : "agent", content: l.content, agent_name: l.role === "user" ? null : sess.agentName, at: l.at });
      await usage.rollupCall(sess.platformSchoolId, started);
      return call.id;
    } catch (e) { log.warn("web_chat_record_failed", { code: e.code || e.name }); return null; }
  }

  return { route, notifications, analytics, liveList, followUps, markHandled, recordWebChat, scopeOf, rangeOf };
}

module.exports = { createReports, scopeOf, rangeOf };
