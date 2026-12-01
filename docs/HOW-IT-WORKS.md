# Nicky: how it works

Nicky is a voice and chat assistant that lives inside the Driving School Software
Admin Portal. She trains new schools step by step (Trainings #1 to #5), answers
"how do I…" questions from the help guides, reads the page the admin is on,
remembers each admin between sessions, and can do tasks in the CRM when allowed.

This document explains the whole system. The other documents go deeper:

- `docs/DEVELOPER-GUIDE.md`: adding Nicky to the CRM (for DSS developers)
- `docs/DATABASE.md`: database tables and how long data is kept
- `README.md`: full technical reference (install, settings, protocol, tests)

---

## 1. The big picture

```
 Admin's browser (DSS Admin Portal)
 ┌───────────────────────────────────────────────┐
 │ CRM page            │  Nicky window            │
 │ (your app)          │  (from Nicky's server)   │
 │  - gives Nicky a    │  - voice + chat          │
 │    signed login     │  - reads the page        │
 │    token            │  - shows pictures/videos │
 └─────────┬───────────┴──────────┬───────────────┘
           │ token                │ secure WebSocket (voice + text)
           ▼                      ▼
     DSS server            Nicky server (Node.js)  ──►  Grok voice (xAI)  or  OpenAI Realtime
     (unchanged)           - checks the token            (only Nicky's server holds the keys)
                           - help guides (KB)
                           - prompt + settings
                           - PostgreSQL: chats, summaries, profiles
                           - admin page /admin/
```

- **API keys** never leave Nicky's server. The browser never talks to xAI or
  OpenAI directly.
- **Who is talking** comes only from the token the CRM signs, never from the
  browser. Each admin has their own memory, and admins can't see each other's
  chats.
- **No audio is stored.** Only the text of what was said is saved.

## 2. A session, step by step

1. The admin clicks the Nicky button. The CRM page fetches a 5-minute token
   from the DSS server and passes it to Nicky.
2. Nicky's server checks the token's signature, issuer, audience and expiry.
3. The server loads:
   - the prompt
   - the admin's **profile** (tech level, trainings done, where to start next)
   - the **summaries** of their last chats and their last few messages
   - the page they are on and the list of pages
4. It opens a voice session with Grok. If Grok is full or down, it uses OpenAI.
5. Nicky greets the admin:
   - new admin: asks if this is their first training
   - returning admin: "Last time we finished Staff. Shall we continue with
     Vehicles?"
6. While talking, Nicky can use these tools:
   - `search_site` / `get_page_help`: search the help guides. The matching
     screenshot appears in the chat.
   - `scan_page`: read the fields and buttons on the admin's screen. She sees
     labels only, not what's typed in them.
   - `open_page`: take the admin to another page.
   - `update_profile`: save progress (steps done, next start, follow-ups).
   - `run_crm_action`: do a task the CRM allows, only after the admin says yes.
7. When the chat ends, an AI writes a short **summary**, rates the **mood**
   (happy, neutral or frustrated) and flags chats that need a person.

## 3. Training mode

- The prompt (admin page → Prompt) is the onboarding script, adapted from the
  DSS training documents. The five training documents are in the knowledge base
  folder `Training`.
- **"Start from the beginning"** makes Nicky start Training #1 from step one,
  as if the admin knows nothing.
- Nicky **looks at the real page**. On a setup page she reads the fields that
  are actually on the admin's screen and explains each one: what it's for, an
  example, and whether it's required. Every school's build is different, so she
  only talks about fields that exist on their screen.
- Nicky **doesn't ask "are you logged in?"**. She already knows which page the
  admin is on.
- **Flexible:** if the admin wants another topic, Nicky helps with it, remembers
  where the training stopped, and offers to go back.
- **Memory:** she knows what was covered before. "We went over that last time.
  Happy to go over it again."
- Admins can talk to Nicky any time, day or night. No appointment is needed.

## 3b. Spreadsheets and tasks in the CRM

- In the chat, the **📎 button** takes an Excel (.xlsx) or CSV file. It is read
  **in the browser**, and only the table text (up to 300 rows) goes to Nicky,
  never the file itself.
- Nicky says what's in the file and asks what to do. If it matches a CRM action
  (for example a list of classes or staff), she matches the columns to the
  fields, lists what she will create, and asks for **one clear yes**. Then she
  creates them one by one and reports what worked and what failed.
- The test CRM has these actions:
  - create a classroom class
  - add a staff member
  - add a location
  - add a vehicle

  The real CRM can offer any action its own API supports. See the Developer
  Guide.

## 4. The admin page (`/admin/`)

| Page | What it does |
|---|---|
| Overview | Live status, chats and minutes, cost per provider, health checks |
| Assistant | Name, **voice (drop-down with a ▶ Listen button)**, opening line, chat length, Grok/OpenAI choice |
| Memory & privacy | Keep chats forever or for N days, how far back Nicky looks, summaries, **alert webhook** (Slack/Teams/Zapier/Make/n8n) for admins who need help |
| Look & feel | Window title, colours, light/dark theme |
| Contacts | Support contacts Nicky may give out |
| Prompt | Nicky's instructions (the onboarding script). A backup is kept on every save. |
| Knowledge base | Folders of help guides with their pictures, videos and PDFs. Upload, add, edit or delete. |
| Per-school settings | Another voice or language for one school |
| Security | Allowed CRM addresses, chat limits |
| **Conversations** | Every chat with its summary, mood and topics. Frustrated admins are flagged, and the team clicks "Mark as handled". |
| Admin profiles | What Nicky has learned about each admin |
| Try Nicky | Talk to Nicky with the saved settings |

Changes apply from the next chat. No restart is needed.

## 5. Knowledge base

- Help guides are Markdown or JSON files in `config/kb/`, in folders that match
  the CRM menu: `Training/`, `Account Management/`, `Configuration/`,
  `Students/` and so on.
- On the admin page, **Knowledge base** shows the folders. Open a folder to see
  its guides and its **pictures, videos (MP4) and PDFs**. Use **Upload** to add
  files (up to 50 MB each) and **Copy link** to paste one into a guide. Or, in a
  guide, use **📎 Add picture, video or PDF** or **🔗 Add video link**.
- Files are stored in `config/kb/img/<Folder>/` and shown in the chat when Nicky
  uses that guide. Pictures open in the viewer, videos play in the chat, and PDFs
  open in a new tab. Deleted files are kept in `config/kb/img/_deleted/`.
- Nicky searches by section, so only the relevant part of a guide is sent to the
  AI. That keeps answers accurate and costs low.
- Accuracy test: `node scripts/accuracy-test.js` asks 30 real questions. Last
  result: 30/30.

## 6. Costs

- Grok voice is the main provider, around $0.05 per minute. OpenAI
  `gpt-realtime-mini` is the backup, around $0.03 per minute. The target is under
  $0.10 per minute.
- A summary after each chat costs a fraction of a cent (`gpt-4o-mini`).
- The Overview page shows minutes and estimated cost per day and per school.

## 7. Security and privacy

- The CRM signs the login token with RS256. Nicky only holds the public key.
- Only the allowed CRM addresses can embed Nicky or connect to her.
- Nicky never asks for passwords. The profile and summaries are told not to keep
  personal data.
- Page reading leaves out field values and table rows by default, so no student
  data reaches the AI.
- The admin page has its own password, rate-limited logins, strict security
  headers and backups of every change.
- Admins can delete their own history from the chat window.

## 8. Running the server

| Task | Command (on the server, as root) |
|---|---|
| Update to a new version | `unzip -o nicky-service.zip && bash nicky-service/deploy/test-server-update.sh` |
| Install / refresh training mode | `bash nicky-service/deploy/training-install.sh` (undo: `... undo`) |
| Connect a real CRM | `bash nicky-service/deploy/connect-crm.sh <issuer> <crm address> <public key file>` |
| Set the OpenAI key | `bash nicky-service/deploy/set-openai-key.sh` |
| Status / logs | `systemctl status nicky-agent` · `journalctl -u nicky-agent -f` |
| Health | `curl http://127.0.0.1:3000/health` |

Updates keep the settings, prompt, guides, keys, passwords and all chat history.

## 9. Code map

| File | Purpose |
|---|---|
| `src/server.js` | Starts everything: web server, WebSocket, admin, cleanup |
| `src/session.js` | One chat: token check, voice session, tools, memory, ending |
| `src/instructions.js` | Builds Nicky's instructions (prompt + profile + page + history) |
| `src/kb.js` | Knowledge base loading and search, picture cards |
| `src/history.js` | All database reads and writes |
| `src/summarize.js` | Summary and mood after each chat |
| `src/providers.js` | Grok/OpenAI choice and limits |
| `src/voice-preview.js` | "Listen" voice samples in the admin page |
| `src/kb-media.js` | Pictures, videos and PDFs of the guides (upload, list, serve) |
| `src/jwt.js` | Login token check |
| `src/admin.js` | Admin page API |
| `public/embed.js` | Script the CRM loads (button, frame, persistent mode) |
| `public/widget/` | The chat window |
| `public/admin/` | The admin page |
| `db/schema.sql` | Database tables |
| `deploy/` | Server install and update scripts |
| `test/` | Automatic tests (`npm test`) and browser walkthroughs |

## 10. Changelog

- **Nov 9 2026:**
  - Knowledge base folders in the admin page, with uploads of pictures, videos
    and PDFs per folder and per guide. Uploaded videos play in the chat.
  - Excel/CSV upload in the chat, so Nicky can fill the CRM from a list.
  - Team alert webhook for frustrated admins.
  - Test CRM: add staff, location and vehicle actions.
- **Nov 8 2026:**
  - Conversations page with AI summaries, mood and a "needs attention" flag.
  - Chats are kept forever by default.
  - Voice drop-down with Listen.
  - Training prompt: start-from-the-beginning, reads the real page fields, no
    "are you logged in", flexible order.
  - Token can carry first name, school name and onboarding status.
  - Support for a second CRM (staging) next to the test CRM.
  - "Continue" instead of "Start again".
  - Developer guide and database documents.
- **Nov 5 2026:** Training mode (Trainings #1 to #5), admin profiles, CRM actions
  demo (create a classroom), higher contrast, End button.
- **Nov 2026:** OpenAI as a second provider, KB of 138 guides with screenshots,
  persistent mode, accuracy test 30/30.
