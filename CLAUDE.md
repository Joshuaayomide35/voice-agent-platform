# CLAUDE.md — project rules

This repo is the Nicky voice assistant service, growing into the
multi-school Voice Agent Platform for Danubenet / Driving School Software.
The build plan is the doc "Voice Agent Platform – Build Plan".

## Permanent rules

- Follow `@DESIGN.md` and the reference screenshots in `docs/design-refs/`
  for every UI screen and component, like a skill, whatever the feature or
  edit: light-mode zinc console, 1px borders, crisp spacing, no heavy drop
  shadows, no gradients, no emojis. Never ship unstyled or inconsistent UI.
- The product name is DSS Voice. The brand mark is the client's own
  DrivingSchoolSoftware.com logo file beside "Voice"; never redraw it.
- Keep every existing test passing, keep knowledge bases isolated per
  school on the server, and keep live OpenAI web calls working.
- Never break or overwrite the existing Nicky service routes, WebSocket
  relay, or admin until the new React admin is ready to replace it.
- Every database table (except `users` for super admins) carries
  `school_id`, and every query must strictly filter by `school_id`.
- Secrets (provider keys, CRM tokens, Twilio) live in Azure Key Vault;
  PostgreSQL only stores the Key Vault reference name.

## Layout

- `src/` — Nicky service (Node.js HTTP + WebSocket relay). Entry `src/server.js`.
- `src/platform/` — new platform API (`/platform/api/*`), auth, tenancy.
- `db/schema.sql` — Nicky tables (schema `nicky`). `db/platform.sql` —
  platform tables (schema `platform`). Both are safe to run again.
- `admin-app/` — React + Vite admin. `npm run build` there writes to
  `public/app/`, served at `/app/`.
- `public/admin/` — old Nicky admin at `/admin/` (keep until replaced).

## Tenancy model

- `platform.schools.id` (uuid) is the school id for all new tables.
- Nicky tables use the CRM's school id (text); it maps to
  `platform.schools.crm_school_id`.
- Roles: `super_admin` (no school), `school_admin`, `school_staff` (view only).
- All school data goes through `src/platform/tenancy.js`: never query a
  school's data without the school id from the request context.

## Commands

- Tests: `TEST_DATABASE_URL=postgres://... npm test`
- Admin app: `cd admin-app && npm install && npm run dev` / `npm run build`
