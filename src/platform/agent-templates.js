"use strict";
// Agent templates the platform admin makes (Milestone 2), next to the built-in ones in templates.js.
// A template is an agent file without anything that belongs to one school. Schools pick it in
// "New agent"; the new agent is a normal agent of that school from then on.
const crypto = require("crypto");
const { importAgent, exportAgent } = require("./agent-import");

const bad = (status, message) => Object.assign(new Error(message), { status, problems: [message] });
const str = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const SCHOOL_ONLY = ["transfer_number", "webhooks", "knowledge", "transfer_agent_ids", "working_hours"];
const KEY = /^tpl_([0-9a-f-]{36})$/;

// Keep what moves between schools; drop what belongs to the original school.
function bodyFrom(agent) {
  const f = exportAgent(agent);
  for (const k of SCHOOL_ONLY) delete f[k];
  if (f.flow && Array.isArray(f.flow.nodes)) f.flow = { ...f.flow, nodes: f.flow.nodes.map((n) => ({ ...n, kb_ids: [], data: n.type === "agent_transfer" ? { agent_id: "" } : n.data })) };
  delete f.exported_at;
  return f;
}

function createAgentTemplates({ pool, TYPES, CHAT_TYPES }) {
  const q = (sql, args) => pool.query(sql, args);
  const row = (r) => r && ({ id: r.id, key: "tpl_" + r.id, name: r.name, description: r.description, type: r.type, status: r.status, body: r.body,
    mode: r.body.mode || "single_prompt", provider: r.body.provider || null, created_at: r.created_at, updated_at: r.updated_at, by_name: r.by_name || null });
  const cleanType = (t) => (TYPES.includes(t) && !CHAT_TYPES.includes(t) ? t : "custom");

  async function list({ all = false } = {}) {
    const r = await q(`SELECT t.*, u.name AS by_name FROM platform.agent_templates t LEFT JOIN platform.users u ON u.id = t.created_by
      WHERE t.school_id IS NULL AND ($1 OR t.status = 'active') ORDER BY t.name`, [all]);
    return r.rows.map(row);
  }
  async function get(id) {
    const r = await q("SELECT * FROM platform.agent_templates WHERE id = $1 AND school_id IS NULL", [id]);
    return row(r.rows[0]);
  }
  // From a key like "tpl_<uuid>": the template, if it's active.
  async function byKey(key) {
    const m = KEY.exec(String(key || ""));
    if (!m) return null;
    const t = await get(m[1]);
    return t && t.status === "active" ? t : null;
  }

  // Check a body by reading it the same way an imported file is read.
  function checkBody(body, agentInput) {
    const r = importAgent({ ...body, format: "dss-voice-agent" });
    const input = agentInput({ ...r.input, name: "Template check" }, { partial: true });
    if (input.mode === "flow" && !input.flow) throw bad(400, "A flow template needs at least one step.");
    return input;
  }

  async function create(b, { userId, agent, agentInput }) {
    const name = str(b.name, 80);
    if (!name) throw bad(400, "Give the template a name.");
    let body;
    if (agent) body = bodyFrom(agent);
    else {
      body = { format: "dss-voice-agent", version: 1, mode: "single_prompt", provider: b.provider === "grok" ? "grok" : "openai",
        greeting: str(b.greeting, 600), instructions: String(b.instructions || "").slice(0, 20000), language: b.language || "auto",
        tools: b.tools && typeof b.tools === "object" ? b.tools : { lookup: true, book: true, update: false, transfer: false, take_message: true } };
      if (!body.instructions.trim()) throw bad(400, "Write the agent's instructions.");
    }
    checkBody(body, agentInput);
    const id = crypto.randomUUID();
    await q(`INSERT INTO platform.agent_templates (id, name, description, type, body, created_by) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, name, str(b.description, 300), cleanType(b.type || (agent && agent.type)), JSON.stringify(body), userId || null]);
    return get(id);
  }

  async function update(id, b, { agentInput }) {
    const t = await get(id);
    if (!t) return null;
    const body = { ...t.body };
    for (const k of ["greeting", "instructions", "provider", "voice", "openai_voice", "language", "tools", "max_minutes"]) if (b[k] !== undefined) body[k] = b[k];
    checkBody(body, agentInput);
    const name = b.name !== undefined ? str(b.name, 80) : t.name;
    if (!name) throw bad(400, "Give the template a name.");
    const status = b.status === undefined ? t.status : b.status === "hidden" ? "hidden" : "active";
    await q(`UPDATE platform.agent_templates SET name = $2, description = $3, type = $4, body = $5, status = $6, updated_at = now() WHERE id = $1 AND school_id IS NULL`,
      [id, name, b.description !== undefined ? str(b.description, 300) : t.description, b.type !== undefined ? cleanType(b.type) : t.type, JSON.stringify(body), status]);
    return get(id);
  }
  async function remove(id) {
    const r = await q("DELETE FROM platform.agent_templates WHERE id = $1 AND school_id IS NULL", [id]);
    return r.rowCount > 0;
  }

  // The agent input for a new agent from this template (same checks as an import).
  function inputFor(t, agentInput, name) {
    const r = importAgent({ ...t.body, format: "dss-voice-agent" });
    const input = { ...agentInput({ ...r.input, name: str(name, 80) || t.name }, { partial: true }), type: cleanType(t.type) };
    if (input.mode !== "flow") delete input.flow;
    return input;
  }

  return { list, get, byKey, create, update, remove, inputFor };
}

module.exports = { createAgentTemplates, bodyFrom };
