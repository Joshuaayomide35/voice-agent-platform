# Platform admin guide

For Danubenet staff who run the platform for all driving schools. Sign in at
`https://<your-server>/app/`. Platform admins see the **Monitor** group
(across all schools) and the **Platform** group.

## Schools

**Platform > Schools** lists every school with its status, time zone and team size.

- **Create school**: name, time zone, and the CRM school id (the id the
  Driving School Software CRM uses). Nicky inside the CRM finds the school by
  that id.
- **Features** (in the school's sheet): phone calls, outbound campaigns, CRM
  actions. A feature that is off is hidden for that school.
- **Pause school**: everyone at the school is signed out, their numbers stop
  answering with an agent, and their campaigns stop calling.
- **View as school**: opens the school's own screens with an amber "Viewing
  as" bar. Everything you change is in the audit log under your name. Use
  **Exit view** to come back.

## People

- **Platform > Platform Team**: other platform admins. Invite by email; they
  set their own password from the link.
- School admins and staff are managed by each school (Settings > Team
  members), or by you while viewing as the school.
- Roles: platform admin (everything), school admin (their school), school
  staff (view only).

## Monitor: Live Now, Analytics, Follow-ups

These pages cover all schools when you are not viewing as a school. Pick one
school in the filter to narrow them down.

- **Live Now**: every phone call and Nicky web chat in progress, with the
  school, agent, caller, a running timer, the caller's mood so far and an
  attention flag (upset caller, or asked for a person). Click a row for the
  live transcript (updates every 2 seconds).
  - **Take over** (phone calls): enter a phone number; the agent tells the
    caller a colleague is joining and the call rings that number.
  - **Listen** is a placeholder for live audio. It says so when clicked.
- **Analytics > Overview**: total calls, minutes, success rate (booked or
  answered) and missed or transferred rate, each compared with the previous
  period of the same length. Charts by day, week or month, end reasons,
  caller mood, and a table per agent. Test calls are left out.
- **Analytics > Usage & Cost**: AI minutes (Grok and OpenAI), Twilio minutes
  and the cost of each, per day, agent, school or channel. **Export CSV**
  downloads exactly the rows on screen plus a total line.
- **Follow-ups**: callbacks and calls the agent flagged, across schools.
  Schools normally handle their own; use this to spot queues nobody is
  working on.

## Rates

**Analytics > Usage & Cost > Edit rates** sets the cents per minute used for
cost:

- Grok voice and OpenAI voice: per second of AI time.
- Twilio inbound and outbound: per started minute of a phone call.

Set the **platform default**, or pick a school in the filter first to give
that school its own rates. Saving recalculates the usage already recorded.
The change is in the audit log. Web chats have no Twilio part.

## Alert emails

Schools choose who gets an email for callbacks and flagged calls (Settings >
Notifications). For emails to actually go out, the server needs one of
`RESEND_API_KEY`, `SENDGRID_API_KEY` or `SMTP_URL` in Key Vault (see
`docs/SERVER-DEPLOY-AZURE.md`) and `ALERT_FROM_EMAIL`. Until then every alert
is written to the school's alert log ("Logged only"), so nothing is lost.
`PLATFORM_ALERT_EMAILS` copies every alert from every school to your team.

## Audit log

**Platform > Audit Log** shows every change: who, when, which school, and the
before and after values. It includes sign-ins, school and agent changes,
phone numbers, API keys, rate changes, follow-ups marked as handled and call
takeovers.

## Platform Library

Knowledge every school's agents can use (the Driving School Software guides).
Schools add their own on top; they cannot change these.

## When something goes wrong

| What you see | Check |
| --- | --- |
| Calls don't reach agents | Phone Numbers: number active and has an agent. Twilio console: webhook is `https://<server>/twilio/voice` |
| Agent is silent | `/health` shows the voice providers. Key Vault has `XAI-API-KEY` / `OPENAI-API-KEY` |
| No alert emails | School Settings > Notifications shows "Email service: not set up" or failed rows with the reason |
| Usage looks stale | Totals rebuild when a call ends and every hour. Saving rates rebuilds everything |
| A school sees nothing | Is it paused? Are its features on? |
