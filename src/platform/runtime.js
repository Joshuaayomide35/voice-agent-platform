"use strict";
// Runs platform agents inside Nicky's existing chat relay.
//
// forSession(identity, baseSettings) decides which agent a chat uses:
//   - "Test agent" chats (signed test token with agentId): that agent.
//   - CRM chats (Nicky inside the CRM): the school's in-app assistant agent,
//     found by the CRM school id. No school or no agent = old Nicky behaviour.
// It returns the settings, instructions and a knowledge base limited to that
// agent's own guides + its school's shared guides + global guides.
const log = require("../log");
const { createKB } = require("../kb");
const { agentPrompt, strictBlock, knowledgeIds, cleanKnowledge } = require("./flow");
const { settingsBlock } = require("./agent-settings");

const DAYS = [["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"]];

function hoursBlock(agent, school) {
  const h = agent.working_hours || (school && school.working_hours) || {};
  const open = DAYS.filter(([d]) => h[d]).map(([d, l]) => `${l} ${h[d].open}–${h[d].close}`);
  if (!open.length && !agent.after_hours_message) return "";
  const lines = ["", "## Office hours"];
  if (open.length) lines.push(`The office is open (${(school && school.timezone) || "local time"}): ${open.join(", ")}. Closed on other days.`);
  if (agent.after_hours_message) lines.push(`When the office is closed and someone needs a person, say: "${agent.after_hours_message}" Then offer to take a message.`);
  return lines.join("\n");
}

function applyAgent(base, agent, school) {
  const schoolName = (school && school.name) || (base.placeholders && base.placeholders.school_name) || "";
  const fill = (t) => String(t || "").replace(/\{\{\s*school_name\s*\}\}/g, schoolName);
  const t = agent.tools || {};
  return {
    ...base,
    agentName: agent.name,
    voice: agent.voice,
    openaiVoice: agent.openai_voice,
    voiceProvider: agent.provider,
    fallbackProvider: agent.fallback_provider,
    language: agent.language,
    speed: agent.speed,
    maxMinutes: agent.max_minutes,
    greeting: agent.greeting ? `Start the conversation now by saying this opening line naturally, in your own voice, then wait: "${fill(agent.greeting)}"` : base.greeting,
    placeholders: { ...(base.placeholders || {}), school_name: schoolName },
    timezone: (school && school.timezone) || base.timezone,
    pageControl: t.update === true && base.pageControl !== false,
    crmActions: t.book === true || t.update === true,
  };
}

function createRuntime({ store }) {
  const cache = new Map(); // "school:agent" -> { stamp, kb }

  // The agent's knowledge, limited by its knowledge setting (see store.kb.forAgent).
  // agentOrId: the agent row (preferred: uses its attached guides) or its id.
  async function scoped(schoolId, agentOrId) {
    const agent = typeof agentOrId === "object" && agentOrId ? agentOrId : null;
    const agentId = agent ? agent.id : agentOrId;
    const k = agent ? { ...cleanKnowledge(agent.knowledge), ids: knowledgeIds(agent) } : null;
    const key = schoolId + ":" + agentId + ":" + (k ? k.mode + ":" + k.ids.join(",") : "school");
    const stamp = await store.kb.stamp(schoolId, agentId, k);
    const hit = cache.get(key);
    if (hit && hit.stamp === stamp) return hit;
    const rows = await store.kb.forAgent(schoolId, agentId, k);
    const items = rows.map((r) => ({ file: (r.folder ? r.folder + "/" : "") + r.name, raw: r.content }));
    const kb = createKB({ source: () => ({ stamp, items }) });
    kb.docs();
    if (cache.size > 500) cache.clear();
    const entry = { stamp, kb, rows, titles: new Map(rows.map((r) => [r.id, r.title || r.name])) };
    cache.set(key, entry);
    return entry;
  }
  async function kbFor(schoolId, agentOrId) { return (await scoped(schoolId, agentOrId)).kb; }

  // Prompt for a voice session: single prompt or compiled flow, office hours,
  // and the strict knowledge rule when it is on.
  async function promptFor(agent, school, { agentNames } = {}) {
    const s = await scoped(agent.school_id, agent);
    return { instructions: agentPrompt(agent, { titles: s.titles, agentNames }) + hoursBlock(agent, school) + strictBlock(agent, s.titles) + settingsBlock(agent), ...s };
  }

  async function forSession(identity, baseSettings) {
    let agent = null, school = null;
    if (identity.test) {
      if (!identity.agentId || !identity.platformSchoolId) return null;   // old "Try Nicky" page
      agent = await store.agents.get(identity.platformSchoolId, identity.agentId);
      if (!agent) return { error: "agent_not_found" };
      school = await store.school.get(identity.platformSchoolId);
    } else {
      school = await store.platform.schoolByCrmId(identity.schoolId);
      if (!school) return null;
      if (school.features && school.features.web_assistant === false) return { error: "assistant_off" };
      if (school.minutes_enabled && Number(school.minutes_balance) <= 0) return { error: "no_minutes" };
      agent = identity.audience === "student" ? await store.agents.studentAssistant(school.id) : await store.agents.inAppAssistant(school.id);
      if (!agent) return null;
      if (agent.status !== "active") return { error: "agent_paused" };
    }
    const p = await promptFor(agent, school);
    const kb = p.kb;
    const guides = kb.docs().length;
    log.info("agent_session", { agentType: agent.type, test: !!identity.test, guides });
    return {
      agent,
      settings: applyAgent(baseSettings, agent, school),
      instructions: p.instructions,
      // No guides in the database yet (before the migration): keep Nicky's file guides,
      // unless this agent picked its guides itself (then it gets exactly those).
      kb: guides || cleanKnowledge(agent.knowledge).mode === "selected" || agent.type === "student_assistant" ? kb : null,
    };
  }

  return { forSession, kbFor, promptFor, scoped };
}

module.exports = { createRuntime, applyAgent, hoursBlock };
