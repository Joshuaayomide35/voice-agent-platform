"use strict";
// Tools Nicky always has when the feature behind them is available
// (on top of config/tools.json, which the client can edit).

const UPDATE_PROFILE = {
  type: "function",
  name: "update_profile",
  runs: "server",
  description:
    "Save what you have learned about this admin, so future sessions know them: how comfortable they are with technology, " +
    "their role, the trainings and steps they completed, where to start next time, the open follow-ups, and short notes. " +
    "Call it right after each training step is finished (add the step id to steps_completed, so their progress bar moves), " +
    "at the end of every training session (during the wrap-up), and whenever you learn something lasting. " +
    "Only send what changed. Never include passwords, card numbers or other private personal data. Do not mention this tool to the admin.",
  parameters: {
    type: "object",
    properties: {
      tech_level: { type: "string", enum: ["beginner", "comfortable", "advanced"], description: "How comfortable they are with software" },
      role: { type: "string", description: "Their role at the school, e.g. owner, office manager" },
      current_training: { type: "string", description: "The training session in progress, e.g. Training #2" },
      trainings_completed: { type: "array", items: { type: "string" }, description: "Trainings fully finished, e.g. [\"Training #1\"]" },
      steps_completed: { type: "array", items: { type: "string" }, description: "Step ids finished, e.g. [\"T1-06\", \"T1-07\"]" },
      next_session_start: { type: "string", description: "Where the next session should start: a step id like T2-05c, or Training #3" },
      follow_ups: { type: "array", items: { type: "string" }, description: "The current list of open follow-ups (replaces the old list)" },
      preferences: { type: "string", description: "How they like to be helped, e.g. short steps, voice, typing" },
      notes: { type: "string", description: "One or two short sentences worth remembering" },
    },
    required: [],
  },
};

const RUN_CRM_ACTION = {
  type: "function",
  name: "run_crm_action",
  runs: "client",
  description:
    "Do a task in the CRM for the admin, using one of the actions listed under ACTIONS YOU CAN DO. " +
    "First collect every required detail, read the details back and get a clear yes. Only then call this tool. " +
    "For a list from a spreadsheet the admin attached, one clear yes for the whole list is enough; then call it once per row. " +
    "Then tell the admin the result in one sentence.",
  parameters: {
    type: "object",
    properties: {
      action: { type: "string", description: "The action name from the list" },
      details: { type: "object", description: "The details for the action, using the field names from the list" },
    },
    required: ["action", "details"],
  },
};

const POINT_AT = {
  type: "function",
  name: "point_at",
  runs: "client",
  description:
    "Show the admin where something is on their screen: makes a button, field, tab, link or menu item glow for a few seconds. " +
    "Use it whenever you tell them to click or fill something that is on the page they are on now, like a trainer pointing at the screen. " +
    "Give the name exactly as it is written on the screen (use scan_page first if you are not sure). " +
    "If it is not found, just tell them where it is in words.",
  parameters: {
    type: "object",
    properties: { label: { type: "string", description: "The visible name of the button, field, tab or menu item, e.g. Add New, First Name, Locations" } },
    required: ["label"],
  },
};

const FILL_FORM = {
  type: "function",
  name: "fill_form",
  runs: "client",
  description:
    "Type values into fields on the page the admin is looking at (text boxes, drop-downs, tick boxes), like doing it with your own hands. " +
    "Use it when the admin asks you to fill something in for them. Field names are the labels written on the screen (use scan_page first to see them). " +
    "Dates as YYYY-MM-DD. Tick boxes: yes or no. This does NOT save: after filling, read the values back and ask before clicking the save button. " +
    "Never fill passwords or card numbers; ask the admin to type those.",
  parameters: {
    type: "object",
    properties: {
      fields: { type: "array", description: "The fields to fill", items: { type: "object", properties: {
        label: { type: "string", description: "The field's name on the screen, e.g. First Name" },
        value: { type: "string", description: "What to put in it" } }, required: ["label", "value"] } },
    },
    required: ["fields"],
  },
};

const CLICK_ON = {
  type: "function",
  name: "click_on",
  runs: "client",
  description:
    "Click a button, link, tab or menu item on the page for the admin, by its name on the screen. " +
    "Use it when the admin asks you to do it for them (open a form, switch tab, press Save). " +
    "Buttons that save, send, delete or change data (Save, Submit, Update, Delete, Send...) need a clear yes from the admin first: " +
    "say what will happen, wait for yes, then call with confirmed: true. Never click Delete or anything that cannot be undone without a very clear yes. " +
    "After a save, use scan_page to check the result and tell the admin.",
  parameters: {
    type: "object",
    properties: {
      label: { type: "string", description: "The name on the button, link or tab, e.g. Add New, Save, Edit" },
      near: { type: "string", description: "Only when several have the same name (Edit, Delete in a list): a word from the row you mean, e.g. the person's last name" },
      confirmed: { type: "boolean", description: "true only after the admin clearly said yes to this exact click" },
    },
    required: ["label"],
  },
};

// Training steps written in the prompt ("| T1-06 Company info | ..." or "T1-06 Company info: ..."),
// so the chat window can show "Training 1: 5 of 15 steps done".
function trainingSteps(prompt) {
  const steps = [], seen = new Set();
  const re = /^\s*\|?\s*(T(\d+)-\d+[a-z]?)\s+([^|:\n]{2,60}?)\s*(?:\||:)/gm;
  let m;
  while ((m = re.exec(String(prompt || "")))) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    steps.push({ id: m[1], training: Number(m[2]), title: m[3].trim() });
  }
  return steps;
}

// Where this admin stands: the training in progress, steps done and the next step.
function progressOf(steps, profile) {
  if (!steps.length) return null;
  const p = profile || {};
  const done = new Set((Array.isArray(p.steps_completed) ? p.steps_completed : []).map(String));
  const finished = new Set((Array.isArray(p.trainings_completed) ? p.trainings_completed : []).map((t) => Number(String(t).replace(/\D+/g, ""))));
  const numbers = [...new Set(steps.map((s) => s.training))].sort((a, b) => a - b);
  const cur = Number(String(p.current_training || "").replace(/\D+/g, "")) || numbers.find((n) => !finished.has(n)) || numbers[numbers.length - 1];
  const mine = steps.filter((s) => s.training === cur);
  if (!mine.length) return null;
  const all = finished.has(cur);
  const n = all ? mine.length : mine.filter((s) => done.has(s.id)).length;
  const next = all ? null : mine.find((s) => !done.has(s.id));
  return { training: cur, done: n, total: mine.length, next: next ? next.title : "", started: n > 0 || finished.size > 0 };
}

// Actions a CRM page offers (from NickyConfig.actions), cleaned for safety.
function cleanActions(list) {
  if (!Array.isArray(list)) return [];
  const s = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, n);
  return list.slice(0, 20).map((a) => a && typeof a === "object" ? {
    name: s(a.name, 40),
    label: s(a.label || a.name, 80),
    description: s(a.description, 300),
    fields: (Array.isArray(a.fields) ? a.fields : []).slice(0, 20).map((f) => f && typeof f === "object" ? {
      name: s(f.name, 40), label: s(f.label || f.name, 80), required: f.required === true, type: s(f.type || "text", 20),
      ...(Array.isArray(f.options) ? { options: f.options.slice(0, 20).map((o) => s(o, 60)) } : {}),
    } : null).filter((f) => f && /^[A-Za-z0-9_]{1,40}$/.test(f.name)),
  } : null).filter((a) => a && /^[a-z0-9_]{1,40}$/.test(a.name));
}

module.exports = { UPDATE_PROFILE, RUN_CRM_ACTION, POINT_AT, FILL_FORM, CLICK_ON, cleanActions, trainingSteps, progressOf };
