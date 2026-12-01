"use strict";
// Time rules, all in the school's time zone:
//   isOpen(hours, tz, now)            office hours for inbound calls
//   campaignWindow(campaign, tz, now) may a campaign dial right now? (schedule + quiet hours)

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

// Weekday, "HH:MM" and "YYYY-MM-DD" of `now` in `tz`.
function localParts(tz, now = new Date()) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: tz || "UTC", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  } catch (_) {
    return localParts("UTC", now);
  }
  const get = (t) => (parts.find((p) => p.type === t) || {}).value;
  const day = String(get("weekday") || "").slice(0, 3).toLowerCase();
  const hh = String(get("hour")).padStart(2, "0") === "24" ? "00" : String(get("hour")).padStart(2, "0");
  return { day, time: hh + ":" + get("minute"), date: get("year") + "-" + get("month") + "-" + get("day") };
}

// hours: { mon: { open, close } | null, ... }. No hours at all = always open.
function isOpen(hours, tz, now = new Date()) {
  if (!hours || typeof hours !== "object" || !Object.values(hours).some(Boolean)) return true;
  const { day, time } = localParts(tz, now);
  const h = hours[day];
  return !!(h && h.open && h.close && time >= h.open && time < h.close);
}

// Inside [start, end) where the range may wrap midnight ("20:00"-"09:00").
function inRange(time, start, end) {
  if (!start || !end || start === end) return false;
  return start < end ? time >= start && time < end : time >= start || time < end;
}

// -> { ok: true } or { ok: false, reason }
function campaignWindow(c, tz, now = new Date()) {
  const { day, time, date } = localParts(tz, now);
  const s = c.schedule || {};
  if (s.start_date && date < s.start_date) return { ok: false, reason: "not_started" };
  if (s.end_date && date > s.end_date) return { ok: false, reason: "ended" };
  if (Array.isArray(s.days) && s.days.length && !s.days.includes(day)) return { ok: false, reason: "day" };
  if (s.window_start && s.window_end && !inRange(time, s.window_start, s.window_end)) return { ok: false, reason: "window" };
  const q = c.quiet_hours || {};
  if (inRange(time, q.start, q.end)) return { ok: false, reason: "quiet_hours" };
  return { ok: true };
}

module.exports = { isOpen, campaignWindow, localParts, inRange, DAYS };
