# Platform – Phase 1 (school accounts, roles, admin shell)

New, next to Nicky (nothing of Nicky was changed or removed):

- **Admin app:** `https://<domain>/app/` (React, built into `public/app/`).
- **API:** `https://<domain>/platform/api/...` (cookie session, writes need header `X-Platform: 1`).
- **Tables:** schema `platform` in the same database (`db/platform.sql`):
  `schools`, `users`, `sessions`, `password_tokens`, `audit_log`.
  Nicky's tables already carry the CRM school id; it maps to `schools.crm_school_id`.

## First super admin

    node scripts/platform-admin.js you@example.com "Your Name"

It prints a one-time link to set the password. Set `PLATFORM_PUBLIC_URL=https://<domain>`
in `.env` so links use the right address.

## CRM single sign-on (for the CRM developers)

Open the console from the CRM with the same RS256 login token Nicky already uses:

    https://<domain>/app/sso#token=<JWT>

The token goes after `#`, so it never appears in server logs. Required claims are the
same as Nicky (`iss`, `aud=chat-agent`, `sub`, `schoolId`, `exp`). Optional:
`email`, `firstName`, `lastName`, and `platformRole` (`admin` → school admin,
anything else → staff, view only). The school must exist on the platform with a
matching **CRM school ID**. First visit creates the person's account automatically.

## Roles

| Role | Can do |
| --- | --- |
| Platform admin (`super_admin`) | All schools: create, edit, pause, switch features, view as school, audit log, platform team |
| School admin (`school_admin`) | Own school only: settings, working hours, invite / change / remove people |
| Staff (`school_staff`) | Own school only, view only |

Isolation is enforced in one place (`src/platform/tenancy.js`) and every school query
in `src/platform/store.js` takes the school id first. `test/platform.test.js` proves
school A can't read or change school B.

## Not in Phase 1

- Email sending: invite and reset links are shown to the admin to pass on (copy button).
  Plug in a mailer later (`createPlatform({ mailer })`).
- Agents, knowledge, phone, calls, CRM actions, API keys: Phases 2–5. Their menu items
  show a "coming in a later phase" page.

## Build the app

    cd admin-app && npm install && npm run build
