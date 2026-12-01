# Phase 3: phone calls, transfers and outbound campaigns

## What is in it

- **Database** (`db/platform.sql`, safe to re-run):
  - Tables: `phone_numbers`, `calls`, `call_messages`, `call_actions`,
    `campaigns`, `campaign_contacts`. Every row has `school_id` and every query
    filters on it.
  - New agent fields: `transfer_number`, `transfer_agent_ids`, `webhooks`,
    `voicemail_message`. They are versioned and roll back like the others.
- **Carrier interface** (`src/platform/telephony/carriers/`):
  - Twilio first. Everything Twilio-specific (signatures, TwiML, REST, Media
    Streams format) is in one file.
  - Credentials: `<REF>_ACCOUNT_SID` / `<REF>_AUTH_TOKEN` from Key Vault
    (`TWILIO-ACCOUNT-SID`, `TWILIO-AUTH-TOKEN`), with an `.env` fallback.
  - The database stores only the reference name (`phone_numbers.credential_ref`,
    default `TWILIO`).
- **Inbound**:
  - `POST /twilio/voice` checks Twilio's signature, then: number (E.164) →
    school (must be active, Phone calls on) → assigned agent → working hours.
  - Open: the agent answers.
  - Closed with message taking on: the agent says the after-hours message and
    takes a message.
  - Closed with message taking off: the after-hours message is said, then the
    call hangs up.
- **Live audio**:
  - Twilio Media Streams over `WS /twilio/stream`. Each stream is authorised by
    a signed call id.
  - Audio is converted (8 kHz mu-law ↔ 24 kHz PCM16) for Grok or OpenAI, with
    automatic fallback to the other provider.
  - A number can instead use **SIP direct to OpenAI** (`audio_path = sip_openai`,
    needs `OPENAI_SIP_PROJECT_ID` and `OPENAI_WEBHOOK_SECRET`). Audio then goes
    straight to OpenAI, while tools and the transcript still run here through
    the call's sideband connection.
- **Tools on calls** (run on the server):
  - Nicky's `search_site` over the agent's scoped knowledge.
  - `end_call`, `take_message`, `transfer_to_agent`, `transfer_to_human`.
  - The agent's lookup webhooks (n8n).
- **Transfers**:
  - **Agent to agent**: the same call continues with the new agent's
    instructions, voice and knowledge, plus the conversation so far.
  - **Agent to person**: Twilio dials the transfer number. No answer, busy or
    failed brings the caller back to the agent, who takes a message; the call
    is marked `callback_requested` and `needs_attention`.
- **Outbound**:
  - Single test call: **Test call** in the admin, or
    `POST /platform/api/schools/:id/calls/outbound`.
  - **Campaigns**:
    - Contact lists in CSV or Excel (.xlsx), read on the server.
    - Calling days and hours, start and end dates, quiet hours (can run past
      midnight), retries (number of attempts, wait between them, which results
      to retry), voicemail detection (hang up, or leave the agent's voicemail
      message), and how many calls run at the same time.
    - A background worker claims due contacts from the database with
      `FOR UPDATE SKIP LOCKED`, so several servers never call the same person.
    - The campaign completes when every contact is done or failed.
- **Call end**:
  - The transcript is saved while the call runs.
  - At the end: an AI summary, mood and outcome; the duration; an estimated
    cost (carrier minutes + AI minutes, rates in `CALL_COST_*`); and
    `needs_attention` (callback, message taken, failed transfer, frustrated
    caller).
  - Ending twice (stream end + status webhook) is processed once.
- **Admin**:
  - **Phone Numbers**: table, plus a sheet to add a number from Twilio or by
    hand and assign an agent.
  - **Calls**: history table with filters, and a sheet with Transcript,
    Summary & Mood, and CRM / Tool Actions tabs.
  - **Campaigns**: list, create sheet, and a detail page with contact statuses
    and results.
  - **Test call** dialog.
  - Agent editor: a new **Phone & transfers** section.
- **Retell migration prep**:
  - `docs/RETELL-MIGRATION.md`
  - `migrations/retell/core-driving-school.example.json`
  - `scripts/retell-import.js`

## Settings

| Name | What |
|---|---|
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | Twilio account (Key Vault on Azure) |
| `TELEPHONY_PUBLIC_URL` | this server's https address, used in Twilio webhooks (`https://nicky.staging.ms`) |
| `TELEPHONY_SECRET` | signs call ids in webhook and stream URLs (required with more than one server) |
| `CAMPAIGN_WORKER=0` | turn the campaign worker off on this server |
| `OPENAI_SIP_PROJECT_ID`, `OPENAI_WEBHOOK_SECRET` | only for SIP-direct numbers; OpenAI webhook URL: `https://<server>/openai/sip` |
| `CALL_COST_CARRIER_IN/OUT`, `CALL_COST_GROK`, `CALL_COST_OPENAI` | cents per minute for the cost estimate |

Caddy already forwards everything (including WebSockets) to the service, so
`/twilio/*` needs no Caddy change.

## Not live-tested yet

The relay, transfers, campaigns and call end are covered by automated tests
using a fake Twilio and a fake voice provider. A real call needs a Twilio
number and the Grok / OpenAI keys on the server. SIP direct also needs an
OpenAI project with SIP enabled.
