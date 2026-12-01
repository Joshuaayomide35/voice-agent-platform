# Nicky help assistant service

> Start with `docs/HOW-IT-WORKS.md` (overview), `docs/DEVELOPER-GUIDE.md`
> (adding Nicky to the CRM) and `docs/DATABASE.md` (tables and data retention).

A small Node.js service that powers the voice and chat help assistant inside the
DrivingSchoolSoftware admin area. The browser widget connects here; this service
checks who the user is, then relays the conversation to xAI's realtime voice API.

**Status: all parts are built: the core service, chat history, the widget with
the knowledge base, and the settings page.** Next: installation on the server and
live testing with the real xAI key.

## How it works

```
Browser widget (iframe)  --wss-->  nginx (HTTPS)  -->  this service (127.0.0.1:3000)  --wss-->  xAI
```

1. The CRM creates a short-lived login token (RS256 JWT, about 5 minutes) for the
   logged-in user and passes it to the widget.
2. The widget's **first message** is `{ "type": "auth", "token": "..." }`. The
   token is never put in the URL.
3. The service checks the token with the CRM's **public key**: signature, `iss`,
   `aud = "chat-agent"`, `exp`. Bad tokens are rejected and no xAI connection is
   opened.
4. The service opens the xAI connection with the xAI key, which stays on the
   server, and applies the voice, prompt and tools from the config files.
5. Before the token expires the service sends `auth.refresh_needed`, and the
   widget sends `auth.refresh` with a new token for the same user.

### Security rules built in

- User ID and school ID are **never sent to the AI model**. Only a first name can
  be included, and only if `addressUserByFirstName` is on.
- The browser can only send a fixed list of events. It cannot change the
  instructions, tools or voice. Anything else is refused.
- Only the tools listed in `config/tools.json` can be called. Others are blocked.
- Page text sent by the widget is labelled as data, not instructions.
- Logs contain no message text, transcripts, tokens or user IDs. They hold only a
  random session id, reason, duration and counts.
- A session ends after `silenceSeconds` of silence (the timer starts after the
  assistant finishes speaking), after `maxMinutes`, or when the token expires
  without a refresh. This keeps xAI minutes under control.
- Limits apply per user (`maxSessionsPerUser`) and in total (`maxSessionsTotal`).
  An optional website allow-list is set with `allowedOrigins`.

## Settings page (`/admin/`)

A page for the DSS team at `https://agent.yourdomain.com/admin/`. **Every change
applies to the next chat, with no restart and no code.**

| Section | What you can do |
|---|---|
| Overview | Status (xAI key, history database, login key, guides) and **usage for the last 30 days**: chats, minutes, estimated cost, per school |
| Assistant | Name, **voice** (dropdown of the voices on the xAI account), language, opening line, silence timer, longest chat, price per minute, first names on or off |
| Memory & privacy | History on or off, days kept, how many messages Nicky remembers |
| Look & feel | Title, colour, theme, welcome text, suggested questions |
| Contacts | Support contact, hours, sales contact, help centre (fills the prompt's placeholders) |
| Prompt | Edit Nicky's prompt, with placeholders one click away |
| Knowledge base | Add, edit and delete help guides, with FAQs, videos, images and links |
| Per-school settings | Different voice, language and so on for chosen schools |
| Security | Allowed websites, chat limits |
| Try Nicky | A real test chat with the saved settings. Not saved to history and not counted in usage |

**Turn it on:** run `npm run admin-password`, put the two printed lines in
`.env`, and restart. Without them, `/admin` does not exist.

**Protection:** the password is stored as a scrypt hash, never in plain text.
Sign-in gives an HttpOnly, Secure, SameSite=Strict cookie for 8 hours, and every
change must come from the page itself. After 8 wrong passwords the IP is blocked
for 15 minutes. The page cannot be shown inside other sites and has a strict
Content-Security-Policy. You can limit it to office IPs with
`ADMIN_ALLOWED_IPS`, or in nginx.

**Backups:** every save of the settings, prompt or a guide keeps the previous
version in `config/backups/` (the last 30 of each). Deleted guides are backed up
too.

**Usage numbers** are counted per school per day in the `usage_daily` table,
with no message content and no user IDs. That table is not part of the 7-day
deletion, so cost history is kept for about a year.

## Adding the widget to the CRM (for the CRM developer)

Two things are needed on the CRM side.

**1. A token endpoint.** For example `GET /api/nicky-token`. It is only
available to logged-in admins and returns the short-lived RS256 token as plain
text (see "Token the CRM must create" below).

**2. The script on the admin pages:**

```html
<script>
  window.NickyConfig = {
    getToken: () => fetch("/api/nicky-token", { credentials: "same-origin" }).then(r => r.text()),
    pages: [
      { id: "dashboard", label: "Dashboard", url: "/admin/dashboard" },
      { id: "students",  label: "Students",  url: "/admin/students" }
      // ...every admin page Nicky may open or has help guides for
    ]
  };
</script>
<script src="https://agent.yourdomain.com/embed.js" async></script>
```

That's it. The script adds the round chat button and opens the chat window in
an iframe from the agent domain. The token travels from the page to the iframe
by `postMessage`, checked by origin on both sides, and goes to the service as the
first WebSocket message. It is never put in a URL.

Optional `NickyConfig` keys:

| Key | Use |
|---|---|
| `currentPageId()` | Return the current page id, if matching `pages[].url` to the address is not enough |
| `navigate(id)` | For single-page apps: open a page without a reload |
| `scanRoot` | CSS selector of the main content area, so menus are skipped |
| `includeFieldValues` | `false` by default: Nicky sees field names, **not** what is typed in them |
| `includeTableRows` | `false` by default: Nicky sees table columns and row counts, **not** student rows |
| `persistent` | `true`: Nicky never reloads when CRM pages change (see "Persistent mode" below) |
| `accent`, `position`, `zIndex` | Look of the button |

What the widget does:

- Voice and typing in one window. Typed answers are also spoken, and a speaker
  button turns the voice off. Typing or talking while Nicky speaks interrupts her.
- Reads the current CRM screen when asked (`scan_page`), with the privacy
  defaults above.
- Shows help guide videos (Vimeo or YouTube, played in the chat), images and
  article links from the knowledge base.
- Opens other CRM pages (`open_page`). After a full page load the chat reopens
  by itself and shows the last few messages.
- **Page changes:** if the admin clicks to another CRM page mid-chat, the chat
  reopens there by itself with the last messages, and the mic comes back on.
  When Nicky opens a page herself, she finishes her sentence first. A full page
  load always stops sound for a moment; browsers may also ask for one click
  ("Turn sound on").

### Persistent mode (`persistent: true`)

With this one setting the CRM pages load inside a full-screen frame and Nicky
sits outside it, so clicking menus (or Nicky opening a page) **never reloads
her**: the voice call, the mic and the chat simply carry on, with no gap and no
"Turn sound on" click. The address bar, tab title and Back/Forward buttons keep
following the CRM page; links to other websites still open in the whole tab.

Needs on the CRM side:

- Pages must be allowed in a frame on the **same** site: send
  `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors 'self'`), not `DENY`.
- No "frame-buster" script (`if (top !== self) top.location = ...`).
- Pressing F5 reloads everything, as in any site; the chat then resumes as above.

If a page can't be shown in a frame, Nicky switches back to normal mode for that
tab by herself (and says why in the browser console), so nothing breaks.
- **Pop-out window:** the arrow button opens Nicky in her own small window.
  It never reloads, so her **voice keeps going without a break while the admin
  moves around the CRM**. She still reads the current page and opens pages.
  The "back into the page" button docks her again.
- Click outside or press Esc to minimise. The chat keeps running and a green dot
  shows on the button.
- "Previous chats" list and "Delete my history" button.
- Works on desktop and mobile (a floating card on phones, not full screen).
  Light theme by default, with `"theme": "dark"` or `"auto"` in settings.
- Keyboard and screen-reader friendly: labels, focus outlines, Esc, and a live
  message log.

**Content-Security-Policy on the CRM:** allow `https://agent.yourdomain.com` in
`script-src` and `frame-src`. The CRM page no longer talks to `api.x.ai`.
**On the agent side**, set `allowedOrigins` in `config/settings.json` to the CRM
address, for example `["https://app.drivingschoolsoftware.com"]`. Then only the
CRM can embed the chat window or connect to it.

**Microphone:** if the CRM sends a `Permissions-Policy` header, it must allow the
microphone for the agent, for example
`Permissions-Policy: microphone=(self "https://agent.yourdomain.com")`.
Otherwise the browser blocks the mic inside the chat window and only typing
works. Without such a header, nothing needs to change.

## Knowledge base

Put the help guides in `config/kb/`. The format is in `config/kb/_README.md`:
JSON or Markdown, tied to page ids, with Vimeo/YouTube videos, images and
article links. `get_page_help` and `search_site` run **on the server**, so the
guides never travel through the browser. Only `https` media is used. Changes are
picked up without a restart. The included `sample-getting-started.json` is a
placeholder and should be deleted once the real guides are in.

## Chat history

- Stored in a **separate database** (`nicky_agent`) on the same server. Nothing
  is written to the main app's database.
- The service logs in as `nicky_app`, which can only read, write and delete rows
  in its own two tables. It cannot create, change or drop tables.
- **Transcripts only**, no audio: what the admin typed or said, and Nicky's
  answers.
- Every query is filtered by **both** school ID and user ID, so an admin only
  ever sees their own chats. Tests check this.
- At the start of a chat, Nicky gets the admin's **last `historyTurns` messages**
  (default 10) and short AI summaries of recent chats (with the admin's mood; see docs/DATABASE.md).
  It goes in as a record, not as instructions, and without any IDs. Returning
  admins are welcomed back instead of being asked if they are new.
- **Auto-delete** after `retentionDays` (default 7), checked hourly. Older data is
  also ignored on read, even before the cleanup runs.
- **Delete my history:** the widget sends `history.delete`, or the CRM calls
  `POST /history/delete` with `Authorization: Bearer <login token>`. It deletes
  that admin's chats only.
- **Previous chats:** the widget sends `history.list` to show the admin's own
  recent chats.
- If the database is down, chats still work, just without memory.
- History can be turned off for everyone, or per school, with `"saveHistory": false`.

## Files you can edit (no code changes, no restart)

| File | What it controls |
|---|---|
| `config/prompt.txt` | Nicky's personality and rules. `{{placeholders}}` are filled in automatically. |
| `config/settings.json` | Agent name, voice, language, greeting, silence timer, max length, limits, contact details, per-school overrides. |
| `config/tools.json` | The actions Nicky can ask the widget to do (read the page, search help, open a page). |

Changes are picked up for the **next** conversation.

### Voice

`"voice": "carina"` is the default, as requested. Run `npm run voices` to list
the voices available on the xAI account. If the configured voice is not in that
list, the service uses `fallbackVoice` (`eve`) instead of failing.

### Per-school settings

Add a block under `"schools"` keyed by the `schoolId` from the token. Only these
keys can be overridden: `agentName, voice, language, greeting, silenceSeconds,
maxMinutes, addressUserByFirstName, placeholders`.

### Seasoned vs new users (optional)

If the CRM adds `"level": "new"` or `"level": "experienced"` to the token, Nicky
uses the matching style straight away. Without it, she asks.

## Token the CRM must create

```json
{
  "iss": "<your issuer, set JWT_ISSUER to the same value>",
  "aud": "chat-agent",
  "sub": "<user id>",
  "username": "<login name>",
  "schoolId": "<school id>",
  "iat": 1730000000,
  "exp": 1730000300,
  "level": "new | experienced   (optional)"
}
```

Signed with RS256. Put the matching **public** key in `config/jwt-public.pem`.

## Widget protocol (browser <-> service, JSON over WebSocket at `/ws`)

Browser sends: `auth`, `auth.refresh`, `audio` (base64 PCM16 mono 24 kHz),
`audio.commit`, `audio.clear`, `user.text`, `user.typing`, `tool.result`,
`page.context`, `response.cancel`, `history.list`, `history.delete`, `end`,
`ping`.

Service sends: `ready`, `tool.call`, `notice` (`ending_soon`),
`auth.refresh_needed`, `auth.refreshed`, `history`, `history.deleted`, `error`,
`session.ended` (with `reason` and `usage`), `pong`, plus xAI's response,
transcript and audio events.

## Installation checklist (in order)

1. **Domain:** point `agent.yourdomain.com` to the server.
2. **Copy the service** to the server, for example `/home/joshua/nicky-service`,
   and run `npm install --omit=dev`.
3. **Database (admin):** `sudo -u postgres psql -v app_password='LONG-RANDOM' -f deploy/db-setup.sql`.
4. **`.env`:** `cp .env.example .env`, then `chmod 600 .env`, and fill in
   `XAI_API_KEY`, `JWT_ISSUER`, `DATABASE_URL`, `ADMIN_USER` and
   `ADMIN_PASSWORD_HASH` (from `npm run admin-password`). Keep `TRUST_PROXY=1`.
5. **Login key:** put the CRM's public key in `config/jwt-public.pem`.
6. **Check:** `npm start`, then `curl http://127.0.0.1:3000/health` should show
   `"history":"on"`. Run `npm run voices` to check that Carina is on the xAI
   account. Stop it with Ctrl+C.
7. **HTTPS (admin):** `deploy/nginx-agent.conf` and certbot. Open ports 80 and 443.
8. **Auto-start (admin):** `deploy/nicky-agent.service` (systemd).
9. **Settings page:** open `https://agent.yourdomain.com/admin/` and sign in.
   Under Security, add the CRM address. Under Contacts, fill in the support
   details. Replace the sample help guide with the real guides.
10. **CRM (developer):** the token endpoint plus the script tag (see "Adding the
    widget to the CRM"). Allow the agent domain in the CRM's CSP.
11. **Live test:** use Try Nicky in the settings page, then test on a real CRM
    page with voice, on desktop and on a phone.

## Run it

Requirements: Node.js 20 or newer (the server has Node 24).

```bash
npm install --omit=dev
cp .env.example .env        # fill in XAI_API_KEY and JWT_ISSUER
# put the CRM public key in config/jwt-public.pem
npm start
curl http://127.0.0.1:3000/health
```

The service refuses to start, with a clear message, if the xAI key or the public
key is missing.

### Admin steps (need sudo)

- Database (once): `sudo -u postgres psql -v app_password='LONG-RANDOM' -f deploy/db-setup.sql`,
  then put the password in `DATABASE_URL` in `.env`.
  Recommended: in `pg_hba.conf`, allow `nicky_app` only on the `nicky_agent`
  database from `127.0.0.1`, for example
  `host nicky_agent nicky_app 127.0.0.1/32 scram-sha-256`, placed before any
  broader `host all all` line. By default Postgres lets every user connect to
  other databases, even when it can't read their tables.
- HTTPS: `deploy/nginx-agent.conf` (nginx with Let's Encrypt). Open ports 80 and 443.
- Auto-start: `deploy/nicky-agent.service` (systemd).
- On the CRM, Content-Security-Policy: allow `https://agent.yourdomain.com` in
  `script-src` and `frame-src`. Video players load inside the agent's iframe,
  under the agent's own policy.

## Test

```bash
npm test                                   # service tests (history tests skip without a DB)
TEST_DATABASE_URL=postgres://nicky_app:PASS@127.0.0.1:5432/nicky_agent npm test
```

62 automated tests, plus browser walkthroughs: `npm run test:ui` for the widget
(18 checks) and `node test/admin.walkthrough.js` for the settings page (12 checks). 27 run against a fake xAI server with test tokens: rejected
tokens (wrong key, audience, issuer, expired, `alg: none`, missing school),
blocked browser events, relay in both directions, tool calls, page data,
first-name rule, user level, silence timeout, token refresh and expiry,
per-user limits, voice fallback, origin allow-list, and a check that logs never
contain tokens, IDs or message text. The other 12 run against a real
PostgreSQL as the restricted `nicky_app` user: saving typed and spoken messages,
scoping between admins and schools, last-N messages, 7-day retention and purge,
memory in the next chat without IDs, `history.list`, delete in the chat and over
HTTP, schools with history off, working on when the DB is down, and no message
text or IDs in the logs. The last 9 cover the knowledge base (formats, safe
media, search, live reload), server-side help tools, and the widget's file
serving and security headers. `admin.test.js` covers the settings page:
password hashing, off by default, login and rate limit, the cookie flags,
refusing cross-site changes, validation messages, saves with backups that apply
to the next chat, guide create, edit and delete, file name safety, and test
tokens that cannot be forged.

For manual testing before the real keys exist, `npm run dev-token` creates a
test key pair in `dev/` and prints a token (development only).

The full widget walkthrough has also been run **behind nginx with HTTPS**, using
`deploy/nginx-agent.conf` with the CRM as the only allowed website, the same as
production. The settings page was checked the same way: Secure cookie, changes
from other sites refused, lockout after 8 wrong passwords (a faked
`X-Forwarded-For` is overwritten by nginx), and nothing sensitive in the logs.

### Try the whole thing locally

```bash
npm run dev                          # fake CRM at http://localhost:4100, scripted fake xAI
XAI_API_KEY=... npm run dev -- --real   # same, with the real xAI voice
npm run test:ui                      # browser walkthrough (18 checks, screenshots in dev/shots)
```

The walkthrough opens the fake CRM in Chromium and checks the following:
launcher, welcome, reading the screen, privacy defaults (no table rows, no typed
values), help guide video and article cards, search, minimise on outside click,
previous chats, the microphone (with a fake mic), page navigation with the chat
coming back, delete history, End, the mobile layout and console errors.

## Voice providers: Grok and OpenAI

Nicky can run on Grok (xAI) and on OpenAI Realtime (`gpt-realtime-mini` by default).
Set `OPENAI_API_KEY` in `.env` (on the test server: `bash deploy/set-openai-key.sh`,
which also tests the key), then choose in the settings page, Assistant > Voice provider:

| Option | What happens |
|---|---|
| Grok first (default) | Chats use Grok. If Grok is full (`grokMaxSessions`) or refuses/does not answer, the chat starts on OpenAI. |
| OpenAI first | The same the other way round. |
| Both | New chats are shared between the two (the one with fewer live chats gets the next one). |

A chat stays on one provider from start to end, so the admin never hears a switch.
The overview shows minutes and estimated cost per provider and the average cost per
minute (`ratePerMin` for Grok, `openaiRatePerMin` for OpenAI). Check a key live with
`node scripts/check-openai.js`.

## Admin profiles (memory across sessions)

Nicky keeps a short profile per admin in `nicky.user_profiles`: comfort with
technology, role, trainings and steps completed, where to start next time, open
follow-ups and short notes. She updates it herself with the built-in
`update_profile` tool (always at the end of a training session), and every chat
starts with it ("WHAT YOU KNOW ABOUT THIS ADMIN"). Settings page → Admin profiles
shows them. Deleting an admin's history deletes the profile too.

## CRM actions (Nicky does tasks)

A CRM page can let Nicky do tasks by listing them in `NickyConfig.actions`:

```js
actions: [{
  name: "create_classroom", label: "Create a classroom class",
  description: "Adds a new class under Classroom > Class List.",
  fields: [{ name: "class_name", required: true }, { name: "seats", required: true }],
  run: (details) => fetch("/api/classrooms", { method: "POST", body: JSON.stringify(details) }).then(r => r.json())
}]
```

`run()` is the CRM's own code and uses the admin's own login, so the CRM's user
rights decide what is allowed. Nicky must collect the required fields, read them
back and get a clear yes before she calls it. The sample CRM includes a working
`create_classroom` demo.

## Training mode

`deploy/training-install.sh` switches Nicky to the onboarding trainer
(Trainings #1–#5 from `kb-import/training`, help mode kept): installs the prompt,
adds the training guides under `config/kb/Training`, and sets 60-minute sessions.
`deploy/training-install.sh undo` restores the previous prompt and settings.
