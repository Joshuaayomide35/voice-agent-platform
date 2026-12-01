"use strict";
// Conversational flow agents and per-agent knowledge rules.
//
// A flow is a small graph the admin draws in the Agent Editor:
//   { global_prompt, start, nodes: [{ id, type, name, x, y, prompt, transitions: [{ id, condition, to }], kb_ids, data }] }
// Voice sessions (web calls, phone calls, Test agent) get ONE prompt: the
// global prompt plus every step written out as a state machine the model
// follows. compileFlow() builds it; agentPrompt() picks flow or single prompt.

const NODE_TYPES = ["conversation", "subagent", "function", "call_transfer", "press_digit", "logic_split", "agent_transfer", "sms", "extract_variable", "code", "ending", "note"];
const TYPE_LABEL = {
  conversation: "Conversation", subagent: "Subagent", function: "Function", call_transfer: "Call transfer", press_digit: "Press digit",
  logic_split: "Logic split", agent_transfer: "Agent transfer", sms: "In-call SMS", extract_variable: "Extract variable", code: "Code", ending: "Ending", note: "Note",
};
const ID = /^[A-Za-z0-9_-]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const E164 = /^\+[1-9]\d{6,14}$/;
const MAX_NODES = 60, MAX_TRANSITIONS = 8, MAX_PROMPT = 8000;
const KNOWLEDGE_DEFAULT = { mode: "school", strict: false, ids: [] };

const bad = (msg) => Object.assign(new Error("bad_request"), { status: 400, problems: [msg] });
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const num = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);

// Starter flow for a new "Conversational flow" agent.
function starterFlow(globalPrompt = "") {
  return {
    global_prompt: globalPrompt || "You are the voice assistant for {{school_name}}, a driving school. Be warm and brief. Ask one question at a time.",
    start: "welcome",
    nodes: [
      { id: "welcome", type: "conversation", name: "Welcome", x: 80, y: 80, prompt: "Greet the caller and find out what they need.", kb_ids: [], data: {},
        transitions: [{ id: "t1", condition: "The caller has a question about lessons, prices or the school", to: "answer" }, { id: "t2", condition: "The caller is done", to: "goodbye" }] },
      { id: "answer", type: "conversation", name: "Answer questions", x: 400, y: 40, prompt: "Answer from the knowledge base. If you can't find the answer, offer to take a message.", kb_ids: [], data: {},
        transitions: [{ id: "t3", condition: "The caller has no more questions", to: "goodbye" }] },
      { id: "goodbye", type: "ending", name: "Goodbye", x: 400, y: 240, prompt: "", kb_ids: [], data: { message: "Thanks for calling {{school_name}}. Have a great day!" }, transitions: [] },
    ],
  };
}

// From scratch: one empty step to start from.
function blankFlow() {
  return { global_prompt: "", start: "start", nodes: [{ id: "start", type: "conversation", name: "Begin", x: 120, y: 120, prompt: "", kb_ids: [], data: {}, transitions: [] }] };
}

// Validates and normalises a flow from the editor. Throws 400 with a plain message.
function cleanFlow(f) {
  if (f == null) return null;
  if (typeof f !== "object" || Array.isArray(f)) throw bad("The flow could not be read.");
  const nodes = Array.isArray(f.nodes) ? f.nodes : [];
  if (nodes.length > MAX_NODES) throw bad(`A flow can have at most ${MAX_NODES} steps.`);
  const ids = new Set();
  const out = nodes.map((n) => {
    if (!n || typeof n !== "object") throw bad("A step in the flow could not be read.");
    const id = String(n.id || "");
    if (!ID.test(id)) throw bad("Every step needs a short id (letters, numbers, - or _).");
    if (ids.has(id)) throw bad(`Two steps share the id "${id}".`);
    ids.add(id);
    if (!NODE_TYPES.includes(n.type)) throw bad(`Unknown step type "${String(n.type).slice(0, 30)}".`);
    const prompt = str(n.prompt, MAX_PROMPT + 1);
    if (prompt.length > MAX_PROMPT) throw bad(`The instructions of "${str(n.name, 60) || id}" are too long (max ${MAX_PROMPT} characters).`);
    const tr = Array.isArray(n.transitions) ? n.transitions : [];
    if (tr.length > MAX_TRANSITIONS) throw bad(`"${str(n.name, 60) || id}" has more than ${MAX_TRANSITIONS} transitions.`);
    return {
      id, type: n.type, name: str(n.name, 60).trim() || TYPE_LABEL[n.type],
      x: Math.max(-5000, Math.min(5000, num(n.x))), y: Math.max(-5000, Math.min(5000, num(n.y))),
      prompt,
      transitions: n.type === "note" || n.type === "ending" ? [] : tr.map((t, i) => ({ id: ID.test(String(t && t.id)) ? String(t.id) : "t" + (i + 1), condition: str(t && t.condition, 300).trim(), to: String((t && t.to) || "") })),
      kb_ids: [...new Set((Array.isArray(n.kb_ids) ? n.kb_ids : []).map(String).filter((x) => UUID.test(x)))].slice(0, 50),
      data: cleanData(n.type, n.data || {}, n.name || id),
    };
  });
  for (const n of out) for (const t of n.transitions) {
    if (!ids.has(t.to)) throw bad(`A transition in "${n.name}" points to a step that doesn't exist.`);
    if (!t.condition) throw bad(`Every transition in "${n.name}" needs a condition, like "The caller wants to book".`);
  }
  const steps = out.filter((n) => n.type !== "note");
  const start = ids.has(String(f.start)) && out.find((n) => n.id === f.start).type !== "note" ? String(f.start) : (steps[0] ? steps[0].id : "");
  return { global_prompt: str(f.global_prompt, 20000), start, nodes: out };
}

function cleanData(type, d, name) {
  switch (type) {
    case "function": {
      const tool = str(d.tool, 60).replace(/[^A-Za-z0-9_]/g, "");
      return { tool, description: str(d.description, 400), speak_during: str(d.speak_during, 200) };
    }
    case "call_transfer": {
      const number = str(d.number, 20).replace(/[\s().-]/g, "");
      if (number && !E164.test(number)) throw bad(`The transfer number in "${name}" must look like +15551234567.`);
      return { number };
    }
    case "press_digit": return { digits: str(d.digits, 20).replace(/[^0-9*#wW]/g, ""), when: str(d.when, 200) };
    case "agent_transfer": return { agent_id: UUID.test(String(d.agent_id || "")) ? String(d.agent_id) : "" };
    case "sms": return { message: str(d.message, 600) };
    case "extract_variable":
      return { variables: (Array.isArray(d.variables) ? d.variables : []).slice(0, 20).map((v) => ({ name: str(v && v.name, 40).replace(/[^A-Za-z0-9_]/g, ""), description: str(v && v.description, 200) })).filter((v) => v.name) };
    case "code": return { code: str(d.code, 4000) };
    case "ending": return { message: str(d.message, 600) };
    case "note": return { text: str(d.text, 2000) };
    default: return {};
  }
}

function cleanKnowledge(k) {
  const o = k && typeof k === "object" ? k : {};
  return {
    mode: o.mode === "selected" ? "selected" : "school",
    strict: !!o.strict,
    ids: [...new Set((Array.isArray(o.ids) ? o.ids : []).map(String).filter((x) => UUID.test(x)))].slice(0, 200),
  };
}

// Guides attached anywhere in this agent (agent level + any step).
function knowledgeIds(agent) {
  const k = cleanKnowledge(agent.knowledge);
  const ids = new Set(k.ids);
  if (agent.mode === "flow" && agent.flow) for (const n of agent.flow.nodes || []) for (const id of n.kb_ids || []) ids.add(id);
  return [...ids];
}

// Flow -> one prompt. titles: doc id -> title (for "knowledge for this step").
function compileFlow(flow, { titles = new Map(), agentNames = new Map(), rigid = false } = {}) {
  if (!flow || !Array.isArray(flow.nodes)) return "";
  const byId = new Map(flow.nodes.map((n) => [n.id, n]));
  const steps = flow.nodes.filter((n) => n.type !== "note");
  const start = byId.get(flow.start) || steps[0];
  const L = [];
  if (flow.global_prompt) L.push("# Global instructions", flow.global_prompt.trim(), "");
  L.push("# Conversation flow",
    `Follow this flow. Begin at the step "${start ? start.name : ""}". Stay in a step until one of its transitions applies, then move to the step it points to.`,
    "Never mention steps, flows or transitions to the caller. Global instructions apply in every step.",
    rigid ? "Rigid mode: only move along the transitions listed for the current step. Never skip steps or jump ahead, even if the caller changes topic; bring them back to the current step."
      : "Flex mode: if the caller clearly changes topic, you may go to whichever step fits best, then continue the flow from there.", "");
  for (const n of steps) {
    L.push(`## Step: ${n.name}${n === start ? " (start here)" : ""}`);
    const d = n.data || {};
    const lines = [];
    if (n.prompt) lines.push(n.prompt.trim());
    if (n.type === "subagent") lines.unshift("In this step you act as a focused specialist for the task below.");
    if (n.type === "function") lines.push(`Call the tool "${d.tool || "?"}" now${d.description ? ` (${d.description})` : ""}.${d.speak_during ? ` While it runs, say: "${d.speak_during}"` : ""} Then follow the transitions using its result.`);
    if (n.type === "call_transfer") lines.push(d.number ? `Tell the caller you are connecting them, then call transfer_to_human (number ${d.number}).` : "Tell the caller you are connecting them, then call transfer_to_human.");
    if (n.type === "press_digit") lines.push(`If you reach an automated phone menu${d.when ? ` (${d.when})` : ""}, press ${d.digits || "the right option"}.`);
    if (n.type === "agent_transfer") lines.push(`Hand the call to the agent "${agentNames.get(d.agent_id) || "the other agent"}" with transfer_to_agent.`);
    if (n.type === "sms") lines.push(`Offer to text the caller this message, and send it only if they agree: "${d.message || ""}"`);
    if (n.type === "extract_variable") lines.push("Collect these details from the caller, one at a time, and confirm them back: " + (d.variables || []).map((v) => `${v.name}${v.description ? ` (${v.description})` : ""}`).join(", ") + ".");
    if (n.type === "code") lines.push("This step is handled by the system; continue with the transitions." + (d.code ? ` (Logic: ${d.code.slice(0, 400)})` : ""));
    if (n.type === "logic_split") lines.unshift("Decide silently, without asking the caller, which transition applies.");
    if (n.type === "ending") lines.push(d.message ? `Say: "${d.message}" Then call end_call.` : "Say goodbye briefly, then call end_call.");
    const kb = (n.kb_ids || []).map((id) => titles.get(id)).filter(Boolean);
    if (kb.length) lines.push(`Knowledge for this step: ${kb.map((t) => `"${t}"`).join(", ")}. Use search_agent_knowledge (or search_site) to read it.`);
    L.push(...lines);
    if (n.transitions.length) {
      L.push("Transitions:");
      for (const t of n.transitions) { const to = byId.get(t.to); if (to && to.type !== "note") L.push(`- If ${t.condition.replace(/^if\s+/i, "")} → go to "${to.name}".`); }
    }
    L.push("");
  }
  return L.join("\n").trim();
}

// The rule added when "Strict knowledge base only" is on.
function strictBlock(agent, titles) {
  if (!cleanKnowledge(agent.knowledge).strict) return "";
  const list = [...titles.values()].slice(0, 40);
  return ["", "## Knowledge rules",
    "For facts about the school (courses, prices, packages, policies, locations, hours, instructors) rely ONLY on the knowledge base search tool and your other tools. Search before you answer such questions.",
    "If the knowledge base does not have the answer, say you don't have that information and offer to take a message. Never guess or make up prices, dates, names or policies.",
    list.length ? "Guides available to you: " + list.map((t) => `"${t}"`).join(", ") + "." : "No guides are attached to you yet, so offer to take a message for any school-specific question.",
  ].join("\n");
}

// The agent's own prompt: single prompt instructions, or the compiled flow.
function agentPrompt(agent, opts) {
  const rigid = !!(agent.settings && agent.settings.transition_mode === "rigid");
  return agent.mode === "flow" && agent.flow ? compileFlow(agent.flow, { ...opts, rigid }) : String(agent.instructions || "");
}

module.exports = { NODE_TYPES, TYPE_LABEL, KNOWLEDGE_DEFAULT, starterFlow, blankFlow, cleanFlow, cleanKnowledge, knowledgeIds, compileFlow, strictBlock, agentPrompt };
