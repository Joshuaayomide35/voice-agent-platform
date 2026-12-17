"use strict";
// Import agents from JSON files (Retell, Vapi, ElevenLabs, DSS Voice).
//   node --test test/agent-import.test.js                          (file mapping only)
//   TEST_DATABASE_URL=postgres://... node --test test/agent-import.test.js   (+ the API)
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const { importAgent, exportAgent } = require("../src/platform/agent-import");
const { cleanFlow } = require("../src/platform/flow");

const skippedText = (r) => r.skipped.map((s) => s.what + ": " + s.why).join("\n");

// ---------- sample files, shaped like the real exports ----------

const retellSingle = {
  agent_id: "agent_123", agent_name: "customer renewal specialist", voice_id: "openai-Coral", language: "en-GB",
  voice_speed: 1.1, responsiveness: 0.8, interruption_sensitivity: 0.6, end_call_after_silence_ms: 45000, max_call_duration_ms: 1200000,
  ambient_sound: "coffee-shop", boosted_keywords: ["Home Care", "renewal"], webhook_url: "https://hooks.example.com/retell",
  voicemail_option: { action: { type: "static_text", text: "Hi, this is Home Care. Please call us back." } },
  post_call_analysis_data: ["call_summary", { type: "string", name: "renewal_date", description: "When the policy renews" }, { type: "enum", name: "decision", description: "What they chose", choices: ["renew", "cancel"] }],
  response_engine: { type: "retell-llm", llm_id: "llm_1", version: 3 },
  retellLlmData: {
    llm_id: "llm_1", general_prompt: "You are a warm renewal specialist for Home Care.", begin_message: "Hi, this is Home Care calling about your renewal.",
    model_config: { type: "cascading", primary: { model: "gpt-5.2" } }, knowledge_base_ids: ["kb_1"],
    general_tools: [
      { type: "end_call", name: "end_call" },
      { type: "transfer_call", name: "to_team", transfer_destination: { type: "predefined", number: "+441768432301" }, transfer_option: { type: "cold_transfer" } },
      { type: "custom", name: "Lookup Policy", url: "https://n8n.example.com/webhook/policy", method: "POST", description: "Find the policy",
        parameters: { type: "object", properties: { phone: { type: "string", description: "Caller phone" }, dob: { type: "string" } }, required: ["phone"] } },
      { type: "custom", name: "local_thing", url: "http://localhost:5678/x" },
      { type: "send_sms", name: "send_link", sms_content: "Here is your link" },
      { type: "check_availability_cal", name: "cal_check" },
      { type: "mcp", name: "crm_mcp", description: "x" },
    ],
  },
};

const retellFlow = {
  agent_name: "Front Desk Flow", voice_id: "11labs-Adrian", language: "multi",
  response_engine: { type: "conversation-flow", conversation_flow_id: "cf_1" },
  conversationFlow: {
    conversation_flow_id: "cf_1", global_prompt: "You are the front desk of Core Driving School.", start_node_id: "start-node", begin_message: "Thanks for calling!",
    tools: [{ type: "custom", tool_id: "tool_book", name: "book_lesson", url: "https://n8n.example.com/webhook/book", description: "Book a lesson", parameters: { type: "object", properties: { date: { type: "string" } } } }],
    nodes: [
      { id: "start-node", type: "conversation", name: "Welcome", display_position: { x: 100, y: 120 }, instruction: { type: "prompt", text: "Greet and ask new or existing." },
        edges: [{ id: "e1", destination_node_id: "book", transition_condition: { type: "prompt", prompt: "Caller wants to book" } },
                { id: "e2", destination_node_id: "xfer", transition_condition: { type: "prompt", prompt: "Caller wants a person" } }],
        else_edge: { id: "e3", destination_node_id: "bye" } },
      { id: "book", type: "function", name: "Book", tool_id: "tool_book", edges: [{ id: "e4", destination_node_id: "bye", transition_condition: { type: "equation", equations: [{ left: "{{status}}", operator: "==", right: "ok" }] } }] },
      { id: "xfer", type: "transfer_call", name: "To office", transfer_destination: { type: "predefined", number: "+15551234567" }, edges: [] },
      { id: "sms", type: "sms", name: "Send link", sms_content: "Book here: example.com", edges: [{ id: "e5", destination_node_id: "bye", transition_condition: { type: "prompt", prompt: "Sent" } }] },
      { id: "weird", type: "mcp_node", name: "Mystery", instruction: { text: "Do a thing" }, edges: [] },
      { id: "bye", type: "end", name: "Goodbye", instruction: { type: "static_text", text: "Thanks, goodbye!" } },
    ],
  },
};

const retellStates = {
  agent_name: "Multi State", voice_id: "openai-alloy",
  retellLlmData: {
    general_prompt: "Global rules.", begin_message: "", starting_state: "intro",
    states: [
      { name: "intro", state_prompt: "Ask what they need.", edges: [{ destination_state_name: "booking", description: "They want to book" }] },
      { name: "booking", state_prompt: "Collect date and time.", edges: [], tools: [{ type: "end_call", name: "end_call" }] },
    ],
  },
};

const vapi = {
  name: "Vapi Receptionist", firstMessage: "Hello from Vapi!", voicemailMessage: "Please call back.", endCallMessage: "Bye!",
  maxDurationSeconds: 900, silenceTimeoutSeconds: 20, serverUrl: "https://srv.example.com/vapi",
  voice: { provider: "openai", voiceId: "shimmer" }, transcriber: { provider: "deepgram", language: "es", keywords: ["DSS:2"] },
  model: { provider: "openai", model: "gpt-4o", messages: [{ role: "system", content: "You are a receptionist." }],
    tools: [{ type: "function", function: { name: "get_hours", description: "Opening hours", parameters: { type: "object", properties: { day: { type: "string" } } } } },
            { type: "transferCall", destinations: [{ type: "number", number: "+15557654321" }] }, { type: "endCall" }, { type: "dtmf" }] },
  analysisPlan: { structuredDataSchema: { type: "object", properties: { booked: { type: "boolean", description: "Did they book" } } } },
};

const eleven = {
  name: "EL Agent",
  conversation_config: {
    agent: { first_message: "Hi there!", language: "fr", prompt: { prompt: "Tu es un assistant.", llm: "gemini-2.0-flash",
      tools: [{ type: "webhook", name: "check_slot", description: "Check slot", api_schema: { url: "https://api.example.com/slot", method: "POST", request_body_schema: { type: "object", properties: { when: { type: "string" } }, required: ["when"] } } },
              { type: "system", name: "end_call" }, { type: "client", name: "show_modal" }],
      knowledge_base: [{ id: "doc1", name: "FAQ" }] } },
    tts: { voice_id: "21m00Tcm4TlvDq8ikWAM", speed: 1.2 }, conversation: { max_duration_seconds: 600 }, turn: { silence_end_call_timeout: 30 }, asr: { keywords: ["Paris"] },
  },
};

// ---------- mapping ----------

test("Retell single prompt: prompt, greeting, voice, settings, functions, transfer; the rest is listed", () => {
  const r = importAgent(retellSingle);
  assert.strictEqual(r.source, "Retell, single prompt");
  const i = r.input;
  assert.strictEqual(i.name, "customer renewal specialist");
  assert.strictEqual(i.mode, "single_prompt");
  assert.match(i.instructions, /renewal specialist/);
  assert.strictEqual(i.greeting, "Hi, this is Home Care calling about your renewal.");
  assert.strictEqual(i.openai_voice, "coral");
  assert.strictEqual(i.language, "en-GB");
  assert.strictEqual(i.speed, 1.1);
  assert.strictEqual(i.max_minutes, 20);
  assert.strictEqual(i.transfer_number, "+441768432301");
  assert.strictEqual(i.tools.transfer, true);
  assert.strictEqual(i.voicemail_message, "Hi, this is Home Care. Please call us back.");
  assert.deepStrictEqual(i.webhooks.map((w) => w.name), ["lookup_policy"]);
  assert.deepStrictEqual(i.webhooks[0].params, [{ name: "phone", description: "Caller phone", required: true }, { name: "dob", description: "", required: false }]);
  assert.strictEqual(i.settings.call.silence_timeout_sec, 45);
  assert.strictEqual(i.settings.speech.background, "cafe");
  assert.deepStrictEqual(i.settings.transcription.keywords, ["Home Care", "renewal"]);
  assert.strictEqual(i.settings.webhook.url, "https://hooks.example.com/retell");
  assert.deepStrictEqual(i.settings.extraction.map((f) => [f.name, f.type]), [["renewal_date", "text"], ["decision", "enum"]]);
  const sk = skippedText(r);
  for (const s of ["local_thing", "send_link", "cal_check", "crm_mcp", "knowledge bases", "gpt-5.2", "call_summary"]) assert.match(sk, new RegExp(s), "listed as not brought: " + s);
});

test("Retell conversation flow becomes a flow that passes validation", () => {
  const r = importAgent(retellFlow);
  assert.strictEqual(r.source, "Retell, conversation flow");
  const i = r.input;
  assert.strictEqual(i.mode, "flow");
  assert.strictEqual(i.language, "auto");
  assert.strictEqual(i.greeting, "Thanks for calling!");
  const flow = cleanFlow(i.flow);                      // the real validator: throws if anything is off
  assert.strictEqual(flow.start, "start-node");
  assert.strictEqual(flow.global_prompt, "You are the front desk of Core Driving School.");
  const byId = Object.fromEntries(flow.nodes.map((n) => [n.id, n]));
  assert.strictEqual(byId["start-node"].transitions.length, 3);
  assert.strictEqual(byId["start-node"].transitions[2].condition, "None of the other conditions apply");
  assert.deepStrictEqual([byId["start-node"].x, byId["start-node"].y], [100, 120]);
  assert.strictEqual(byId.book.type, "function");
  assert.strictEqual(byId.book.data.tool, "book_lesson");
  assert.strictEqual(byId.book.transitions[0].condition, "{{status}} == ok");
  assert.strictEqual(byId.xfer.type, "call_transfer");
  assert.strictEqual(byId.xfer.data.number, "+15551234567");
  assert.strictEqual(byId.sms.type, "sms");
  assert.strictEqual(byId.bye.type, "ending");
  assert.strictEqual(byId.bye.data.message, "Thanks, goodbye!");
  assert.strictEqual(byId.weird.type, "conversation");
  assert.deepStrictEqual(i.webhooks.map((w) => w.name), ["book_lesson"]);
  assert.match(skippedText(r), /mcp_node/);
  assert.match(skippedText(r), /11labs-Adrian/);
});

test("Retell multi-state LLM becomes a flow; states and edges carry over", () => {
  const r = importAgent(retellStates);
  assert.strictEqual(r.source, "Retell, multi-state");
  const flow = cleanFlow(r.input.flow);
  assert.strictEqual(flow.start, "intro");
  assert.deepStrictEqual(flow.nodes.map((n) => n.id), ["intro", "booking"]);
  assert.strictEqual(flow.nodes[0].transitions[0].condition, "They want to book");
  assert.strictEqual(r.input.greeting, "");
  assert.strictEqual(r.input.openai_voice, "alloy");
});

test("The Retell LLM object on its own is read too", () => {
  const r = importAgent(retellSingle.retellLlmData);
  assert.strictEqual(r.source, "Retell, single prompt");
  assert.match(r.input.instructions, /Home Care/);
});

test("Vapi assistant", () => {
  const r = importAgent(vapi);
  assert.strictEqual(r.source, "Vapi");
  const i = r.input;
  assert.strictEqual(i.instructions, "You are a receptionist.");
  assert.strictEqual(i.greeting, "Hello from Vapi!");
  assert.strictEqual(i.openai_voice, "shimmer");
  assert.strictEqual(i.language, "es");
  assert.strictEqual(i.max_minutes, 15);
  assert.strictEqual(i.settings.call.silence_timeout_sec, 20);
  assert.strictEqual(i.voicemail_message, "Please call back.");
  assert.strictEqual(i.transfer_number, "+15557654321");
  assert.deepStrictEqual(i.webhooks.map((w) => [w.name, w.url]), [["get_hours", "https://srv.example.com/vapi"]]);
  assert.deepStrictEqual(i.settings.transcription.keywords, ["DSS"]);
  assert.deepStrictEqual(i.settings.extraction.map((f) => [f.name, f.type]), [["booked", "boolean"]]);
  assert.match(skippedText(r), /dtmf/);
  assert.match(skippedText(r), /End-call message/);
});

test("ElevenLabs agent", () => {
  const r = importAgent(eleven);
  assert.strictEqual(r.source, "ElevenLabs");
  const i = r.input;
  assert.strictEqual(i.instructions, "Tu es un assistant.");
  assert.strictEqual(i.greeting, "Hi there!");
  assert.strictEqual(i.language, "fr");
  assert.strictEqual(i.speed, 1.2);
  assert.strictEqual(i.max_minutes, 10);
  assert.strictEqual(i.settings.call.silence_timeout_sec, 30);
  assert.deepStrictEqual(i.webhooks[0].params, [{ name: "when", description: "", required: true }]);
  const sk = skippedText(r);
  for (const s of ["21m00Tcm4TlvDq8ikWAM", "show_modal", "knowledge base", "gemini"]) assert.match(sk, new RegExp(s));
});

test("DSS Voice export round-trips; school-only links are cleared", () => {
  const agent = { id: "x", name: "Sales & Support", type: "all_in_one", mode: "flow", greeting: "Hi", instructions: "", language: "en", provider: "openai", openai_voice: "marin",
    flow: { global_prompt: "G", start: "a", nodes: [{ id: "a", type: "agent_transfer", name: "Hand over", prompt: "", transitions: [], kb_ids: ["11111111-1111-1111-1111-111111111111"], data: { agent_id: "22222222-2222-2222-2222-222222222222" } }] },
    knowledge: { mode: "selected", strict: false, ids: ["11111111-1111-1111-1111-111111111111"] }, transfer_agent_ids: ["22222222-2222-2222-2222-222222222222"] };
  const file = exportAgent(agent);
  assert.strictEqual(file.format, "dss-voice-agent");
  const r = importAgent(JSON.parse(JSON.stringify(file)));
  assert.strictEqual(r.source, "DSS Voice");
  assert.strictEqual(r.input.name, "Sales & Support");
  assert.deepStrictEqual(r.input.flow.nodes[0].kb_ids, []);
  assert.strictEqual(r.input.flow.nodes[0].data.agent_id, "");
  assert.ok(!("knowledge" in r.input) && !("transfer_agent_ids" in r.input));
  assert.match(skippedText(r), /Attached guides/);
});

test("A file from an unknown platform: prompt read, or a clear error", () => {
  const r = importAgent({ name: "Bot", system_prompt: "Be helpful.", first_message: "Hey" });
  assert.strictEqual(r.source, "Other platform");
  assert.strictEqual(r.input.instructions, "Be helpful.");
  assert.throws(() => importAgent({ hello: "world" }), (e) => e.status === 400 && /couldn't find an agent/.test(e.problems[0]));
  assert.throws(() => importAgent([{ a: 1 }, { b: 2 }]), (e) => /several agents/.test(e.problems[0]));
  assert.throws(() => importAgent("nope"), (e) => e.status === 400);
  assert.throws(() => importAgent({ agent_name: "X", voice_id: "v", response_engine: { type: "custom-llm", llm_websocket_url: "wss://x" } }), (e) => /custom LLM/.test(e.problems[0]));
});

test("Limits: long prompts are cut and listed, big flows are trimmed", () => {
  const long = importAgent({ retellLlmData: { general_prompt: "x".repeat(130000), general_tools: [] }, agent_name: "Long", voice_id: "openai-marin" });
  assert.strictEqual(long.input.instructions.length, 120000);
  assert.match(skippedText(long), /Prompt: It was longer/);
  const nodes = Array.from({ length: 70 }, (_, k) => ({ id: "n" + k, type: "conversation", instruction: { text: "s" + k }, edges: k < 69 ? [{ destination_node_id: "n" + (k + 1), transition_condition: { prompt: "next" } }] : [] }));
  const big = importAgent({ agent_name: "Big", voice_id: "x", conversationFlow: { global_prompt: "", start_node_id: "n0", nodes } });
  const flow = cleanFlow(big.input.flow);
  assert.strictEqual(flow.nodes.length, 60);
  assert.match(skippedText(big), /at most 60 steps/);
});

// ---------- the API (school scoped, staff can't, preview saves nothing) ----------

const DB = process.env.TEST_DATABASE_URL;
test("API: platform admin only; preview, import, export, scoping", { skip: !DB && "TEST_DATABASE_URL not set" }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-import-"));
  fs.writeFileSync(path.join(tmp, "settings.json"), JSON.stringify({ agentName: "Nicky", voice: "eve", allowedOrigins: [], greeting: "Say hello." }));
  fs.writeFileSync(path.join(tmp, "prompt.txt"), "You are Nicky. {{school_name}}");
  process.env.SETTINGS_FILE = path.join(tmp, "settings.json");
  process.env.PROMPT_FILE = path.join(tmp, "prompt.txt");
  process.env.ENV_FILE = path.join(tmp, "none.env");
  process.env.ADMIN_COOKIE_SECURE = "0";
  process.env.LOG_LEVEL = "error";
  const { createService } = require("../src/server");
  const { createStore } = require("../src/platform/store");
  const { hashPassword } = require("../src/admin");
  const pub = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).publicKey.export({ type: "spki", format: "pem" });
  const tag = crypto.randomBytes(4).toString("hex");
  const store = createStore({ connectionString: DB });
  const svc = createService({ publicKeyPem: pub, history: null, purgeOnStart: false, platformStore: store, env: { databaseUrl: "", platformMediaDir: path.join(tmp, "media") } });
  await new Promise((r) => svc.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + svc.server.address().port;
  t.after(async () => { await svc.close(); await store.close(); });
  function browser() {
    let cookie = "";
    return async (method, url, body) => {
      const r = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Platform": "1", ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
      let data = null; try { data = await r.json(); } catch (_) {}
      return { status: r.status, data };
    };
  }
  const pw = "correct-horse-battery";
  const S = await store.platform.createSchool({ name: "Import " + tag, crm_school_id: "crm-imp-" + tag });
  const O = await store.platform.createSchool({ name: "Other " + tag, crm_school_id: "crm-imo-" + tag });
  const mk = async (sid, email, role) => { const u = await store.school.addMember(sid, { email, role }); await store.users.setPassword(u.id, hashPassword(pw)); return u; };
  await mk(S.id, `ia-${tag}@example.com`, "school_admin"); await mk(S.id, `is-${tag}@example.com`, "school_staff"); await mk(O.id, `io-${tag}@example.com`, "school_admin");
  const sup = await store.platform.addSuperAdmin({ email: `isup-${tag}@example.com`, name: "Super" }); await store.users.setPassword(sup.id, hashPassword(pw));
  const asA = browser(), asStaff = browser(), asO = browser(), asSchoolAdmin = browser();
  await asA("POST", "/platform/api/auth/login", { email: `isup-${tag}@example.com`, password: pw });          // platform admin does the importing
  await asSchoolAdmin("POST", "/platform/api/auth/login", { email: `ia-${tag}@example.com`, password: pw });
  await asStaff("POST", "/platform/api/auth/login", { email: `is-${tag}@example.com`, password: pw });
  await asO("POST", "/platform/api/auth/login", { email: `io-${tag}@example.com`, password: pw });
  const P = `/platform/api/schools/${S.id}`;
  const count = async () => (await store.agents.list(S.id)).length;

  const before = await count();
  const pv = await asA("POST", `${P}/agents/import`, { file: retellFlow, preview: true });
  assert.strictEqual(pv.status, 200, JSON.stringify(pv.data));
  assert.strictEqual(pv.data.preview.source, "Retell, conversation flow");
  assert.strictEqual(pv.data.preview.mode, "flow");
  assert.ok(pv.data.preview.skipped.length > 0);
  assert.strictEqual(await count(), before, "preview saves nothing");

  const imp = await asA("POST", `${P}/agents/import`, { file: retellSingle, name: "Renewals" });
  assert.strictEqual(imp.status, 201, JSON.stringify(imp.data));
  assert.strictEqual(imp.data.agent.name, "Renewals");
  assert.strictEqual(imp.data.agent.type, "custom");
  assert.strictEqual(imp.data.agent.provider, "openai");
  assert.strictEqual(imp.data.agent.transfer_number, "+441768432301");
  const flowAgent = await asA("POST", `${P}/agents/import`, { file: retellFlow });
  assert.strictEqual(flowAgent.status, 201, JSON.stringify(flowAgent.data));
  assert.strictEqual(flowAgent.data.agent.mode, "flow");

  const ex = await asA("GET", `${P}/agents/${imp.data.agent.id}/export`);
  assert.strictEqual(ex.status, 200);
  assert.strictEqual(ex.data.file.format, "dss-voice-agent");
  assert.match(ex.data.file.instructions, /Home Care/);
  const back = await asA("POST", `${P}/agents/import`, { file: ex.data.file, name: "Renewals copy" });
  assert.strictEqual(back.status, 201, JSON.stringify(back.data));
  assert.strictEqual(back.data.agent.instructions, imp.data.agent.instructions);

  assert.strictEqual((await asA("POST", `${P}/agents/import`, { file: { hello: 1 } })).status, 400);
  assert.strictEqual((await asSchoolAdmin("POST", `${P}/agents/import`, { file: retellSingle, preview: true })).status, 403, "a school's own admin can't import");
  assert.strictEqual((await asSchoolAdmin("GET", `${P}/agents/${imp.data.agent.id}/export`)).status, 403, "a school's own admin can't export");
  assert.strictEqual((await asStaff("POST", `${P}/agents/import`, { file: retellSingle })).status, 403, "staff are view only");
  assert.strictEqual((await asO("POST", `${P}/agents/import`, { file: retellSingle })).status, 403, "another school can't import here");
  assert.strictEqual((await asO("GET", `${P}/agents/${imp.data.agent.id}/export`)).status, 403, "another school can't export it");
  const audit = await store.pool.query("SELECT count(*)::int AS n FROM platform.audit_log WHERE school_id = $1 AND action = 'agent.imported'", [S.id]);
  assert.strictEqual(audit.rows[0].n, 3);
});
