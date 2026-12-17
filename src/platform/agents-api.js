"use strict";
// Phase 2 API: agents (versions, templates, test chats) and knowledge
// (guides + media) for one school, plus global knowledge for platform admins.
// Mounted by ./index.js after the tenancy check, so every handler already
// knows the caller may read (GET) or write (other methods) this school.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const log = require("../log");
const { TYPES, TOOLS, CHAT_TYPES } = require("./agents");
const { templates, PICKER } = require("./templates");
const { OPENAI_VOICES } = require("../providers");
const { toGuide } = require("../kb-docs");
const { cleanName, kindOf } = require("../kb-media");
const { cleanFlow, cleanKnowledge, starterFlow, blankFlow } = require("./flow");
const { importAgent, exportAgent } = require("./agent-import");
const GROK_VOICES = ["eve", "ara", "rex", "sal", "leo"];   // xAI built-in voices (docs.x.ai)
const { requireFeature } = require("./features");
const { cleanSettings, agentWebhookSecret } = require("./agent-settings");

const MEDIA_MAX = 50 * 1024 * 1024, DOC_MAX = 20 * 1024 * 1024;
const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif", mp4: "video/mp4", webm: "video/webm", pdf: "application/pdf" };
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

function bad(status, ...problems) { return Object.assign(new Error("bad_request"), { status, problems }); }
const str = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const folderOf = (v) => str(v, 60).replace(/[^A-Za-z0-9 _&-]+/g, "").trim();

function readRaw(req, max) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > max) { reject(bad(413, `File too large. The limit is ${Math.round(max / 1048576)} MB.`)); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function cleanHours(h) {
  if (h == null) return null;
  if (typeof h !== "object" || Array.isArray(h)) throw bad(400, "Working hours are not valid.");
  const out = {};
  for (const d of DAYS) {
    const v = h[d];
    if (v == null || v === false) { out[d] = null; continue; }
    if (!HHMM.test(v.open || "") || !HHMM.test(v.close || "") || v.open >= v.close) throw bad(400, `Working hours for ${d}: opening time must be before closing time.`);
    out[d] = { open: v.open, close: v.close };
  }
  return out;
}

const E164 = /^\+[1-9]\d{6,14}$/;
// Lookup webhooks the agent can call during calls (n8n, Make, Zapier, a CRM).
// HTTPS only, no local or private addresses.
function cleanWebhooks(list) {
  if (!Array.isArray(list)) throw bad(400, "Webhooks must be a list.");
  if (list.length > 8) throw bad(400, "At most 8 webhooks per agent.");
  return list.map((w, i) => {
    const name = str(w && w.name, 40).toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) throw bad(400, `Webhook ${i + 1}: give it a short name like lookup_student.`);
    const url = str(w && w.url, 500);
    let u; try { u = new URL(url); } catch (_) { throw bad(400, `Webhook ${name}: the URL is not valid.`); }
    if (u.protocol !== "https:" || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[)/i.test(u.hostname) || /\.(local|internal)$/i.test(u.hostname)) throw bad(400, `Webhook ${name}: use a public https:// address.`);
    const params = (Array.isArray(w.params) ? w.params : []).slice(0, 10).map((p) => ({
      name: str(p && p.name, 40).replace(/[^A-Za-z0-9_]/g, ""), description: str(p && p.description, 200), required: !!(p && p.required),
    })).filter((p) => p.name);
    return { name, description: str(w.description, 400) || `Look something up with ${name}.`, url: u.toString(), params, secret_ref: /^[A-Z][A-Z0-9_]{0,60}$/.test(String(w.secret_ref || "")) ? w.secret_ref : "" };
  });
}

// Validates the editable agent fields that are present.
function agentInput(b, { partial }) {
  const o = {};
  const has = (k) => b[k] !== undefined;
  if (!partial || has("name")) { o.name = str(b.name, 80); if (!o.name) throw bad(400, "Give the agent a name."); }
  if (has("type")) { if (!TYPES.includes(b.type) || CHAT_TYPES.includes(b.type)) throw bad(400, "Pick an agent type."); o.type = b.type; }
  if (has("provider")) { if (!["grok", "openai"].includes(b.provider)) throw bad(400, "Provider must be Grok or OpenAI."); o.provider = b.provider; }
  if (has("fallback_provider")) { if (!["grok", "openai", "none"].includes(b.fallback_provider)) throw bad(400, "Pick a fallback provider."); o.fallback_provider = b.fallback_provider; }
  if (has("voice")) { o.voice = str(b.voice, 60).toLowerCase(); if (!/^[a-z0-9_-]{1,60}$/.test(o.voice)) throw bad(400, "Pick a Grok voice."); }
  if (has("openai_voice")) { o.openai_voice = str(b.openai_voice, 30).toLowerCase(); if (!OPENAI_VOICES.includes(o.openai_voice)) throw bad(400, "Pick an OpenAI voice."); }
  if (has("language")) { o.language = str(b.language, 10); if (!/^(auto|[a-z]{2}(-[A-Z]{2})?)$/.test(o.language)) throw bad(400, "Pick a language."); }
  if (has("speed")) { o.speed = Math.round(Number(b.speed) * 100) / 100; if (!(o.speed >= 0.75 && o.speed <= 1.5)) throw bad(400, "Speed must be between 0.75 and 1.5."); }
  if (has("max_minutes")) { o.max_minutes = Math.round(Number(b.max_minutes)); if (!(o.max_minutes >= 1 && o.max_minutes <= 120)) throw bad(400, "Max call length must be 1 to 120 minutes."); }
  if (has("greeting")) { o.greeting = String(b.greeting || "").slice(0, 600); }
  if (has("instructions")) { o.instructions = String(b.instructions || ""); if (o.instructions.length > 120000) throw bad(400, "Instructions are too long (max 120,000 characters)."); }
  if (has("working_hours")) o.working_hours = cleanHours(b.working_hours);
  if (has("after_hours_message")) o.after_hours_message = String(b.after_hours_message || "").slice(0, 400);
  if (has("tools")) { const t = {}; for (const k of TOOLS) t[k] = !!(b.tools && b.tools[k]); o.tools = t; }
  // Phone (Phase 3)
  if (has("transfer_number")) { o.transfer_number = str(b.transfer_number, 20).replace(/[\s().-]/g, ""); if (o.transfer_number && !E164.test(o.transfer_number)) throw bad(400, "Transfer number must be in international format, like +15551234567."); }
  if (has("transfer_agent_ids")) {
    if (!Array.isArray(b.transfer_agent_ids)) throw bad(400, "Pick the agents this agent can hand calls to.");
    o.transfer_agent_ids = [...new Set(b.transfer_agent_ids.map(String))].filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 10);
  }
  if (has("webhooks")) o.webhooks = cleanWebhooks(b.webhooks);
  if (has("voicemail_message")) o.voicemail_message = String(b.voicemail_message || "").slice(0, 400);
  // Conversational flow + knowledge (ids are checked against the school in checkKnowledge)
  if (has("mode")) { if (!["single_prompt", "flow"].includes(b.mode)) throw bad(400, "Pick Single prompt or Conversational flow."); o.mode = b.mode; }
  if (has("flow")) o.flow = cleanFlow(b.flow);
  if (has("knowledge")) o.knowledge = cleanKnowledge(b.knowledge);
  if (has("settings")) o.settings = cleanSettings(b.settings);
  if (o.mode === "flow" && has("flow") && (!o.flow || !o.flow.nodes.some((n) => n.type !== "note"))) throw bad(400, "A conversational flow needs at least one step.");
  return o;
}

function createAgentsApi({ store, send, readBody, mediaDir, testTokens, config, voices, openUpstream, env, webCalls, agentTemplates = null }) {
  // Attached guides must be this agent's own, the school's shared ones or global ones.
  async function checkKnowledge(sid, agentId, input) {
    const want = new Set(input.knowledge ? input.knowledge.ids : []);
    if (input.flow) for (const n of input.flow.nodes) for (const id of n.kb_ids) want.add(id);
    if (!want.size) return;
    const ok = new Set(await store.kb.allowedIds(sid, agentId, [...want]));
    if ([...want].some((x) => !ok.has(x))) throw bad(400, "One of the attached guides isn't available to this agent. Pick from this agent's guides, the school's shared guides or the platform library.");
  }
  const tpl = () => templates({ currentPrompt: safe(() => config.prompt()), currentSettings: safe(() => config.globalSettings()) });
  function safe(f) { try { return f(); } catch (_) { return undefined; } }

  // Every school gets one in-app assistant (Nicky), made from today's Nicky prompt and settings.
  async function ensureInApp(schoolId, user) {
    const cur = await store.agents.inAppAssistant(schoolId);
    if (cur) return cur;
    const t = tpl().in_app_assistant;
    try {
      return await store.agents.create(schoolId, { ...stripMeta(t), type: "in_app_assistant", note: "Created from the current Nicky settings" }, user);
    } catch (e) { if (e.code === "23505") return store.agents.inAppAssistant(schoolId); throw e; }
  }
  // ...and one student assistant (Nicky in the student portal).
  async function ensureStudent(schoolId, user) {
    const cur = await store.agents.studentAssistant(schoolId);
    if (cur) return cur;
    const t = tpl().student_assistant;
    try {
      return await store.agents.create(schoolId, { ...stripMeta(t), type: "student_assistant", note: "Student portal assistant" }, user);
    } catch (e) { if (e.code === "23505") return store.agents.studentAssistant(schoolId); throw e; }
  }
  const stripMeta = (t) => { const { description, ...rest } = t; Object.keys(rest).forEach((k) => rest[k] === undefined && delete rest[k]); return rest; };

  async function mustAgent(sid, aid) {
    const a = await store.agents.get(sid, aid);   // scoped: another school's agent is "not found"
    if (!a) throw bad(404, "Agent not found.");
    return a;
  }

  // ---- media files on disk ----
  function mediaPath(key) { return path.join(mediaDir, key); }
  async function saveUpload(req, scope, user, audit) {
    const u = new URL(req.url, "http://x").searchParams;
    const name = String(u.get("name") || "");
    const folder = folderOf(u.get("folder"));
    const kind = kindOf(name);
    if (kind) {
      const clean = cleanName(name);
      const buf = await readRaw(req, MEDIA_MAX);
      if (!buf.length) throw bad(400, "The file is empty.");
      const id = crypto.randomUUID();
      const ext = clean.split(".").pop();
      const key = (scope.schoolId || "global") + "/" + id + "." + ext;
      fs.mkdirSync(path.dirname(mediaPath(key)), { recursive: true });
      fs.writeFileSync(mediaPath(key), buf, { flag: "wx" });
      const m = await store.media.create(scope.schoolId, { id, agentId: scope.agentId, folder, filename: clean, mime: MIME[ext], size: buf.length, storageKey: key }, user);
      await audit("knowledge.media_added", "kb_media", m.id, null, { filename: clean, folder });
      return { kind: "media", media: { ...m, url: `/kb-files/${m.id}/${m.filename}` } };
    }
    const buf = await readRaw(req, DOC_MAX);
    let g;
    try { g = toGuide(name, buf); } catch (e) { throw bad(400, e.status ? e.message : "Could not read that document. Use Word (.docx), .txt or .md."); }
    const doc = await createDoc(scope, { folder, name: g.name, content: g.text }, user);
    await audit("knowledge.doc_added", "kb_document", doc.id, null, { title: doc.title, folder });
    return { kind: "guide", doc };
  }
  async function createDoc(scope, { folder, name, content }, user) {
    let n = name, i = 2;
    for (;;) {
      try {
        return scope.schoolId ? await store.kb.create(scope.schoolId, { agentId: scope.agentId, folder, name: n, content }, user)
          : await store.kb.createGlobal({ folder, name: n, content }, user);
      } catch (e) {
        if (e.code !== "23505" || i > 50) throw e;
        n = name.replace(/(\.[a-z]+)$/i, `-${i++}$1`);
      }
    }
  }
  function docInput(b, { partial }) {
    const o = {};
    if (!partial || b.content !== undefined) { o.content = String(b.content || ""); if (o.content.length > 400000) throw bad(400, "That guide is too long. Split it into smaller guides."); if (!partial && !o.content.trim()) throw bad(400, "Write something in the guide."); }
    if (b.folder !== undefined) o.folder = folderOf(b.folder);
    if (!partial) {
      const t = str(b.title, 120) || (/^#\s+(.+)$/m.exec(o.content) || [])[1] || "guide";
      o.name = t.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) + ".md";
      if (!/^#\s/m.test(o.content.split("\n").slice(0, 3).join("\n")) && str(b.title, 120)) o.content = "# " + str(b.title, 120) + "\n\n" + o.content;
    }
    return o;
  }
  const mediaOut = (m) => ({ ...m, url: `/kb-files/${m.id}/${m.filename}` });

  // Estimates for the Agent Editor's details strip (see openai-pricing.js).
  async function details(sid, agent) {
    const pricing = require("./openai-pricing");
    const { rates } = require("./telephony/finalize");
    const school = await store.school.get(sid);
    const nums = (await store.agents.phoneNumbers(sid))[agent.id] || [];
    let instructions = agent.instructions || "", docs = [], model = "gpt-realtime-mini";
    if (webCalls) { try { const s = await webCalls.sessionFor(agent, school); instructions = s.instructions; docs = s.docs; model = s.model; } catch (_) {} }
    const toolTokens = pricing.tokensOf(JSON.stringify(webCalls ? webCalls.TOOLS : [])) + (Array.isArray(agent.tools) ? agent.tools.length * 60 : 0);
    const promptTokens = pricing.tokensOf(instructions) + toolTokens;
    const r = rates();
    const carrier = nums.length ? r.carrierIn : 0;
    const per = pricing.estimatePerMinute({ model, promptTokens, carrierCentsPerMin: carrier });
    const lat = pricing.estimateLatency({ model, phone: nums.length > 0, knowledge: docs.length > 0 });
    const seen = await store.agents.latencyStats(sid, agent.id).catch(() => null);
    const kbBudget = docs.length ? 1100 : 0;      // up to 4 guide snippets per lookup
    return {
      model, tier: per.tier, rates: per.rates, phone_numbers: nums,
      cost: { low: per.low, high: per.high, carrier_cents_per_min: carrier, phone: nums.length > 0 },
      latency: { low: lat.low, high: lat.high, observed: seen },
      tokens: { low: promptTokens, high: promptTokens + kbBudget + 300, prompt: pricing.tokensOf(instructions), tools: toolTokens, knowledge: kbBudget, guides: docs.length },
    };
  }

  // ---------------- one school ----------------
  async function school(req, res, sid, parts, ctx, actor, audit) {
    const m = req.method;
    const [sub, id, sub2, id2, sub3] = parts; // e.g. agents/:id/versions/:v/restore

    if (sub === "agents") {
      if (!id && m === "GET") {
        await ensureInApp(sid, actor); await ensureStudent(sid, actor);
        const [list, nums] = await Promise.all([store.agents.list(sid), store.agents.phoneNumbers(sid)]);
        return send(res, 200, { agents: list.map((a) => ({ ...a, phone_numbers: nums[a.id] || [] })) });
      }
      if (!id && m === "POST") {
        const b = await readBody(req);
        // A template the platform admin made (Milestone 2).
        if (agentTemplates && /^tpl_/.test(String(b.template || ""))) {
          const t = await agentTemplates.byKey(b.template);
          if (!t) throw bad(400, "That template isn't available any more. Pick another one.");
          const input = agentTemplates.inputFor(t, agentInput, b.name);
          await checkKnowledge(sid, null, input);
          const a = await store.agents.create(sid, { ...input, note: `Created from the ${t.name} template` }, actor);
          await audit("agent.created", "agent", a.id, null, { name: a.name, type: a.type, template: t.name });
          return send(res, 201, { agent: a });
        }
        const all = tpl();
        // "blank" = from scratch: nothing pre-written. "custom" = the old minimal starter.
        const blank = b.template === "blank" || b.template == null;
        const key = PICKER.includes(b.template) ? b.template : "custom";
        const base = blank ? { name: "New agent", greeting: "", instructions: "" }
          : key === "custom" ? { name: "New agent", greeting: "", instructions: "# Role\nYou are the assistant for {{school_name}}." } : stripMeta(all[key]);
        const input = { ...base, ...agentInput({ ...b, name: b.name || base.name }, { partial: true }), type: key === "custom" ? "custom" : key };
        // "Conversational flow": start from a small flow; the template's prompt becomes the global prompt.
        if (input.mode === "flow" && !input.flow) input.flow = blank ? blankFlow() : starterFlow(key === "custom" ? "" : base.instructions);
        await checkKnowledge(sid, null, input);
        const a = await store.agents.create(sid, { ...input, note: blank ? "Created from scratch" : key === "custom" ? "Created" : `Created from the ${all[key].name} template` }, actor);
        await audit("agent.created", "agent", a.id, null, { name: a.name, type: a.type });
        return send(res, 201, { agent: a });
      }
      // Import from a JSON file (Retell, Vapi, ElevenLabs or DSS Voice). preview: true only reports.
      // Platform admins only: schools don't import or export agents themselves.
      if (id === "import" && !sub2 && m === "POST") {
        if (!ctx.isSuper) throw bad(403, "Only the platform admin can import agents.");
        const b = await readBody(req);
        const r = importAgent(b.file);
        const input = { ...agentInput({ ...r.input, name: str(b.name, 80) || r.name }, { partial: true }), type: "custom" };
        if (input.mode === "flow" && !input.flow) throw bad(400, "The flow in this file has no steps.");
        if (input.mode !== "flow") delete input.flow;
        const report = { source: r.source, name: input.name, mode: input.mode || "single_prompt", brought: r.brought, skipped: r.skipped };
        if (b.preview) return send(res, 200, { preview: report });
        await checkKnowledge(sid, null, input);
        const a = await store.agents.create(sid, { ...input, note: `Imported from ${r.source}` }, actor);
        await audit("agent.imported", "agent", a.id, null, { name: a.name, source: r.source, skipped: r.skipped.length });
        return send(res, 201, { agent: a, report });
      }
      if (!id) return send(res, 404, { error: "not_found" });
      const agent = await mustAgent(sid, id);
      if (!sub2 && m === "GET") return send(res, 200, { agent, versions: await store.agents.versions(sid, id) });
      if (!sub2 && m === "PATCH") {
        const b = await readBody(req);
        const input = agentInput(b, { partial: true });
        if (CHAT_TYPES.includes(agent.type)) delete input.type;
        // Single prompt or conversational flow is chosen once, when the agent is created.
        if (input.mode !== undefined && input.mode !== (agent.mode || "single_prompt")) throw bad(400, "An agent's type (single prompt or conversational flow) can't be changed. Create a new agent instead.");
        await checkKnowledge(sid, id, input);
        const r = await store.agents.update(sid, id, input, actor, str(b.note, 200));
        if (r.changed) await audit("agent.updated", "agent", id, { version: agent.version }, { version: r.agent.version, fields: Object.keys(input).filter((k) => JSON.stringify(input[k]) !== JSON.stringify(agent[k])) });
        return send(res, 200, { agent: r.agent, changed: r.changed, versions: await store.agents.versions(sid, id) });
      }
      if (!sub2 && m === "DELETE") {
        if (CHAT_TYPES.includes(agent.type)) throw bad(400, "Nicky can't be deleted. Pause it instead.");
        const keys = await store.media.keysForAgent(sid, id);
        await store.agents.remove(sid, id);
        for (const k of keys) { try { fs.unlinkSync(mediaPath(k)); } catch (_) {} }
        await audit("agent.deleted", "agent", id, { name: agent.name, type: agent.type }, null);
        return send(res, 200, { ok: true });
      }
      if (sub2 === "status" && m === "POST") {
        const b = await readBody(req);
        if (!["active", "paused"].includes(b.status)) throw bad(400, "Status must be active or paused.");
        const a = await store.agents.setStatus(sid, id, b.status);
        await audit(b.status === "paused" ? "agent.paused" : "agent.resumed", "agent", id, { status: agent.status }, { status: b.status });
        return send(res, 200, { agent: a });
      }
      if (sub2 === "export" && m === "GET") {
        if (!ctx.isSuper) throw bad(403, "Only the platform admin can export agents.");
        return send(res, 200, { file: exportAgent(agent) });
      }
      if (sub2 === "copy" && m === "POST") {
        const { id: _i, school_id, status, version, created_at, updated_at, ...fields } = agent;
        const a = await store.agents.create(sid, { ...fields, type: CHAT_TYPES.includes(agent.type) ? "custom" : agent.type, name: ("Copy of " + agent.name).slice(0, 80), note: `Copied from ${agent.name} v${agent.version}` }, actor);
        await audit("agent.copied", "agent", a.id, null, { from: agent.id, name: a.name });
        return send(res, 201, { agent: a });
      }
      if (sub2 === "versions") {
        if (!id2 && m === "GET") return send(res, 200, { versions: await store.agents.versions(sid, id) });
        if (id2 && !sub3 && m === "GET") { const v = await store.agents.version(sid, id, id2); return v ? send(res, 200, { version: v }) : send(res, 404, { error: "not_found" }); }
        if (id2 && sub3 === "restore" && m === "POST") {
          const r = await store.agents.rollback(sid, id, id2, actor);
          if (!r) return send(res, 404, { error: "not_found" });
          await audit("agent.rolled_back", "agent", id, { version: agent.version }, { version: r.agent.version, restored: Number(id2) });
          return send(res, 200, { agent: r.agent, changed: r.changed, versions: await store.agents.versions(sid, id) });
        }
      }
      // Agent details strip: cost per minute, latency and tokens (estimates).
      if (sub2 === "details" && m === "GET") return send(res, 200, await details(sid, agent));
      // Signing secret for this agent's own webhook (Global settings > Webhook settings).
      if (sub2 === "webhook-secret" && m === "GET") return send(res, 200, { secret: agentWebhookSecret(id) });
      // Guides this agent can attach, and which are attached now.
      if (sub2 === "knowledge" && m === "GET") {
        const docs = await store.kb.attachable(sid, id);
        return send(res, 200, { docs: docs.map((d) => ({ ...d, own: d.agent_id === id })), knowledge: agent.knowledge });
      }
      // Live OpenAI web call (WebRTC in the browser, key stays on the server).
      if (sub2 === "web-call" && webCalls) {
        if (!id2 && m === "POST") {
          // Optional { draft }: test unsaved changes. Checked exactly like a save
          // (same validation, same knowledge rules), but nothing is stored.
          const b = await readBody(req);
          let use = agent;
          if (b && b.draft && typeof b.draft === "object") {
            const input = agentInput({ ...b.draft, name: b.draft.name || agent.name }, { partial: true });
            delete input.type; delete input.mode;
            await checkKnowledge(sid, id, input);
            use = { ...agent, ...input, id: agent.id, school_id: agent.school_id, version: agent.version };
          }
          return send(res, 201, { ...(await webCalls.start(sid, use, actor)), draft: use !== agent });
        }
        if (id2 && sub3 === "tool" && m === "POST") return send(res, 200, await webCalls.tool(sid, id, id2, await readBody(req)));
        if (id2 && sub3 === "end" && m === "POST") return send(res, 200, await webCalls.end(sid, id, id2, await readBody(req)));
        if (id2 && !sub3 && m === "GET") return send(res, 200, webCalls.info(sid, id, id2));
      }
      // A short-lived token for the Test agent panel: the chat runs this agent's saved settings.
      if (sub2 === "test-token" && m === "POST") {
        return send(res, 200, { token: testTokens.issue(actor.email, 5, { agentId: id, platformSchoolId: sid }) });
      }
      return send(res, 404, { error: "not_found" });
    }

    if (sub === "knowledge") {
      if (m !== "GET") requireFeature(await store.school.get(sid), "knowledge_upload", ctx);   // reading stays possible
      const sp = new URL(req.url, "http://x").searchParams;
      // scope: ?agent=<id> for one agent's private guides, otherwise school-wide
      const scopeFrom = async (agentId) => {
        if (agentId && agentId !== "school") { await mustAgent(sid, agentId); return { schoolId: sid, agentId }; }
        return { schoolId: sid, agentId: null };
      };
      if (!id && m === "GET") {
        const scope = await scopeFrom(sp.get("agent"));
        const [docs, media] = await Promise.all([store.kb.list(sid, scope), store.media.list(sid, scope)]);
        return send(res, 200, { docs, media: media.map(mediaOut) });
      }
      if (id === "global" && m === "GET") {
        const [docs, media] = await Promise.all([store.kb.listGlobal(), store.media.list(null)]);
        return send(res, 200, { docs, media: media.map(mediaOut), readOnly: !ctx.isSuper });
      }
      if (id === "global" && sub2 === "docs" && id2 && m === "GET") { const d = await store.kb.getGlobal(id2); return d ? send(res, 200, { doc: d, readOnly: true }) : send(res, 404, { error: "not_found" }); }
      if (id === "upload" && m === "POST") {
        const scope = await scopeFrom(sp.get("agent"));
        const out = await saveUpload(req, scope, actor, (a, t, i, b4, af) => audit(a, t, i, b4, { ...af, agent: scope.agentId }));
        return send(res, 201, out);
      }
      if (id === "docs") {
        if (!sub2 && m === "POST") {
          const b = await readBody(req);
          const scope = await scopeFrom(b.agentId);
          const doc = await createDoc(scope, docInput(b, { partial: false }), actor);
          await audit("knowledge.doc_added", "kb_document", doc.id, null, { title: doc.title, agent: scope.agentId });
          return send(res, 201, { doc });
        }
        if (sub2 && m === "GET") { const d = await store.kb.get(sid, sub2); return d ? send(res, 200, { doc: d }) : send(res, 404, { error: "not_found" }); }
        if (sub2 && m === "PATCH") {
          const cur = await store.kb.get(sid, sub2);
          if (!cur) return send(res, 404, { error: "not_found" });
          const d = await store.kb.update(sid, sub2, docInput(await readBody(req), { partial: true }));
          await audit("knowledge.doc_updated", "kb_document", d.id, { size: cur.size }, { title: d.title, size: d.size });
          return send(res, 200, { doc: d });
        }
        if (sub2 && m === "DELETE") {
          const cur = await store.kb.get(sid, sub2);
          if (!cur) return send(res, 404, { error: "not_found" });
          await store.kb.remove(sid, sub2);
          await audit("knowledge.doc_removed", "kb_document", sub2, { title: cur.title }, null);
          return send(res, 200, { ok: true });
        }
      }
      if (id === "media" && sub2 && m === "DELETE") {
        const r = await store.media.remove(sid, sub2);
        if (!r) return send(res, 404, { error: "not_found" });
        try { fs.unlinkSync(mediaPath(r.storage_key)); } catch (_) {}
        await audit("knowledge.media_removed", "kb_media", sub2, null, null);
        return send(res, 200, { ok: true });
      }
      return send(res, 404, { error: "not_found" });
    }
    return null; // not ours
  }

  // ---------------- global knowledge (platform admins) ----------------
  async function admin(req, res, parts, actor, audit) {
    const m = req.method;
    const [, id, sub2] = parts; // knowledge/...
    const scope = { schoolId: null, agentId: null };
    if (!id && m === "GET") { const [docs, media] = await Promise.all([store.kb.listGlobal(), store.media.list(null)]); return send(res, 200, { docs, media: media.map(mediaOut) }); }
    if (id === "upload" && m === "POST") return send(res, 201, await saveUpload(req, scope, actor, audit));
    if (id === "docs") {
      if (!sub2 && m === "POST") { const doc = await createDoc(scope, docInput(await readBody(req), { partial: false }), actor); await audit("knowledge.doc_added", "kb_document", doc.id, null, { title: doc.title, scope: "global" }); return send(res, 201, { doc }); }
      if (sub2 && m === "GET") { const d = await store.kb.getGlobal(sub2); return d ? send(res, 200, { doc: d }) : send(res, 404, { error: "not_found" }); }
      if (sub2 && m === "PATCH") { const d = await store.kb.updateGlobal(sub2, docInput(await readBody(req), { partial: true })); if (!d) return send(res, 404, { error: "not_found" }); await audit("knowledge.doc_updated", "kb_document", d.id, null, { title: d.title, scope: "global" }); return send(res, 200, { doc: d }); }
      if (sub2 && m === "DELETE") { const n = await store.kb.removeGlobal(sub2); if (!n) return send(res, 404, { error: "not_found" }); await audit("knowledge.doc_removed", "kb_document", sub2, null, { scope: "global" }); return send(res, 200, { ok: true }); }
    }
    if (id === "media" && sub2 && m === "DELETE") {
      const r = await store.media.remove(null, sub2);
      if (!r) return send(res, 404, { error: "not_found" });
      try { fs.unlinkSync(mediaPath(r.storage_key)); } catch (_) {}
      await audit("knowledge.media_removed", "kb_media", sub2, null, { scope: "global" });
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: "not_found" });
  }

  // ---------------- shared: voices, preview, templates ----------------
  async function voiceList(req, res) {
    let grok = [];
    try { const c = await voices.list(); grok = c.ids || []; } catch (_) {}
    if (!grok.length) grok = GROK_VOICES;   // xAI's built-in voices, when the live list can't be read
    const ready = { grok: !!(env.xaiKey || env.xaiTokenUrl), openai: !!env.openaiKey };
    return send(res, 200, { grok, openai: OPENAI_VOICES, ready });
  }
  async function preview(req, res) {
    const b = await readBody(req);
    const provider = b.provider === "openai" ? "openai" : "grok";
    const voice = String(b.voice || "").toLowerCase();
    if (!/^[a-z0-9_-]{1,60}$/.test(voice)) throw bad(400, "Pick a voice first.");
    if (provider === "openai" ? !env.openaiKey : !(env.xaiKey || env.xaiTokenUrl)) throw bad(400, `The ${provider === "openai" ? "OpenAI" : "xAI"} key is not set on the server.`);
    if (!openUpstream) throw bad(503, "Voice preview is not available.");
    try {
      const s = config.globalSettings();
      const audio = await require("../voice-preview").preview({ provider, voice, name: str(b.name, 80) || s.agentName, openUpstream, settings: s });
      res.writeHead(200, { "Content-Type": "audio/wav", "Content-Length": audio.length, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      return res.end(audio);
    } catch (e) {
      log.warn("voice_preview_failed", { provider, voice, msg: String(e.message).slice(0, 120) });
      throw bad(502, "Could not play this voice. It may not exist for this provider.");
    }
  }
  async function templateList(req, res) {
    const all = tpl();
    const own = agentTemplates ? await agentTemplates.list() : [];
    return send(res, 200, { templates: [
      ...PICKER.map((k) => ({ key: k, name: all[k].name, description: all[k].description, built_in: true })),
      ...own.map((t) => ({ key: t.key, name: t.name, description: t.description, built_in: false, mode: t.mode })),
    ] });
  }

  // GET /kb-files/<id>/<name>: media for chat cards (random id, like an unlisted link).
  async function serveMedia(req, res, url) {
    const mm = /^\/kb-files\/([0-9a-f-]{36})\/([A-Za-z0-9][A-Za-z0-9._-]{0,119})$/i.exec(url);
    if (!mm) { res.writeHead(404); return res.end(); }
    const m = await store.media.byId(mm[1]);
    if (!m || m.filename !== mm[2]) { res.writeHead(404); return res.end(); }
    const file = mediaPath(m.storage_key);
    let st; try { st = fs.statSync(file); } catch (_) { res.writeHead(404); return res.end(); }
    const base = { "Content-Type": m.mime, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes", "Cross-Origin-Resource-Policy": "cross-origin" };
    if (m.mime === "application/pdf") base["Content-Disposition"] = "inline";
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (r && (r[1] || r[2])) {
      const start = r[1] ? Number(r[1]) : Math.max(0, st.size - Number(r[2]));
      const end = r[1] && r[2] ? Math.min(Number(r[2]), st.size - 1) : st.size - 1;
      if (start > end || start >= st.size) { res.writeHead(416, { "Content-Range": "bytes */" + st.size }); return res.end(); }
      res.writeHead(206, { ...base, "Content-Range": `bytes ${start}-${end}/${st.size}`, "Content-Length": end - start + 1 });
      if (req.method === "HEAD") return res.end();
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...base, "Content-Length": st.size });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  }

  return { school, admin, voiceList, preview, templateList, serveMedia, ensureInApp, ensureStudent };
}

module.exports = { cleanWebhooks, E164, createAgentsApi, agentInput };
