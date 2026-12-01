"use strict";
// Imports a Retell agent (prompt, greeting, voice, knowledge, n8n webhooks) as a
// platform agent for side-by-side testing on a TEST number. Safe to run again:
// the agent is found by name in the school and saved as a new version.
//   node scripts/retell-import.js migrations/retell/core-driving-school.json [--dry-run]
// Needs DATABASE_URL. See docs/RETELL-MIGRATION.md.
const fs = require("fs");
const path = require("path");
const config = require("../src/config");
const { createStore } = require("../src/platform/store");
const { agentInput, cleanWebhooks } = require("../src/platform/agents-api");
const { telephonyStore } = require("../src/platform/telephony/store");

(async () => {
  const file = process.argv[2];
  const dry = process.argv.includes("--dry-run");
  if (!file) { console.error("Usage: node scripts/retell-import.js <template.json> [--dry-run]"); process.exit(1); }
  const dir = path.dirname(path.resolve(file));
  const t = JSON.parse(fs.readFileSync(file, "utf8"));
  const read = (f) => fs.readFileSync(path.resolve(dir, f), "utf8");

  // Validate everything first, with the same rules as the admin.
  const a = { ...t.agent };
  const instructions = a.prompt_file ? read(a.prompt_file) : a.instructions || "";
  delete a.prompt_file;
  const input = agentInput({ ...a, instructions, webhooks: t.webhooks || [], transfer_agent_ids: [] }, { partial: false });
  cleanWebhooks(t.webhooks || []);
  const docs = (t.knowledge || []).map((k) => ({ folder: k.folder || "Retell", name: path.basename(k.file), format: /\.json$/i.test(k.file) ? "json" : /\.txt$/i.test(k.file) ? "txt" : "md", content: read(k.file) }));
  const num = t.test_number && t.test_number.e164 ? t.test_number : null;
  if (num && !/^\+[1-9]\d{6,14}$/.test(num.e164)) throw new Error("test_number.e164 must be in international format");
  console.log(`Agent "${input.name}": ${instructions.length} characters of instructions, ${input.webhooks.length} webhooks, ${docs.length} knowledge files${num ? ", test number " + num.e164 : ""}.`);
  if (dry) { console.log("Dry run: nothing saved."); return; }

  const store = createStore({ connectionString: config.env.databaseUrl });
  if (!store) throw new Error("DATABASE_URL is not set.");
  const tel = telephonyStore((q, p) => store.pool.query(q, p));
  try {
    const school = await store.platform.schoolByCrmId(t.school.crm_school_id);
    if (!school) throw new Error(`No school with CRM id ${t.school.crm_school_id}. Create it in Schools first.`);
    const existing = (await store.agents.list(school.id)).find((x) => x.name.toLowerCase() === input.name.toLowerCase());
    const agent = existing
      ? (await store.agents.update(school.id, existing.id, input, null, "Re-imported from Retell")).agent
      : await store.agents.create(school.id, { ...input, note: "Imported from Retell" }, null);
    console.log((existing ? "Updated" : "Created") + ` agent ${agent.name} (v${agent.version}).`);
    const have = new Map((await store.kb.list(school.id, { agentId: agent.id })).map((d) => [d.folder.toLowerCase() + "/" + d.name.toLowerCase(), d]));
    for (const d of docs) {
      const cur = have.get(d.folder.toLowerCase() + "/" + d.name.toLowerCase());
      if (cur) await store.kb.update(school.id, cur.id, { content: d.content });
      else await store.kb.create(school.id, { agentId: agent.id, ...d }, null);
    }
    console.log(`Knowledge: ${docs.length} private guides for this agent.`);
    if (num) {
      const n = await tel.numbers.byE164(num.e164);
      if (n && n.school_id !== school.id) throw new Error("That test number belongs to another school.");
      if (n) await tel.numbers.update(school.id, n.id, { agent_id: agent.id });
      else await tel.numbers.create(school.id, { e164: num.e164, label: num.label || "Retell test", credential_ref: num.credential_ref || "TWILIO", carrier_sid: num.carrier_sid || null, agent_id: agent.id });
      console.log(`Test number ${num.e164} now answers with ${agent.name}. Point its Twilio voice webhook to <server>/twilio/voice (the admin does this when you add it with its Twilio SID).`);
    }
    if (!(school.features && school.features.phone_calls)) console.log("Note: turn on Phone calls for this school (Schools > school > Features) before testing.");
  } finally { await store.close(); }
})().catch((e) => { console.error("Import failed: " + ((e.problems && e.problems.join(" ")) || e.message)); process.exit(1); });
