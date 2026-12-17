"use strict";
// Inbound routing: dialled number -> school -> assigned agent -> office hours.
const { isOpen } = require("./hours");

// -> { ok: false, reason } | { ok: true, number, school, agent, open, mode }
// mode: "normal" (open), "after_hours" (closed, the agent plays the after-hours
// message and takes a message), "closed" (closed, no message taking: say the
// after-hours message and hang up).
async function routeInbound({ store, tel, to, now = new Date() }) {
  const number = await tel.numbers.byE164(to);
  if (!number) return { ok: false, reason: "unknown_number" };
  if (number.status !== "active") return { ok: false, reason: "number_disabled", number };
  const school = await store.school.get(number.school_id);
  if (!school || school.status !== "active") return { ok: false, reason: "school_paused", number };
  // Prepaid minutes used up: new calls stop until the platform admin adds more.
  if (school.minutes_enabled && Number(school.minutes_balance) <= 0) return { ok: false, reason: "no_minutes", number, school };
  // The phone switch only decides whether the school's own admins manage numbers. A number the
  // platform admin set up keeps answering; to stop calls, disable the number or pause the school.
  const agent = number.agent_id ? await store.agents.get(number.school_id, number.agent_id) : null;
  if (!agent || agent.status !== "active") return { ok: false, reason: "no_agent", number, school };
  const open = isOpen(agent.working_hours || school.working_hours, school.timezone, now);
  const mode = open ? "normal" : agent.tools && agent.tools.take_message ? "after_hours" : "closed";
  return { ok: true, number, school, agent, open, mode };
}

const fillSchool = (t, school) => String(t || "").replace(/\{\{\s*school_name\s*\}\}/g, (school && school.name) || "");

function afterHoursLine(agent, school) {
  return fillSchool(agent.after_hours_message, school) || `Thanks for calling ${(school && school.name) || "us"}. We're closed right now. Please call back during office hours.`;
}

module.exports = { routeInbound, afterHoursLine, fillSchool };
