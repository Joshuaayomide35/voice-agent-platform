# Handoff: Voice Agent Platform and Student Nicky

Last updated 2026-12-02. This file is the "where things stand" note, so nothing lives only in a chat.
No passwords or keys are stored here. They are in the host's environment settings and with Joshua.

## What this is
A multi-school, Retell-style voice agent platform for Anatolij (Danubenet / Driving School Software).
Built by Joshua (BotSphere AI). Service name in the code: Nicky.

- Preview (Render): https://nicky-platform-preview.onrender.com
- Admin app: /app/login
- Sample student portal: /student-portal (only when PREVIEW_MODE=1 or STUDENT_PORTAL_DEMO=1)
- Repo: github.com/Joshuaayomide35/voice-agent-platform

## What is built
- Admin console: schools, team, agents (table with type, voice, phone numbers), agent editor with the Details strip (cost, latency, tokens per minute), calls, audit log, settings, Twilio number search/buy/attach.
- Phone calls through Twilio media relay to OpenAI Realtime. Exact OpenAI credit per call from `response.done` usage (fallback to a duration estimate). Stored on the call row.
- Web test calls saved to Calls (channel web, Test badge) on end, disconnect, unmount, page hide and timeout.
- In-app assistant (admin side) and Student assistant (chat only, one per school, cannot be deleted).
- Student portal sample: Ava and Liam, Mon to Sat lessons at 09:00, 11:00, 14:00, 16:00. Nicky can book, move and cancel lessons, and answer account questions from what the student's pages show.

## Student Nicky: what the student can ask (checked on the preview)
- Next lesson, booking a lesson, cancellation policy (from the Student FAQ guide)
- Balance due, driving hours left, payments made, instructor, road test status
- Nicky refuses another student's data (checked: "Can I see Liam's lessons?")
- Nicky can't take payments or change account details.

## Known gaps
- In a real CRM, the same account data must be on the portal pages or exposed through the API.
- A combined question ("who is my instructor and when is my road test") once produced a wrong instructor name. Single questions were correct. Worth a prompt tweak if it shows up again.
- The chat pauses after a quiet period; the student presses Continue.

## Run and test
- Demo server: `node scratchpad/run-platform.js` style launcher (port 3100), or `npm start` with the env file.
- Tests: `TEST_DATABASE_URL=postgres://nicky_app:<password>@127.0.0.1:5432/nicky_agent npm test`.
  Without TEST_DATABASE_URL, the database tests are skipped (78 pass instead of the full set).
- Local Postgres in the sandbox: `pg_ctlcluster 16 main start`.
- Apply the platform schema: `psql -d nicky_agent -f deploy/db-platform.sql`.

## Pending
- Joshua's real call test of the Twilio number +14706603882 (Customer Service). If it fails: check Render logs, then the number's voice webhook `https://nicky-platform-preview.onrender.com/twilio/voice`.
- Short phone-format demo video of the student portal for Anatolij.
- Rotate the Twilio Auth Token and the OpenAI keys that appeared in chat.
- Do not touch the client's Azure server until Joshua says.
