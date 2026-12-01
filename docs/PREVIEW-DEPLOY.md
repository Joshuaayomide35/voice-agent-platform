# Preview deploy: Supabase + Render + Vercel

A test link for Phase 1 and Phase 2. Production stays on the client's Azure
server. Nothing here changes Caddy, systemd or the Azure `.env`: every new
setting is off unless you set it.

```
Browser ──> Vercel (admin app, /app/*)
              │  /platform/api/*, /kb-files/*  (forwarded by vercel.json)
              ▼
            Render (nicky-service: API + chat window /widget/ + WebSocket /ws)
              │  SSL
              ▼
            Supabase (PostgreSQL: schemas nicky + platform)
```

The Test agent panel loads the chat window straight from Render, because
Vercel cannot forward WebSockets.

## 0. Put the code on GitHub

Render and Vercel deploy from a Git repository. Push this folder to a
**private** GitHub repo. `.env`, `node_modules` and `dev/` are already in
`.gitignore`.

## 1. Supabase: get DATABASE_URL

1. Create a project and save the database password.
2. Click **Connect** at the top. Copy the **Session pooler** string (port 5432).
   - Don't use "Direct connection": it is IPv6 only, and Render can't reach it.
   - Don't use the "Transaction pooler" (port 6543).
3. Put your password in place of `[YOUR-PASSWORD]`.

```
postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
```

The tables are created by Render on first start, so there is nothing to run
here. To run it yourself from any computer with Node:

```
DATABASE_URL='<url>' node scripts/db-setup.js && DATABASE_URL='<url>' node scripts/platform-migrate.js
```

## 2. Render: backend

1. Go to **New > Blueprint**, pick the repo, and Render reads `render.yaml`.
   Service name: `nicky-platform-preview`.
2. Fill in the empty variables:

| Key | Value |
|---|---|
| `DATABASE_URL` | Supabase session pooler string (step 1) |
| `CORS_ORIGIN` | `https://<your-vercel-project>.vercel.app` (fill in after step 3; can be a placeholder first) |
| `PLATFORM_PUBLIC_URL` | the same Vercel address |
| `PLATFORM_ADMIN_EMAIL` | your login email |
| `PLATFORM_ADMIN_PASSWORD` | at least 10 characters |
| `XAI_API_KEY` | optional: Test agent talks with Grok |
| `OPENAI_API_KEY` | optional: OpenAI voices and Listen |

These are already set by `render.yaml`: `PREVIEW_MODE=1`, `HOST=0.0.0.0`,
`TRUST_PROXY=1`, `DATABASE_SSL=require`, `DB_CONNECT_TIMEOUT_MS=10000`,
`DB_POOL_MAX=5`, `NODE_VERSION=20`. Render sets `PORT` itself.

3. Deploy. Every start runs `scripts/preview-start.js`, which:
   - creates the tables;
   - runs the Phase 2 migration;
   - creates the Platform Admin if that email has no account yet;
   - starts the server.

   All of these are safe to repeat.
4. Check that `https://nicky-platform-preview.onrender.com/health` returns `200`.

One-line admin command, from any computer with Node and the repo:

```
DATABASE_URL='<url>' node scripts/platform-admin.js you@example.com "Your Name" --password 'your-password-here'
```

## 3. Vercel: admin app

1. Go to **Add New > Project**, pick the repo, and set **Root Directory** to
   `admin-app`. Framework, build command and output come from
   `admin-app/vercel.json`.
2. Add the environment variables:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://nicky-platform-preview.onrender.com` |
| `VITE_API_PROXY` | `1` |

3. Deploy, then open `https://<project>.vercel.app/app/login`.
4. If Render gave the service a different address than
   `nicky-platform-preview.onrender.com`, change the two `destination` lines in
   `admin-app/vercel.json` and `VITE_API_URL`, then redeploy.
5. Put the final Vercel address in Render's `CORS_ORIGIN` and
   `PLATFORM_PUBLIC_URL`. Render restarts by itself.

## Notes

- **Why the proxy mode:** login cookies stay on the Vercel address, so they
  work in every browser, including iPhone Safari, which blocks cross-site
  cookies.
- **Direct mode (optional):** remove `VITE_API_PROXY` and set
  `COOKIE_SAMESITE=none` on Render. The browser then calls Render directly using
  `CORS_ORIGIN`.
- **Render free plan:** it sleeps after 15 minutes without visits, and the
  first visit after that takes about a minute. Choose **Starter** for a link
  that is awake 24/7.
- **Uploads:** pictures, videos and PDFs are stored on Render's disk, which is
  wiped on every deploy. Guides (text) live in Supabase and stay.
- **CRM sign-in (SSO):** off in the preview unless you set `JWT_PUBLIC_KEY`
  (the CRM's public key PEM, `\n` allowed) on Render.
- **Supabase API:** our tables are in the `nicky` and `platform` schemas.
  Supabase's public API only exposes `public`, so they are not reachable through it.
- **Azure is unchanged:** without these variables the server behaves exactly
  as before (127.0.0.1, `.env`, Key Vault when `AZURE_KEY_VAULT_URL` is set,
  same-origin `/app/`).
