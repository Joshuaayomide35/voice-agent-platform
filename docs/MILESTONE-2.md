# Milestone 2: integrations and agent options

What was added, where it lives in the app, and what the server needs.

## 1. Grok voice

- Agents > open an agent > voice menu: **Grok Voice** with the voices eve, ara, rex, sal, leo.
- Phone calls use the agent's chosen provider. Calls in the browser (Test agent, Website Agent voice) use OpenAI Realtime.
- If `XAI_API_KEY` isn't set, the voice menu says "Key not set on the server yet". Calls then use the backup provider, if the agent has one.

## 2. Call logs to the DSS CRM

Main admin menu: **CRM Call Logs**. Enter the CRM address (https), turn **Send call logs** on and save. The signing secret is shown once. Give it to the CRM developer.

Every finished call and chat of every school is sent once, as one `POST` per call:

```
POST <CRM address>
Content-Type: application/json
User-Agent: DSS-Voice-CallLogs/1.0
X-DSS-Event: call.log
X-DSS-Delivery: <uuid>            same on every retry: use it to skip duplicates
X-DSS-Timestamp: <unix seconds>
X-DSS-Signature: v1=<hex HMAC-SHA256(secret, timestamp + "." + raw body)>
```

Body (version 1):

```json
{
  "id": "delivery uuid", "event": "call.log", "version": 1, "sent_at": "ISO time", "test": false,
  "school": { "id": "uuid", "name": "Core Driving School", "crm_school_id": "1042", "timezone": "America/Chicago" },
  "call": {
    "id": "uuid", "channel": "phone | web", "direction": "inbound | outbound",
    "from": "+1...", "to": "+1...", "caller_name": "…", "agent_id": "uuid", "agent_name": "Sales & Support", "provider": "openai | grok | text",
    "status": "completed", "end_reason": "caller_hung_up", "outcome": "booked", "summary": "…", "mood": "happy", "mood_reason": "…",
    "needs_attention": false, "callback_requested": false, "after_hours": false, "is_test": false,
    "started_at": "…", "answered_at": "…", "ended_at": "…", "duration_sec": 95, "minutes": 1.58,
    "cost": { "total_usd": 0.071, "ai_usd": 0.055, "phone_usd": 0.016 },
    "extracted": { "any field the agent was set to pull out": "…" }, "campaign_id": null
  },
  "actions": [ { "kind": "tool", "name": "book_lesson_or_class", "ok": true, "at": "…", "input": {}, "output": {} } ],
  "transcript": [ { "speaker": "agent | caller", "agent_name": "…", "text": "…", "at": "…" } ]
}
```

How to check the signature (Node.js):

```js
const expected = "v1=" + crypto.createHmac("sha256", SECRET).update(req.headers["x-dss-timestamp"] + "." + rawBody).digest("hex");
const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(req.headers["x-dss-signature"]));
```

- Answer with any 2xx code. Anything else, or no answer within 10 seconds, is retried: 30 s, 1 min, 2 min and so on, up to 6 hours (8 tries).
- `transcript` is left out when "Include the full transcript" is off. Test calls are left out unless "Include test calls" is on.
- "Send past calls" sends calls from the last 1, 7 or 30 days that weren't sent yet.
- In production the secret can come from the server setting `CRM_LOG_SIGNING_SECRET` (Key Vault) instead of the stored copy.

## 3. Setup guide (onboarding agent for new schools)

- The school's **Home** page shows "Set up your school", for admins only. The checklist ticks itself off from the school's real data: hours, guides, agent, a test call, a phone number, the website agent, team and alert emails. Steps for switched-off features are left out.
- **Ask the setup guide** opens a chat, with a microphone button for voice. It knows how DSS Voice works and what this school has done so far.
- It uses no call minutes and isn't one of the school's agents. Settings: `SETUP_GUIDE_MODEL` (default gpt-4.1-mini) and `SETUP_GUIDE_VOICE_MODEL` (default gpt-realtime-mini).

## 4. Website Agent (students and parents)

- School menu: **Deploy > Website Agent**. The school picks the agent, lists its websites, sets the title, colour and first message, chooses chat and/or voice, and copies the code:

  `<script src="https://<server>/w/widget.js" data-key="wk_..." async></script>`
- It works only on the listed websites (and in the admin app's preview). "New code" replaces the key.
- Text chats answer from the agent's instructions and the school's guides (`WIDGET_CHAT_MODEL`, default gpt-4.1-mini). Voice is a browser call with the same agent.
- Every chat and voice call is saved in **Calls** as a web call, gets a summary, and goes to the CRM call log. Text chats are free; voice uses prepaid minutes.
- A **Website agent** switch was added to each school (on by default). Off hides the page and turns the widget off.

## 5. Prepaid minutes

- Main admin: **Schools > ⋯ > Minutes**. Turn prepaid on, add minutes (a minus number takes minutes off), set the warning level.
- Finished calls that aren't tests use their length, counted by the second. Text chats and test calls are free.
- Emails go to the school's admins, its alert emails and `PLATFORM_ALERT_EMAILS` when minutes run low, and again when they run out.
- At zero: new phone calls hear a short "not available" message, outbound and campaign calls wait, the website voice button is hidden, and built-in assistants won't start. A call already running finishes, so the balance can go a little below zero.
- Schools see their balance and history in **Settings > Minutes**. A notice shows on every page when minutes are low.
- Every change is in the ledger and the audit log.

## 6. Agent templates

- Main admin menu: **Agent Templates**. Write a template (name, what it's for, voice, welcome message, instructions), or use **Save as template** on any agent in the agent list.
- Schools see them in **Create agent** labelled "DSS template", next to the built-in ones. "Hide from schools" takes one out of the list without deleting it.
- A template copies the prompt, voice and settings, never the school's guides, phone numbers, webhooks or transfers. Agents made from a template don't change when the template does.

## Server settings

| Setting | Needed for |
|---|---|
| `XAI_API_KEY` | Grok voice |
| `OPENAI_API_KEY` | OpenAI voice, website chat, setup guide |
| `CRM_LOG_SIGNING_SECRET` | optional: the call log secret from Key Vault |
| `WIDGET_CHAT_MODEL`, `SETUP_GUIDE_MODEL`, `SETUP_GUIDE_VOICE_MODEL` | optional model choices |
| `PLATFORM_API_URL` | optional: the server address used in the website code (defaults to `TELEPHONY_PUBLIC_URL`) |
| `PLATFORM_ALERT_EMAILS` | optional: who at DSS gets low-minutes emails |
| `DB_AUTO_SETUP=1` | create or update the tables when the server starts |

New tables: `platform.platform_settings`, `platform.crm_log_deliveries`, `platform.minute_ledger`, `platform.agent_templates`, `platform.website_widgets`. New school columns: `minutes_enabled`, `minutes_balance`, `minutes_low_alert`. All are in `db/platform.sql` and safe to run again.

Tests: `test/platform-m2.test.js`.
