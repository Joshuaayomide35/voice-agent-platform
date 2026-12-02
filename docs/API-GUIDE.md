# API guide

For developers connecting the Driving School Software CRM, n8n, Zapier or
their own systems. The full reference is OpenAPI 3.1:

- Live: `https://<server>/platform/api/openapi.json`
- Postman: `https://<server>/platform/api/postman.json`
  (also `docs/platform-api.postman_collection.json`)
- In the admin app: **CRM & API > API Docs > Open API reference**

## Keys

Create keys in **CRM & API > API Keys** (school admins). The key is shown
once; only a hash is stored. Each key belongs to one school and has only the
permissions ticked when it was made:

| Scope | Allows |
| --- | --- |
| `agents:read` / `agents:write` | list / create and update agents |
| `calls:read` / `calls:write` | list and read calls / start outbound calls |
| `campaigns:write` | create campaigns, add contacts |
| `knowledge:read` / `knowledge:write` | read / add, change, delete guides |
| `schools:write` | create schools (platform keys only, made by Danubenet) |

Send it as a bearer token:

```bash
curl https://<server>/v1/calls?date=2026-12-01 -H "Authorization: Bearer sk_live_..."
```

Platform keys (no school) add `X-School-Id: <school id>` to act on one
school. Revoke a key in the same screen; it stops working at once.

Limit: 300 requests per minute per key. Over that you get `429`; wait a
minute and try again.

## Endpoints

| Method | Path | Scope | What it does |
| --- | --- | --- | --- |
| GET | `/v1/agents` | agents:read | List agents |
| POST | `/v1/agents` | agents:write | Create an agent (optionally from a template) |
| PATCH | `/v1/agents/{id}` | agents:write | Update an agent (new version saved) |
| GET | `/v1/calls` | calls:read | List calls. Filters: `date`, `from`, `to`, `agent_id`, `outcome`, `direction`, `needs_attention` |
| GET | `/v1/calls/{id}` | calls:read | One call with transcript, summary, mood and actions |
| POST | `/v1/calls` | calls:write | Start an outbound call: `{ "agent_id", "from_number_id" or "from", "to" }` |
| POST | `/v1/campaigns` | campaigns:write | Create a campaign (`"start": true` starts it) |
| POST | `/v1/campaigns/{id}/contacts` | campaigns:write | Add contacts as JSON, CSV or Excel |
| GET | `/v1/knowledge` | knowledge:read | List guides |
| POST | `/v1/knowledge` | knowledge:write | Add a guide (markdown) |
| PATCH / DELETE | `/v1/knowledge/{id}` | knowledge:write | Change or delete a guide |
| POST | `/v1/schools` | schools:write | Create a school (platform key) |

Phone numbers are E.164 (`+15551234567`). Times are ISO 8601 in UTC.

### Errors

Every error has the same shape:

```json
{ "error": { "code": "invalid", "message": "to must be a phone number like +15551234567", "problems": ["..."] } }
```

`400` bad input, `401` missing or revoked key, `403` the key lacks the scope
or the record is another school's, `404` not found, `429` too many requests.

## Example: start a call from the CRM

```bash
curl -X POST https://<server>/v1/calls \
  -H "Authorization: Bearer sk_live_..." -H "Content-Type: application/json" \
  -d '{"agent_id":"6f1c...","from_number_id":"2a9e...","to":"+15551234567"}'
```

The response has the call `id` and `status: "queued"`. Listen for
`call.ended` (below) or poll `GET /v1/calls/{id}`.

## Webhooks

Add receivers in **CRM & API > Webhooks** and choose events:

| Event | When |
| --- | --- |
| `call.started` | a phone call starts |
| `call.ended` | a phone call ends, after the summary, mood, outcome and cost are saved |
| `booking.created` | the agent booked a lesson (after the caller confirmed) |
| `message.taken` | the agent took a message or callback request |
| `needs_attention` | a call was flagged for a person |

Each delivery is a `POST` with JSON:

```json
{ "id": "<delivery id>", "event": "call.ended", "created_at": "2026-12-01T15:04:05Z",
  "school_id": "...", "crm_school_id": "core-1042", "data": { "call": { "id": "...", "outcome": "booked", "duration_sec": 97 } } }
```

Headers:

- `X-Platform-Event`: the event name.
- `X-Platform-Delivery`: the delivery id. It is the same on every retry, so
  use it to ignore duplicates.
- `X-Platform-Timestamp`: Unix seconds.
- `X-Platform-Signature`: `v1=<hex HMAC-SHA256(secret, timestamp + "." + raw body)>`.

Check the signature before trusting the body, and reject timestamps more than
5 minutes old:

```js
const crypto = require("crypto");
function verify(rawBody, headers, secret) {
  const ts = headers["x-platform-timestamp"];
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const want = "v1=" + crypto.createHmac("sha256", secret).update(ts + "." + rawBody).digest("hex");
  const got = String(headers["x-platform-signature"] || "");
  return got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
```

(A PHP version is in the OpenAPI document.) Reply with any `2xx` within 10
seconds. Anything else is retried: 30 s, 1, 2, 4 minutes and so on up to 6
hours, 8 attempts in all. Every attempt shows in the webhook's **Recent
deliveries**, with a **Retry now** button.

## Usage and cost data

Usage & Cost (AI minutes, Twilio minutes, costs per day, agent or school) is
in the admin app under **Analytics > Usage & Cost**, with **Export CSV**. The
CSV columns:

```
date,calls,answered,ai_minutes,grok_minutes,openai_minutes,phone_minutes,ai_cost_usd,phone_cost_usd,total_cost_usd
```

The last line is `TOTAL`. Costs are estimates from the rates a platform
admin sets.

## Testing

- Use **Send test** on a webhook to get a signed sample delivery.
- `POST /v1/calls` with `"test": true` marks the call as a test: it is left
  out of Analytics.
- The Postman collection has every request with example bodies; set the
  `baseUrl` and `apiKey` variables.

## Nicky in the student portal

Nicky can also sit inside the student portal. Each school has a **Student assistant** agent
(Agents page, tagged "Student portal"): its prompt, voice, language and guides are edited like
any agent. It never takes phone calls and can't be deleted (pause it instead).

To open it from the portal, the CRM signs the same short-lived Nicky token as for admins, with:

| Claim | Value |
|---|---|
| `portal` | `"student"` |
| `sub` | the student's id in the CRM |
| `schoolId` | the CRM school id |
| `firstName` | the student's first name (optional) |

Student ids are kept apart from admin ids, so a student never shares an admin's chat history.
The portal page passes Nicky the student's own actions in `window.NickyConfig.actions`
(for example `book_lesson`, `reschedule_lesson`, `cancel_lesson`); `run()` calls the portal's
own API with the student's login, so the portal decides what the student may do.
Set `includeTableRows: true` so Nicky can read the student's own lessons and payments.

A working sample is at `/student-portal` when `PREVIEW_MODE=1` or `STUDENT_PORTAL_DEMO=1`
(students `ava` and `liam`, password `student-demo-1`).
