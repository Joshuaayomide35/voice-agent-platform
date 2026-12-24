"use strict";
// Setup guide (Milestone 2): the onboarding agent for new schools on DSS Voice.
//   progress()  a checklist worked out from the school's real data, so steps tick themselves off
//   chat()      text answers from the platform guide below plus this school's progress
//   voice()     the same guide as a short voice call in the browser (OpenAI Realtime)
// It helps the school's admins; it isn't one of the school's agents and uses no call minutes.
const log = require("../log");
const { isOn } = require("./features");

const bad = (status, message, extra = {}) => Object.assign(new Error(message), { status, problems: [message], ...extra });

// How DSS Voice works, in the words the app uses. Keep in step with the app's pages.
const GUIDE = `# DSS Voice: how it works
DSS Voice gives a driving school AI agents that answer phone calls and chat with students and parents.
Menu: Home, Conductor, Agents, Knowledge Base, Phone Numbers, Dialer, Website Agent, Calls, Live Now, Analytics, CRM & API, Settings.
Some pages only show if the platform admin (DSS) turned that feature on for the school.

## Opening hours and school details: Settings
- Settings > General: school name and time zone. Settings > Working hours: the days and hours the office is open.
- The agent uses the hours to say if the office is open, and takes messages when it's closed.

## Guides: Knowledge Base
- Add the school's facts as guides: prices, packages, locations, cancellation rules, road test steps, documents to bring.
- "New guide" to write one, or upload a file (PDF, Word, text). Short, clear guides with headings work best.
- Agents read the guides during calls. In an agent's settings you choose "All school guides" or "Only attached guides".

## Agents
- Agents > Create agent. Pick "Single prompt" (easiest) or "Conversational flow" (steps on a canvas).
- Start from scratch or from a template (Sales, Customer Service, Front Desk, Reminders, and DSS templates).
- In the editor: the welcome message (first thing it says), the instructions (who it is and what it does), voice (OpenAI or Grok, and the voice), language.
- Use {{school_name}} in text and it becomes the school's name.
- Test agent (top right) starts a voice call in the browser. Test calls are free and are marked Test in Calls.
- Save to keep changes; each save is a version you can go back to.
- Side panel: Knowledge Base, speech, call settings (silence, max length), tool permissions (look up, book, update, transfer, take messages), post-call extraction, webhooks, Phone & transfers.

## Phone Numbers
- If the school manages its own numbers: Phone Numbers > Get a number to search and buy a US number, or connect a number the school already has. Then pick the agent that answers it.
- If not, the platform admin buys and attaches the number; the school sees it on the agent's page under Phone & transfers.

## Dialer (outbound calls)
- Dialer > Create campaign. Standard campaign: upload a CSV or Excel list and the agent calls everyone on it.
- Auto-enroll campaign: people are added by themselves when a call matches your rules (asked for a callback, missed or very short call, after hours, needs attention, or anyone who called), or when your CRM sends them, and the agent calls them after the wait you set.
- Pick the agent and the number to call from, set calling hours and retries, then Start.

## Conductor
- Conductor (top of the menu) is an assistant that does the work for you: "build me an agent for...", "why did this call go wrong?", "set up callbacks". It asks you to Confirm before it changes anything.

## Website Agent
- Deploy > Website Agent. Pick the agent, add the school's website addresses, then copy the code and paste it before </body> on the website.
- Turn on "Show on my website". Text chat is free; voice uses call minutes. "Preview on this page" shows the real widget.

## Calls, Live Now, Analytics
- Calls: every call and chat with the transcript, summary, mood, cost and anything the caller asked for. Follow-ups lists calls needing a person.
- Live Now: calls happening right now. Analytics: calls, minutes, outcomes and cost over time.

## Team and alerts: Settings
- Settings > Team members > Invite: add staff by email. Admin can change things; Staff can only look.
- Settings > Notifications: emails that get an alert when a caller wants a callback or a call needs attention.
- Settings > Minutes: the school's prepaid call minutes, if DSS turned them on. DSS adds minutes.

## Getting help
- For billing, minutes, phone numbers the school can't manage, or anything broken, contact DSS (the platform admin).`;

const STEPS = [
  { key: "hours", title: "Set your opening hours", help: "So the agent knows when the office is open.", to: "/settings/hours" },
  { key: "knowledge", title: "Add your school's guides", help: "Prices, packages, locations and rules the agent can answer from.", to: "/knowledge", feature: "knowledge_upload" },
  { key: "agent", title: "Create your agent", help: "Start from a template and make it yours.", to: "/agents" },
  { key: "test", title: "Test your agent", help: "Open the agent and press Test agent to talk to it.", to: "/agents" },
  { key: "phone", title: "Connect a phone number", help: "Buy a number or connect yours, then pick the agent that answers.", to: "/phone-numbers", feature: "phone_calls", managed: "Your platform admin connects your phone number." },
  { key: "website", title: "Add the agent to your website", help: "Copy one line of code to your website.", to: "/website-agent", feature: "website_agent" },
  { key: "team", title: "Invite your team", help: "Add the staff who'll check calls and messages.", to: "/settings/team" },
  { key: "alerts", title: "Choose who gets call alerts", help: "Emails for callbacks and calls that need a person.", to: "/settings/notifications" },
];

function createSetupGuide({ store, pool, env = {}, fetchImpl = globalThis.fetch }) {
  const q = (sql, args) => pool.query(sql, args);

  async function progress(sid, ctx) {
    const school = await store.school.get(sid);
    if (!school) throw bad(404, "School not found.");
    const [kb, agents, tests, nums, team, widget, notif] = await Promise.all([
      q("SELECT count(*)::int n FROM platform.kb_documents WHERE school_id = $1", [sid]),
      q("SELECT count(*)::int n FROM platform.agents WHERE school_id = $1 AND type NOT IN ('in_app_assistant','student_assistant')", [sid]),
      q("SELECT count(*)::int n FROM platform.calls WHERE school_id = $1 AND is_test", [sid]),
      q("SELECT count(*)::int n FROM platform.phone_numbers WHERE school_id = $1 AND agent_id IS NOT NULL AND status = 'active'", [sid]),
      q("SELECT count(*)::int n FROM platform.users WHERE school_id = $1", [sid]),
      q("SELECT enabled, cardinality(allowed_origins) AS sites FROM platform.website_widgets WHERE school_id = $1", [sid]),
      q("SELECT notifications FROM platform.schools WHERE id = $1", [sid]),
    ]);
    const hoursSet = (() => { const h = school.working_hours; return !!h && typeof h === "object" && Object.values(h).some((v) => Array.isArray(v) ? v.length > 0 : !!v); })();
    const emails = ((notif.rows[0] && notif.rows[0].notifications) || {}).emails;
    const done = {
      hours: hoursSet, knowledge: kb.rows[0].n > 0, agent: agents.rows[0].n > 0, test: tests.rows[0].n > 0, phone: nums.rows[0].n > 0,
      website: !!(widget.rows[0] && widget.rows[0].enabled && widget.rows[0].sites > 0), team: team.rows[0].n > 1, alerts: Array.isArray(emails) && emails.length > 0,
    };
    const steps = [];
    for (const s of STEPS) {
      const on = !s.feature || isOn(school, s.feature);
      if (!on && !s.managed) continue;                    // the school can't do this step: leave it out
      if (!on && s.managed && !ctx.isSuper) { steps.push({ key: s.key, title: s.title, help: s.managed, to: null, done: done[s.key], managed: true }); continue; }
      steps.push({ key: s.key, title: s.title, help: s.help, to: s.to, done: done[s.key] });
    }
    const n = steps.filter((s) => s.done).length;
    return { steps, done: n, total: steps.length, complete: n === steps.length };
  }

  async function brief(sid, ctx) {
    const p = await progress(sid, ctx);
    const school = await store.school.get(sid);
    return [
      `You are the setup guide inside DSS Voice, helping ${ctx.user && ctx.user.name ? ctx.user.name : "an admin"} at ${school.name} (a driving school) set up their school.`,
      "Answer how-to questions about DSS Voice from the guide below. Give the exact place in the app (menu > page > button) and short numbered steps when there's more than one.",
      "Keep it short and friendly. If the guide doesn't cover it, say so and suggest contacting DSS. Don't invent buttons or features. You can't change anything yourself.",
      "",
      `## ${school.name}'s setup progress (${p.done} of ${p.total} done)`,
      ...p.steps.map((s) => `- [${s.done ? "x" : " "}] ${s.title}${s.managed ? " (done by the platform admin)" : ""}`),
      "When they ask what to do next, point to the first step that isn't done.",
      "",
      GUIDE,
    ].join("\n");
  }

  const openaiKey = () => process.env.OPENAI_API_KEY || env.openaiKey || "";
  const xaiKey = () => process.env.XAI_API_KEY || env.xaiKey || "";

  async function chat(sid, ctx, messages) {
    const list = (Array.isArray(messages) ? messages : []).slice(-16)
      .map((m) => ({ role: m && m.role === "assistant" ? "assistant" : "user", content: String((m && m.content) || "").slice(0, 1500) }))
      .filter((m) => m.content.trim());
    if (!list.length || list[list.length - 1].role !== "user") throw bad(400, "Type a question.");
    const m = openaiKey() ? { url: "https://api.openai.com/v1/chat/completions", key: openaiKey(), model: process.env.SETUP_GUIDE_MODEL || "gpt-4.1-mini" }
      : xaiKey() ? { url: (env.xaiApiBase || "https://api.x.ai") + "/v1/chat/completions", key: xaiKey(), model: "grok-3-mini" } : null;
    if (!m) throw bad(503, "The setup guide isn't available: no AI key is set on the server.");
    let data;
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 25000);
      const r = await fetchImpl(m.url, { method: "POST", signal: ctrl.signal, headers: { Authorization: "Bearer " + m.key, "Content-Type": "application/json" },
        body: JSON.stringify({ model: m.model, max_tokens: 500, temperature: 0.3, messages: [{ role: "system", content: await brief(sid, ctx) }, ...list] }) });
      clearTimeout(t);
      data = await r.json().catch(() => ({}));
      if (!r.ok) { log.warn("setup_guide_model_error", { status: r.status }); throw new Error("model"); }
    } catch (_) { throw bad(502, "The setup guide couldn't answer just now. Try again in a moment."); }
    const reply = String((((data.choices || [])[0] || {}).message || {}).content || "").trim();
    return { reply: reply || "Sorry, I didn't get that. Could you ask another way?" };
  }

  async function voice(sid, ctx) {
    const k = openaiKey();
    if (!k) throw bad(503, "Voice help needs OpenAI on the server. Use the chat instead.");
    const body = { expires_after: { anchor: "created_at", seconds: 600 }, session: {
      type: "realtime", model: process.env.SETUP_GUIDE_VOICE_MODEL || "gpt-realtime-mini", output_modalities: ["audio"],
      instructions: (await brief(sid, ctx)) + "\n\nThis is a voice call: speak naturally, one or two sentences at a time, and don't read out symbols or long lists.",
      audio: { input: { transcription: { model: "gpt-4o-mini-transcribe" }, turn_detection: { type: "server_vad" } }, output: { voice: "marin" } } } };
    let r, data;
    try {
      r = await fetchImpl("https://api.openai.com/v1/realtime/client_secrets", { method: "POST", headers: { Authorization: "Bearer " + k, "Content-Type": "application/json" }, body: JSON.stringify(body) });
      data = await r.json().catch(() => ({}));
    } catch (_) { throw bad(502, "Couldn't reach OpenAI. Try again."); }
    if (!r.ok) throw bad(502, "Voice help couldn't start. Use the chat instead.");
    return { client_secret: data.value || (data.client_secret && data.client_secret.value), calls_url: "https://api.openai.com/v1/realtime/calls",
      greeting: "Hi! I'm your setup guide. What would you like to set up?" };
  }

  return { progress, chat, voice, brief, GUIDE };
}

module.exports = { createSetupGuide, STEPS, GUIDE };
