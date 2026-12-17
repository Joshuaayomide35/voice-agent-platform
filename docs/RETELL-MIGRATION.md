# Moving Core Driving School from Retell (side-by-side test)

**Quickest way (platform admin only):** in Retell, open the agent and click Export.
In DSS Voice, View as the school, go to Agents → Import and choose that file. You see what comes over (prompt or
conversation flow, welcome message, voice, language, call settings, functions,
transfer number, post-call fields) and what doesn't, with the reason, before
anything is saved. Vapi and ElevenLabs exports, and DSS Voice's own
"Export JSON", import the same way. The steps below are the older script route.

Goal: run Core Driving School's current Retell agent on the platform, on a
separate **test number**, while the live Retell number keeps working. Switch
the real number over only after both have been compared.

## 1. Collect from Retell

| From Retell | Put it in |
|---|---|
| Agent prompt (General prompt / single prompt) | `migrations/retell/core-prompt.txt` |
| Begin message | `agent.greeting` (use `{{school_name}}` instead of the name if you like) |
| Voice | closest Grok voice in `agent.voice` and OpenAI voice in `agent.openai_voice` (try them with **Listen** in the agent editor) |
| Knowledge base files | `migrations/retell/kb/*.md` (or `.txt` / `.json`), listed under `knowledge` |
| Custom functions that call n8n | `webhooks` (one entry per function: name, description, URL, parameters) |
| Transfer call number | `agent.transfer_number` |
| After-hours behaviour | `agent.after_hours_message` + working hours in the editor |

n8n webhooks receive a POST with JSON:
`{ "tool": "...", "args": { ... }, "call": { "id", "direction", "from", "to" }, "school": { "id", "crm_school_id", "name" }, "agent": { "id", "name" } }`.
Whatever they answer (JSON or text) is read back to the agent. If a webhook has
`secret_ref` (for example `N8N_CORE_SECRET`), the request carries
`X-Signature: sha256=<HMAC of the body>` using that Key Vault / environment secret.
Retell custom functions send their arguments in a different shape, so check each
n8n flow reads `body.args`.

## 2. Import

```
cp migrations/retell/core-driving-school.example.json migrations/retell/core-driving-school.json
# fill it in, put the prompt and KB files next to it
node scripts/retell-import.js migrations/retell/core-driving-school.json --dry-run
node scripts/retell-import.js migrations/retell/core-driving-school.json
```

The script:
- creates or updates the agent "Core Front Desk (from Retell)" in the school;
- saves the knowledge files as that agent's private guides;
- assigns the test number to it.

Every import is saved as a new agent version, so you can roll back. It is safe
to run again.

## 3. Test side by side

1. In Schools → Core Driving School, turn on **Phone calls**.
2. In Phone Numbers, check the test number shows the imported agent. If you
   added it with its Twilio SID, its voice webhook already points here.
   Otherwise set it in Twilio to `POST https://<server>/twilio/voice`.
3. Call the Retell number and the test number with the same questions:
   prices, availability (n8n), booking, after hours, "can I talk to a person".
4. Compare in **Calls**: transcript, summary, outcome, tool actions (webhook
   results are in the CRM / Tool Actions tab), cost.
5. Adjust the prompt in the agent editor. Every save is a version; roll back
   any time.

## 4. Switch the real number

When the test agent is as good or better:
1. Add the real number in Phone Numbers (from Twilio, or port it to Twilio first).
2. Assign the agent.
3. Keep the Retell agent untouched for a week as a fallback. Pointing the
   number's webhook back to Retell is the rollback.
