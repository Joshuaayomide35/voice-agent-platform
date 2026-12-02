"use strict";
// OpenAPI 3.1 description of the Platform API v1 (+ webhooks), and a Postman
// collection built from it. Served at /platform/api/openapi.json and
// /platform/api/postman.json; docs/platform-api.postman_collection.json is
// written by scripts/build-api-docs.js.
const { EVENTS } = require("./webhooks");

const ref = (n) => ({ $ref: "#/components/schemas/" + n });
const json = (schema, example) => ({ content: { "application/json": { schema, ...(example ? { example } : {}) } } });
const err = (d) => ({ description: d, ...json(ref("Error")) });
const STD = { 400: err("Invalid request"), 401: err("Missing or invalid API key"), 403: err("The key lacks the permission, or the school/feature is off"), 404: err("Not found (or belongs to another school)"), 429: err("Rate limited (300 requests/minute/key)") };
const qp = (name, schema, description) => ({ name, in: "query", required: false, schema, description });
const pp = (name) => ({ name, in: "path", required: true, schema: { type: "string", format: "uuid" } });

const VERIFY_NODE = `// Node.js (Express): app.post("/hooks", express.raw({ type: "application/json" }), handler)
const crypto = require("crypto");
function verify(req, secret) {
  const ts = req.get("X-Platform-Timestamp");
  const sig = req.get("X-Platform-Signature");           // "v1=<hex>"
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;   // replay window
  const want = "v1=" + crypto.createHmac("sha256", secret).update(ts + "." + req.body.toString("utf8")).digest("hex");
  return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want));
}
// De-duplicate with X-Platform-Delivery (same id on every retry). Answer 2xx quickly.`;
const VERIFY_PHP = `<?php
$ts = $_SERVER['HTTP_X_PLATFORM_TIMESTAMP']; $sig = $_SERVER['HTTP_X_PLATFORM_SIGNATURE'];
$body = file_get_contents('php://input');
$want = 'v1=' . hash_hmac('sha256', $ts . '.' . $body, getenv('PLATFORM_WEBHOOK_SECRET'));
if (abs(time() - (int)$ts) > 300 || !hash_equals($want, $sig)) { http_response_code(401); exit; }`;

function openapi(base) {
  const schemas = {
    Error: { type: "object", properties: { error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" }, problems: { type: "array", items: { type: "string" } } }, required: ["code", "message"] } } },
    Agent: { type: "object", properties: {
      id: { type: "string", format: "uuid" }, name: { type: "string" }, type: { type: "string", enum: ["sales", "service", "onboarding", "reminders", "all_in_one", "in_app_assistant", "student_assistant", "custom"] },
      status: { type: "string", enum: ["active", "paused"] }, provider: { type: "string", enum: ["grok", "openai"] }, fallback_provider: { type: "string" },
      voice: { type: "string" }, openai_voice: { type: "string" }, language: { type: "string" }, speed: { type: "number" }, max_minutes: { type: "integer" },
      greeting: { type: "string" }, instructions: { type: "string" }, working_hours: { type: ["object", "null"] }, after_hours_message: { type: "string" },
      tools: { type: "object", properties: { lookup: { type: "boolean" }, book: { type: "boolean" }, update: { type: "boolean" }, transfer: { type: "boolean" }, take_message: { type: "boolean" } } },
      transfer_number: { type: "string" }, version: { type: "integer" } } },
    AgentInput: { type: "object", properties: { template: { type: "string", enum: ["sales", "service", "onboarding", "reminders", "all_in_one", "custom"] }, name: { type: "string" }, greeting: { type: "string" }, instructions: { type: "string" },
      provider: { type: "string" }, voice: { type: "string" }, language: { type: "string" }, status: { type: "string", enum: ["active", "paused"] }, tools: { type: "object" }, note: { type: "string", description: "Version note" } } },
    Call: { type: "object", properties: {
      id: { type: "string", format: "uuid" }, direction: { type: "string", enum: ["inbound", "outbound"] }, channel: { type: "string", enum: ["phone", "web"] },
      from: { type: "string", example: "+15551234567" }, to: { type: "string" }, agent_id: { type: ["string", "null"] }, agent_name: { type: "string" }, caller_name: { type: ["string", "null"] },
      campaign_id: { type: ["string", "null"] }, status: { type: "string", enum: ["queued", "ringing", "in_progress", "transferring", "completed", "no_answer", "busy", "failed", "voicemail", "canceled"] },
      end_reason: { type: ["string", "null"] }, outcome: { type: ["string", "null"], enum: ["booked", "info_given", "message_taken", "callback_requested", "transferred", "voicemail", "not_interested", "no_answer", "other", null] },
      summary: { type: ["string", "null"] }, mood: { type: ["string", "null"], enum: ["happy", "neutral", "frustrated", null] }, needs_attention: { type: "boolean" }, callback_requested: { type: "boolean" },
      duration_sec: { type: "integer" }, cost_cents: { type: "number", description: "Estimate in US cents" }, created_at: { type: "string", format: "date-time" }, answered_at: { type: ["string", "null"] }, ended_at: { type: ["string", "null"] } } },
    CallDetail: { type: "object", properties: { call: ref("Call"),
      transcript: { type: "array", items: { type: "object", properties: { role: { type: "string", enum: ["user", "agent", "system"] }, agent_name: { type: ["string", "null"] }, content: { type: "string" }, at: { type: "string", format: "date-time" } } } },
      actions: { type: "array", items: { type: "object", properties: { kind: { type: "string", description: "crm, tool, webhook, transfer_agent, transfer_human, message, after_hours, voicemail" }, name: { type: "string" }, ok: { type: "boolean" }, input: { type: "object" }, output: { type: "object" }, at: { type: "string" } } } } } },
    Contact: { type: "object", required: ["phone"], properties: { phone: { type: "string", example: "+15551234567" }, name: { type: "string" }, variables: { type: "object", additionalProperties: { type: "string" }, description: "Used as {{name}} in the agent's greeting and instructions" } } },
    CampaignInput: { type: "object", required: ["name"], properties: {
      name: { type: "string" }, agent_id: { type: "string", format: "uuid" }, from_number_id: { type: "string", format: "uuid" },
      schedule: { type: "object", properties: { start_date: { type: "string", format: "date" }, end_date: { type: "string", format: "date" }, days: { type: "array", items: { type: "string", enum: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] } }, window_start: { type: "string", example: "09:00" }, window_end: { type: "string", example: "18:00" } } },
      quiet_hours: { type: "object", properties: { start: { type: "string", example: "20:00" }, end: { type: "string", example: "09:00" } } },
      max_attempts: { type: "integer", minimum: 1, maximum: 10 }, retry_minutes: { type: "integer", minimum: 5 }, retry_on: { type: "array", items: { type: "string", enum: ["no_answer", "busy", "failed", "voicemail"] } },
      voicemail_action: { type: "string", enum: ["hangup", "leave_message"] }, max_concurrent: { type: "integer", minimum: 1, maximum: 20 },
      contacts: { type: "array", items: ref("Contact") }, start: { type: "boolean", description: "Start calling right away" } } },
    Campaign: { type: "object", properties: { id: { type: "string", format: "uuid" }, name: { type: "string" }, status: { type: "string", enum: ["draft", "active", "paused", "completed"] }, agent_id: { type: ["string", "null"] }, phone_number_id: { type: ["string", "null"] }, schedule: { type: "object" }, quiet_hours: { type: "object" }, max_attempts: { type: "integer" }, retry_minutes: { type: "integer" } } },
    KnowledgeDoc: { type: "object", properties: { id: { type: "string" }, agent_id: { type: ["string", "null"], description: "null = shared with all agents of the school" }, folder: { type: "string" }, title: { type: "string" }, format: { type: "string", enum: ["md", "json", "txt"] }, content: { type: "string" }, updated_at: { type: "string" } } },
    WebhookEvent: { type: "object", required: ["id", "event", "created_at", "school_id", "data"], properties: {
      id: { type: "string", format: "uuid", description: "Same as the X-Platform-Delivery header" }, event: { type: "string", enum: EVENTS }, created_at: { type: "string", format: "date-time" },
      school_id: { type: "string", format: "uuid" }, crm_school_id: { type: ["string", "null"] }, data: { type: "object" } } },
  };
  const hookHeaders = {
    "X-Platform-Event": { schema: { type: "string", enum: EVENTS } },
    "X-Platform-Delivery": { schema: { type: "string", format: "uuid" }, description: "Unique per delivery, the same on every retry: use it to de-duplicate." },
    "X-Platform-Timestamp": { schema: { type: "string" }, description: "Unix seconds when this attempt was sent." },
    "X-Platform-Signature": { schema: { type: "string", example: "v1=5f2b..." }, description: "v1=hex(HMAC-SHA256(secret, timestamp + \".\" + raw body))" },
  };
  const hook = (ev, dataSchema, summary) => ({ post: {
    summary, description: "Signed with your webhook secret. Retries with exponential back-off (30 s, 1, 2, 4 min ... up to 6 h, 8 attempts) until you answer 2xx.\n\n```js\n" + VERIFY_NODE + "\n```\n\n```php\n" + VERIFY_PHP + "\n```",
    parameters: Object.entries(hookHeaders).map(([name, h]) => ({ name, in: "header", required: true, ...h })),
    requestBody: json({ allOf: [ref("WebhookEvent"), { type: "object", properties: { event: { const: ev }, data: dataSchema } }] }),
    responses: { 200: { description: "Received (any 2xx)" } },
  } });

  return {
    openapi: "3.1.0",
    info: { title: "Voice Agent Platform API", version: "1.0.0",
      description: "JSON API for driving schools' CRMs: manage agents and knowledge, start calls and campaigns, read results. Every key belongs to one school and can only see that school.\n\n" +
        "**Authentication:** `Authorization: Bearer sk_live_...` (create keys in CRM & API → API Keys). Platform keys (scope `schools:write`) send `X-School-Id` to act in a school.\n\n**Errors:** `{ \"error\": { \"code\", \"message\" } }` with an HTTP status." },
    servers: [{ url: base }],
    security: [{ apiKey: [] }],
    tags: [{ name: "Agents" }, { name: "Calls" }, { name: "Campaigns" }, { name: "Knowledge" }, { name: "Schools" }],
    paths: {
      "/v1/agents": {
        get: { tags: ["Agents"], summary: "List agents", description: "Scope: agents:read", responses: { 200: { description: "Agents", ...json({ type: "object", properties: { agents: { type: "array", items: ref("Agent") } } }) }, ...STD } },
        post: { tags: ["Agents"], summary: "Create an agent", description: "Scope: agents:write. Start from a template or custom.", requestBody: json(ref("AgentInput"), { template: "sales", name: "Evening Sales" }), responses: { 201: { description: "Created", ...json({ type: "object", properties: { agent: ref("Agent") } }) }, ...STD } },
      },
      "/v1/agents/{id}": { patch: { tags: ["Agents"], summary: "Update an agent", description: "Scope: agents:write. Each change saves a new version.", parameters: [pp("id")], requestBody: json(ref("AgentInput"), { greeting: "Thanks for calling {{school_name}}!", note: "New greeting" }), responses: { 200: { description: "Updated", ...json({ type: "object", properties: { agent: ref("Agent"), changed: { type: "boolean" } } }) }, ...STD } } },
      "/v1/calls": {
        get: { tags: ["Calls"], summary: "List calls", description: "Scope: calls:read. Newest first.", parameters: [qp("date", { type: "string", format: "date" }, "One day, YYYY-MM-DD (UTC)"), qp("from", { type: "string", format: "date-time" }), qp("to", { type: "string", format: "date-time" }), qp("agent_id", { type: "string", format: "uuid" }), qp("outcome", { type: "string" }), qp("direction", { type: "string", enum: ["inbound", "outbound"] }), qp("needs_attention", { type: "boolean" }), qp("limit", { type: "integer", maximum: 200, default: 50 }), qp("offset", { type: "integer", default: 0 })],
          responses: { 200: { description: "Calls", ...json({ type: "object", properties: { calls: { type: "array", items: ref("Call") }, total: { type: "integer" } } }) }, ...STD } },
        post: { tags: ["Calls"], summary: "Start an outbound call", description: "Scope: calls:write. The agent calls `to` from one of the school's numbers. Results arrive in `call.ended`.",
          requestBody: json({ type: "object", required: ["agent_id", "to"], properties: { agent_id: { type: "string", format: "uuid" }, from_number_id: { type: "string", format: "uuid" }, from: { type: "string", description: "Or the number itself" }, to: { type: "string", example: "+15551234567" }, test: { type: "boolean" } } }, { agent_id: "6f1c…", from_number_id: "2a9e…", to: "+15551234567" }),
          responses: { 201: { description: "Dialing", ...json({ type: "object", properties: { call: ref("Call") } }) }, ...STD } },
      },
      "/v1/calls/{id}": { get: { tags: ["Calls"], summary: "Get a call", description: "Scope: calls:read. Result, transcript, summary and the CRM/tool actions.", parameters: [pp("id")], responses: { 200: { description: "Call", ...json(ref("CallDetail")) }, ...STD } } },
      "/v1/campaigns": { post: { tags: ["Campaigns"], summary: "Create a campaign", description: "Scope: campaigns:write. Optionally add contacts and start it in the same request.", requestBody: json(ref("CampaignInput"), { name: "Road test reminders", agent_id: "6f1c…", from_number_id: "2a9e…", schedule: { days: ["mon", "tue", "wed", "thu", "fri"], window_start: "09:00", window_end: "18:00" }, quiet_hours: { start: "20:00", end: "09:00" }, max_attempts: 3, retry_minutes: 60, contacts: [{ phone: "+15551234567", name: "Ana", variables: { road_test_date: "Dec 12" } }], start: true }),
        responses: { 201: { description: "Created", ...json({ type: "object", properties: { campaign: ref("Campaign"), contacts: { type: ["object", "null"] } } }) }, ...STD } } },
      "/v1/campaigns/{id}/contacts": { post: { tags: ["Campaigns"], summary: "Add contacts", description: "Scope: campaigns:write. JSON array (or {contacts:[...]}), or a CSV / Excel file body (Content-Type text/csv or the xlsx type). Duplicates are skipped.", parameters: [pp("id")],
        requestBody: { content: { "application/json": { schema: { type: "array", items: ref("Contact") } }, "text/csv": { schema: { type: "string" }, example: "name,phone,lesson_date\nAna,+15551234567,Dec 12" } } },
        responses: { 200: { description: "Added", ...json({ type: "object", properties: { added: { type: "integer" }, duplicates: { type: "integer" }, invalid: { type: "integer" } } }) }, ...STD } } },
      "/v1/knowledge": {
        get: { tags: ["Knowledge"], summary: "List knowledge", description: "Scope: knowledge:read. Without agent_id: guides shared by all the school's agents. With agent_id: that agent's private guides.", parameters: [qp("agent_id", { type: "string", format: "uuid" })], responses: { 200: { description: "Docs", ...json({ type: "object", properties: { docs: { type: "array", items: ref("KnowledgeDoc") } } }) }, ...STD } },
        post: { tags: ["Knowledge"], summary: "Add a guide", description: "Scope: knowledge:write.", requestBody: json({ type: "object", required: ["title", "content"], properties: { title: { type: "string" }, content: { type: "string" }, format: { type: "string", enum: ["md", "json", "txt"] }, folder: { type: "string" }, agent_id: { type: ["string", "null"] } } }, { title: "Holiday hours", folder: "School", format: "md", content: "# Holiday hours\nClosed Dec 25 and Jan 1." }),
          responses: { 201: { description: "Created", ...json({ type: "object", properties: { doc: ref("KnowledgeDoc") } }) }, ...STD } },
      },
      "/v1/knowledge/{id}": {
        patch: { tags: ["Knowledge"], summary: "Update a guide", description: "Scope: knowledge:write.", parameters: [pp("id")], requestBody: json({ type: "object", properties: { title: { type: "string" }, content: { type: "string" }, folder: { type: "string" } } }), responses: { 200: { description: "Updated" }, ...STD } },
        delete: { tags: ["Knowledge"], summary: "Delete a guide", description: "Scope: knowledge:write.", parameters: [pp("id")], responses: { 200: { description: "Deleted" }, ...STD } },
      },
      "/v1/schools": { post: { tags: ["Schools"], summary: "Create a school", description: "Platform keys only (scope schools:write).", requestBody: json({ type: "object", required: ["name"], properties: { name: { type: "string" }, crm_school_id: { type: "string" }, timezone: { type: "string", example: "America/New_York" }, features: { type: "object", properties: { web_assistant: { type: "boolean" }, phone_calls: { type: "boolean" }, outbound_campaigns: { type: "boolean" }, crm_actions: { type: "boolean" }, platform_api: { type: "boolean" }, knowledge_upload: { type: "boolean" } } } } }),
        responses: { 201: { description: "Created" }, 409: err("crm_school_id already used"), ...STD } } },
    },
    webhooks: {
      "call.started": hook("call.started", { type: "object", properties: { call: ref("Call") } }, "A call was answered"),
      "call.ended": hook("call.ended", { type: "object", properties: { call: ref("Call") } }, "A call ended and was processed (summary, outcome, cost)"),
      "booking.created": hook("booking.created", { type: "object", properties: { call_id: { type: "string" }, caller: { type: ["object", "null"] }, lesson: { type: "object" } } }, "An agent booked a lesson in the CRM"),
      "message.taken": hook("message.taken", { type: "object", properties: { call_id: { type: "string" }, message: { type: "object", properties: { caller_name: { type: "string" }, callback_number: { type: "string" }, message: { type: "string" }, wants_callback: { type: "boolean" } } } } }, "An agent took a message"),
      "needs_attention": hook("needs_attention", { type: "object", properties: { call: ref("Call") } }, "A call needs a person to follow up"),
    },
    components: { schemas, securitySchemes: { apiKey: { type: "http", scheme: "bearer", bearerFormat: "sk_live_…" } } },
  };
}

// Postman v2.1 collection from the spec.
function postman(base) {
  const spec = openapi(base);
  const byTag = {};
  for (const [path, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      const tag = (op.tags || ["Other"])[0];
      const ex = op.requestBody && op.requestBody.content && op.requestBody.content["application/json"] && op.requestBody.content["application/json"].example;
      const raw = "{{baseUrl}}" + path.replace(/\{(\w+)\}/g, ":$1");
      (byTag[tag] = byTag[tag] || []).push({
        name: op.summary,
        request: {
          method: method.toUpperCase(),
          header: [{ key: "Content-Type", value: "application/json" }],
          url: { raw, host: ["{{baseUrl}}"], path: path.replace(/^\//, "").split("/").map((p) => p.replace(/\{(\w+)\}/, ":$1")),
            variable: [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ key: m[1], value: "" })),
            query: (op.parameters || []).filter((p) => p.in === "query").map((p) => ({ key: p.name, value: "", disabled: true, description: p.description || "" })) },
          ...(ex ? { body: { mode: "raw", raw: JSON.stringify(ex, null, 2), options: { raw: { language: "json" } } } } : {}),
          description: op.description || "",
        },
      });
    }
  }
  return {
    info: { name: "Voice Agent Platform API v1", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json", description: spec.info.description },
    auth: { type: "bearer", bearer: [{ key: "token", value: "{{apiKey}}", type: "string" }] },
    variable: [{ key: "baseUrl", value: base }, { key: "apiKey", value: "sk_live_..." }],
    item: Object.entries(byTag).map(([name, item]) => ({ name, item })),
  };
}

module.exports = { openapi, postman, VERIFY_NODE, VERIFY_PHP };
