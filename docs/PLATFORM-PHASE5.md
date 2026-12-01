# Platform Phase 5: Monitor, Analytics, Usage & Cost

## What was added

- **Follow-ups (Needs Attention queue)**
  - Calls > Follow-ups (schools) and Monitor > Follow-ups (platform admins,
    across schools): callbacks, messages and flagged calls with no one
    assigned yet.
  - **Mark as handled** sets `calls.handled_at` / `handled_by`, clears
    `needs_attention`, and writes `call.handled` to `audit_log` (who, when).
    **Reopen** undoes it (`call.reopened`). The old "Mark as handled" in the
    call sheet records the same fields.
- **Email alerts** (`src/platform/notify.js`)
  - Sent when a call ends flagged (callback or needs attention).
  - Provider: `RESEND_API_KEY`, else `SENDGRID_API_KEY`, else `SMTP_URL`
    (needs `npm i nodemailer`). Read from Key Vault / `.env`.
  - With none set, the alert is saved in `notification_log` as "Logged only"
    and shown in Settings > Notifications, so the preview shows what would
    have been sent.
  - Settings > Notifications: addresses, which kinds, **Send test email**,
    recent alerts. `PLATFORM_ALERT_EMAILS` copies all alerts to Danubenet.
- **Live Now** (`/app/live`)
  - Phone calls in progress (`telephony.live`) and Nicky web chats with a
    platform agent (the server's session set).
  - Columns: school (all-schools view), agent, channel, caller or student,
    running timer, live mood, attention flag.
  - Polls every 3 s. The sheet shows the live transcript (every 2 s).
  - **Take over**: the agent says a colleague is joining, then the call goes
    to the number entered (same path as a human transfer; audited
    `call.takeover`).
  - **Listen**: hook only, returns 501 with an explanation.
  - Live mood is a word check (`src/platform/live-mood.js`). The full AI mood
    comes at call end.
- **Web chats in reports**
  - When a Nicky chat that uses a platform agent ends, it is saved in
    `platform.calls` with `channel = 'web'` and its transcript.
  - So Analytics, Usage and Calls include web chats. Old Nicky history
    (`nicky.*` tables) is unchanged.
- **Analytics** (`/app/analytics`, `src/platform/reports.js`)
  - Filters: 7 days, 30 days or custom; school (platform admins); agent;
    channel.
  - KPIs with change against the previous period of the same length:
    - total calls,
    - minutes,
    - success rate (booked or info given, of answered calls),
    - missed or transferred rate.
  - Calls or minutes by day, week or month; end reasons; mood; agent table.
    Test calls are excluded.
  - Days are counted in each school's time zone.
- **Usage & Cost** (`src/platform/usage.js`)
  - `usage_daily` rolls up calls per school, day, agent, channel, direction
    and provider:
    - AI seconds (Grok / OpenAI),
    - Twilio minutes (each started minute),
    - cents for each.
  - When it is rebuilt: at call end, every hour (catch-up for yesterday and
    today), and after a rate change (everything).
  - `usage_rates`: platform default plus optional per-school rates, in cents
    per minute. Platform admins edit them (audited). Defaults come from
    `CALL_COST_*`.
  - Tab under Analytics, by day, agent, school (platform admins) or
    channel/voice. **Export CSV** gives the same rows plus `TOTAL`.
- **Load test**: `scripts/load-test-calls.js` (see below).
- **Docs**:
  - `docs/SERVER-DEPLOY-AZURE.md`, with `deploy/Caddyfile`,
    `deploy/pg-backup.sh` and `deploy/db-platform.sql`,
  - `docs/ADMIN-GUIDE.md`, `docs/SCHOOL-GUIDE.md`, `docs/API-GUIDE.md`.

## API (admin app)

```
GET  /platform/api/reports/analytics?school=&agent=&channel=&from=&to=&bucket=day|week|month
GET  /platform/api/reports/usage?school=&agent=&channel=&from=&to=&group=day|agent|school|provider[&format=csv]
GET  /platform/api/reports/rates?school=           PUT (platform admins) { scope: platform|school, grok, openai, carrier_in, carrier_out }
POST /platform/api/reports/rates/recalculate
GET  /platform/api/reports/live?school=            GET /reports/live/:key (transcript)
POST /platform/api/reports/live/:key/takeover      { number }      POST /reports/live/:key/listen -> 501
GET  /platform/api/reports/follow-ups?school=&state=open|handled
POST /platform/api/reports/follow-ups/:callId/handled   { handled: true|false }
GET|PUT /platform/api/schools/:sid/notifications   POST /schools/:sid/notifications/test
```

The `school` parameter scopes reports:

- School admins and staff always get their own school, whatever `school`
  says.
- Platform admins pass a school id, or `all`.

Writes (mark handled, takeover, notification settings) need a school admin.
Rates need a platform admin.

## Database

Added to `db/platform.sql` (safe to run again):

- `calls.handled_by`, `calls.handled_at`, and the follow-ups index,
- `schools.notifications`,
- `usage_rates`, `usage_daily`, `notification_log`.

On Azure, apply it with `deploy/db-platform.sql`. On the preview,
`scripts/preview-start.js` applies it at start.

## Tests

`test/platform-reports.test.js` (4 subtests):

- **(a)** Usage cost math to the tenth of a cent, roll-up per agent, web chats
  with no phone cost, exact CSV lines, rates editable by platform admins only
  (audited), recalculation after a rate change, school scope forced.
- **(b)** Follow-ups queue, staff and other school refused, mark handled
  (columns plus `call.handled` audit with the user's email), reopen. Also:
  notification settings, bad address refused, alert logged with no provider,
  sent through Resend when the key is set.
- **(c)** Live Now: phone and web per school only, all schools for platform
  admins, transcript and takeover isolation, number validation, 501 for web
  takeover and Listen, ended web chat saved as a web call.
- **(d)** Analytics: KPIs, previous period, series length, channel and agent
  filters, weekly buckets, school users can't see other schools, platform
  admin sees all or one.

## Load test

```bash
DATABASE_URL=postgres://...test-db... node scripts/load-test-calls.js --calls 90 --schools 3 --turns 6
```

This runs the real service in-process; only Twilio and the voice model are
simulated.

- It creates one school per template (Sales, Customer Service, All in one,
  ...) with a number.
- It connects every call first, then all callers talk at once.
- Checks:
  - every call is in the right school,
  - every line of every transcript is saved, in order,
  - no school's lines are in another school's tables,
  - Live Now per school shows only that school while calls run,
  - Analytics and Usage counts equal the calls placed.
- It deletes its schools at the end (`--keep` to look at them).

Last run here: 90 calls, 1,080 lines, 0 dropped, 0 leaks, 30 calls live in
one school at the peak, 3.5 s.
