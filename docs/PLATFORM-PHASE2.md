# Platform – Phase 2 (agent builder and knowledge base)

## New tables (schema `platform`, `db/platform.sql`)

| Table | Scope |
| --- | --- |
| `agents` | `school_id` required. One `in_app_assistant` (Nicky) per school. |
| `agent_versions` | Every save is a new version (snapshot). Roll back saves an old snapshot as a NEW version. |
| `kb_documents` | `school_id` NULL = platform library (global); `agent_id` NULL = shared with the school's agents. |
| `kb_media` | Same scoping. Files on disk in `config/platform-media/`, served at `/kb-files/<id>/<name>`. |

## How an agent sees knowledge

Its own guides + its school's shared guides + the platform library. Never another
agent's private guides, never another school's. Enforced in one query
(`kb.forAgent` in `src/platform/agents.js`) and proven by `test/platform-agents.test.js`.

## Test agent

The editor's Test agent panel loads Nicky's chat window (`/widget/`) and gets a
5-minute test token that names the agent. The chat runs through Nicky's normal
relay with that agent's saved settings, instructions, voice and knowledge. Test
chats are not saved.

## Nicky as an agent

Every school gets one `In-app assistant` agent (created from today's Nicky prompt
and settings). When a CRM chat starts, the school is found by its CRM school ID and
its in-app assistant's settings and knowledge are used. Schools not on the platform,
or without an agent, keep the old Nicky behaviour. Until the knowledge is migrated,
an agent with no guides in the database uses Nicky's file guides.

## Migration (run once on the server, safe to repeat)

    cd /opt/nicky-service && sudo -u nicky node scripts/platform-migrate.js

1. Copies `config/kb` guides and pictures/videos/PDFs into the platform library,
   rewriting `/kb-media/...` links to `/kb-files/...`.
2. Creates the in-app assistant (Nicky) for every school that doesn't have one.

## Not in Phase 2

- Phone calls, transfers, campaigns (Phase 3). The tool permissions for transfer
  and take message are stored now and used from Phase 3.
- CRM look up / book via the CRM's API (Phase 4). Today "book/update" switch Nicky's
  existing CRM page actions (fill forms, click, run actions) on or off.
- Speed applies to OpenAI voices only (Grok has no speed setting).
