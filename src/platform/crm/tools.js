"use strict";
// CRM tools for agents on calls, gated by the agent's tool permissions:
//   lookup -> find_student_or_lead, check_availability
//   book   -> book_lesson_or_class, move_lesson, cancel_lesson, create_lead
//   update -> update_record, add_note_or_task
// Writes need a read-back and a clear "yes" from the caller, enforced here
// (not only asked in the prompt): the first call returns the summary to read
// back; the second call (confirmed: true, same details) runs only after the
// caller has said yes in a new turn.

const S = (description, extra = {}) => ({ type: "string", description, ...extra });
const DEFS = {
  find_student_or_lead: { perm: "lookup", description: "Find a student or lead in the school's CRM by phone, name or email. Returns their details and upcoming lessons.",
    properties: { phone: S("Phone number, any format"), name: S("Full or partial name"), email: S("Email address") } },
  check_availability: { perm: "lookup", description: "Find open lesson or class slots. Use before offering times.",
    properties: { date: S("YYYY-MM-DD, optional"), lesson_type: S("e.g. beginner lesson, road test prep"), location: S("Branch, optional") } },
  book_lesson_or_class: { perm: "book", write: true, description: "Book a lesson or class. Use a slot from check_availability.",
    properties: { person_id: S("Student or lead id from find_student_or_lead, if known"), name: S("Caller's full name if new"), phone: S("Caller's phone"), email: S("Email, optional"),
      start: S("Slot start, YYYY-MM-DDTHH:MM"), lesson_type: S("Type of lesson or class"), location: S("Branch"), notes: S("Anything the instructor should know") }, required: ["start"] },
  move_lesson: { perm: "book", write: true, description: "Move a booked lesson to a new time.", properties: { lesson_id: S("Lesson id"), start: S("New start, YYYY-MM-DDTHH:MM") }, required: ["lesson_id", "start"] },
  cancel_lesson: { perm: "book", write: true, description: "Cancel a booked lesson.", properties: { lesson_id: S("Lesson id"), reason: S("Why") }, required: ["lesson_id"] },
  create_lead: { perm: "book", write: true, description: "Save a new lead (someone interested who is not a student yet).",
    properties: { name: S("Full name"), phone: S("Phone"), email: S("Email"), interest: S("What they want") }, required: ["name"] },
  update_record: { perm: "update", write: true, description: "Update a student's or lead's details (name, email, address, preferred time, notes).",
    properties: { record_id: S("Student or lead id"), fields: { type: "object", description: "Fields to change", additionalProperties: { type: "string" } } }, required: ["record_id", "fields"] },
  add_note_or_task: { perm: "update", write: true, description: "Add a note to a student or lead, or create a follow-up task for the team.",
    properties: { person_id: S("Student or lead id, if known"), note: S("The note"), task: S("A task for the team, if any"), due_date: S("YYYY-MM-DD, for tasks") } },
};
const NAMES = Object.keys(DEFS);
const isCrmTool = (n) => NAMES.includes(n);
const isWrite = (n) => !!(DEFS[n] && DEFS[n].write);

function definitions(agentTools = {}) {
  return NAMES.filter((n) => agentTools[DEFS[n].perm]).map((n) => {
    const d = DEFS[n];
    const properties = { ...d.properties };
    if (d.write) properties.confirmed = { type: "boolean", description: "false the first time (you get a summary to read back). true only after the caller clearly said yes to that summary." };
    return { type: "function", name: n, description: d.description + (d.write ? " Always read the details back and get a clear yes first." : ""), parameters: { type: "object", properties, required: d.required || [] } };
  });
}

// The words the agent must read back.
function describe(name, a) {
  const when = (s) => { const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(s || ""); if (!m) return s || "the chosen time"; const d = new Date(m[1] + "T12:00:00Z"); const h = +m[2];
    return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }) + " at " + ((h % 12) || 12) + (m[3] !== "00" ? ":" + m[3] : "") + (h < 12 ? " AM" : " PM"); };
  switch (name) {
    case "book_lesson_or_class": return `Book ${a.lesson_type || "a lesson"} on ${when(a.start)}${a.location ? " at " + a.location : ""}${a.name ? " for " + a.name : ""}${a.phone ? ", phone " + a.phone : ""}.`;
    case "move_lesson": return `Move the lesson to ${when(a.start)}.`;
    case "cancel_lesson": return "Cancel the lesson" + (a.reason ? " (" + a.reason + ")" : "") + ".";
    case "create_lead": return `Save ${a.name}${a.phone ? ", phone " + a.phone : ""}${a.email ? ", email " + a.email : ""}${a.interest ? ", interested in " + a.interest : ""}.`;
    case "update_record": return "Update: " + Object.entries(a.fields || {}).map(([k, v]) => k.replace(/_/g, " ") + " to " + v).join(", ") + ".";
    case "add_note_or_task": return a.task ? `Create a task for the team: ${a.task}${a.due_date ? " by " + a.due_date : ""}.` : `Add a note: ${a.note}.`;
    default: return "";
  }
}

const YES = /\b(yes|yeah|yep|yup|sure|correct|right|confirm(ed)?|ok(ay)?|please do|go ahead|do it|sounds good|perfect|absolutely|exactly|that'?s (right|correct|fine|good))\b/i;
const NO = /\b(no|nope|not|don'?t|wait|actually|change|wrong|instead|hold on|cancel that)\b/i;
const saidYes = (text) => YES.test(text || "") && !NO.test(String(text || "").replace(/\b(no problem|not a problem)\b/gi, ""));

// Stable key for "the same details".
function detailsKey(name, args) {
  const { confirmed, ...rest } = args || {};
  const norm = (v) => (v && typeof v === "object" ? Object.keys(v).sort().reduce((o, k) => ((o[k] = norm(v[k])), o), {}) : typeof v === "string" ? v.trim().toLowerCase() : v);
  return name + ":" + JSON.stringify(norm(rest));
}

// Runs one tool against the adapter.
async function run(adapter, name, a) {
  switch (name) {
    case "find_student_or_lead": return adapter.find({ phone: a.phone, name: a.name, email: a.email });
    case "check_availability": return adapter.availability({ date: a.date, lesson_type: a.lesson_type, location: a.location });
    case "book_lesson_or_class": return adapter.book(a);
    case "move_lesson": return adapter.move(a);
    case "cancel_lesson": return adapter.cancel(a);
    case "create_lead": return adapter.createLead(a);
    case "update_record": return adapter.updateRecord(a);
    case "add_note_or_task": return adapter.addNote(a);
    default: throw new Error("unknown tool");
  }
}

module.exports = { definitions, describe, saidYes, detailsKey, run, isCrmTool, isWrite, NAMES, DEFS };
