# Phase 4: CRM integration and Platform API

## What is in it

- **Database** (`db/platform.sql`, safe to re-run):
  - New tables: `crm_connections`, `crm_sandbox_records`, `api_keys`,
    `webhooks`, `webhook_deliveries`, `secrets`.
  - New columns on `phone_numbers`: `source`, `forward_from`,
    `caller_id_e164`, `caller_id_status`, `sip_uri`.
  - New column on `calls`: `caller_name`.
- **Secrets** (`src/platform/secrets.js`). A reference name is looked up in
  this order: environment, then Key Vault on demand, then the encrypted
  `platform.secrets` store (AES-256-GCM, key `PLATFORM_ENCRYPTION_KEY`).
  - Schools only get generated `S_...` names, scoped to their school.
  - Only platform admins can enter Key Vault names such as `CORE_CRM_TOKEN`.
  - This stops a school from aiming its CRM link or a webhook at the
    platform's own keys.
- **CRM connector** (`src/platform/crm/`), one per school:
  - **Sandbox**: a small CRM in PostgreSQL, so bookings can be tested end to
    end today.
  - **Live**: HTTP to the school's CRM, built from base URL, endpoint paths,
    auth header and field mapping.
  - When Harneet's API docs arrive, only the endpoint paths and field mapping
    change, either in the admin or in `DEFAULT_ENDPOINTS`.
- **Agent CRM tools on calls**: `find_student_or_lead`, `check_availability`,
  `book_lesson_or_class`, `move_lesson`, `cancel_lesson`, `create_lead`,
  `update_record`, `add_note_or_task`.
  - Gated by the school's **CRM actions** feature and the agent's
    permissions: Look up, Book, Update.
  - **Guardrail, enforced on the server:**
    1. A booking or change first returns the exact words to read back.
    2. It runs only when called again with the same details and
       `confirmed: true`.
    3. The caller must have said a clear yes after the read-back. "No",
       "wait" and similar are refused.
  - Every attempt (read-back, blocked, done, error) is saved in `call_actions`.
- **Caller ID lookup**:
  - On inbound calls, the caller's number is looked up in the CRM first
    (2.5 s limit).
  - A known student is greeted by first name. Their id and upcoming lessons
    go into the agent's context.
- **Platform API v1** (`/v1/...`, `src/platform/integrations.js`):
  - Endpoints: agents (GET/POST/PATCH), calls (GET list, GET one, POST start),
    campaigns (POST, POST contacts as JSON/CSV/xlsx), knowledge
    (GET/POST/PATCH/DELETE), schools (POST, platform key only).
  - Keys look like `sk_live_...`. Only the SHA-256 hash and a short prefix are
    stored; the full key is shown once.
  - Each key is limited to one school and the permissions it was given.
    Platform keys send `X-School-Id`.
  - Rate limit: 300 requests per minute per key.
- **Signed webhooks** (`src/platform/webhooks.js`):
  - Events: `call.started`, `call.ended`, `booking.created`, `message.taken`,
    `needs_attention`.
  - Headers: `X-Platform-Event`, `X-Platform-Delivery` (the same id on every
    retry), `X-Platform-Timestamp`, and
    `X-Platform-Signature: v1=hex(HMAC-SHA256(secret, timestamp + "." + raw body))`.
  - Retries back off exponentially (30 s, 1, 2, 4 min ... up to 6 h,
    8 attempts). Every attempt is logged.
  - The background worker shares the `CAMPAIGN_WORKER` switch.
- **Docs**:
  - OpenAPI 3.1, including the `webhooks` section and signature-check
    examples, at `/platform/api/openapi.json`.
  - Postman collection at `/platform/api/postman.json` and
    `docs/platform-api.postman_collection.json`.
  - Rebuild both with `node scripts/build-api-docs.js <base-url>`.
- **Admin**:
  - **CRM & API** page with four tabs:
    - CRM Connection, with Test, the field mapping, endpoints and Sandbox
      records.
    - API Keys, with create (key shown once) and revoke.
    - Webhooks, with Send test, a deliveries and retry sheet, and secret
      reveal and rotate.
    - API Docs, plus the full reference at `/app/api-docs`.
  - **Phone Numbers sheet** with three tabs:
    - **Buy / Assign** from the platform's Twilio account (search and buy).
    - **Forward existing**: keep the school's number, forward it to a platform
      number, and verify it as Twilio outbound caller ID.
    - **Import own**: the school's own Twilio account (stored encrypted) or
      its SIP trunk.

## New settings

| Name | What |
|---|---|
| `PLATFORM_ENCRYPTION_KEY` | Encrypts secrets typed in the admin. Put it in Key Vault (`PLATFORM-ENCRYPTION-KEY`). Never change it once secrets are stored. |
| `PLATFORM_API_URL` | Base URL shown in the API docs (defaults to `TELEPHONY_PUBLIC_URL` or the request host). |
| `WEBHOOK_WORKER_MS` | How often deliveries are sent (default 5000). |
| `CRM_ALLOW_PRIVATE_URLS=1` | Tests only: allows http/localhost CRM and webhook URLs. |

## Note

The web chat (Nicky inside the CRM) keeps its own page-action tools. The new
CRM tools are on phone calls. They can be added to the web chat later
through the same adapter.
