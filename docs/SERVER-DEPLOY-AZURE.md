# Production deploy: Azure VM

This is the runbook for the client's server (Danubenet). It covers a new
Azure VM, or moving the existing Nicky server to the full platform. The
Render/Vercel/Supabase preview (`docs/PREVIEW-DEPLOY.md`) is separate and is
not touched by anything here.

Do each step in order. Every command is safe to run again.

## 1. What runs where

| Piece | Where | Notes |
| --- | --- | --- |
| Node service (`src/server.js`) | systemd unit `nicky-agent`, port 3000 on 127.0.0.1 | HTTP API, `/app/` admin, WebSocket relay, Twilio webhooks, background workers |
| Caddy | ports 80 and 443 | HTTPS (Let's Encrypt), proxies everything to port 3000 |
| PostgreSQL 16 | same VM, or Azure Database for PostgreSQL | schemas `nicky` and `platform` |
| Secrets | Azure Key Vault | read at start through the VM's managed identity |
| Backups | cron, `pg_dump` | to a local folder, then copied to Azure Blob Storage |

One VM is enough for 300+ schools at normal call volume. Run one server
process. If you ever run two behind a load balancer, set the same
`TELEPHONY_SECRET` and `PLATFORM_ENCRYPTION_KEY` on both.

## 2. The VM

- Ubuntu 24.04 LTS, Standard_B2ms (2 vCPU, 8 GB) or larger.
- Turn on **System assigned managed identity** (VM > Identity).
- Network security group, inbound:
  - 22 (SSH) from the office IP only,
  - 80 and 443 from anywhere (Twilio and browsers need them).
  - Nothing else. Port 3000 and 5432 stay closed.
- DNS: an `A` record, for example `agents.danubenet.com`, pointing to the VM's
  public IP.

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install curl git ufw postgresql-16 debian-keyring debian-archive-keyring apt-transport-https
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt -y install nodejs
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
```

## 3. The code

```bash
sudo useradd --system --create-home --home-dir /opt/nicky-service --shell /usr/sbin/nologin nicky || true
sudo git clone https://github.com/<org>/voice-agent-platform.git /opt/nicky-service   # or copy the release zip
cd /opt/nicky-service
sudo npm ci --omit=dev
cd admin-app && sudo npm ci && sudo npm run build && cd ..      # writes public/app/
sudo chown -R nicky:nicky /opt/nicky-service
```

Updates later: `git pull`, the same `npm ci` lines, then
`sudo systemctl restart nicky-agent`.

## 4. PostgreSQL

```bash
cd /opt/nicky-service
sudo -u postgres psql -v app_password='<long random password>' -f deploy/db-setup.sql   # once: database, roles, Nicky tables
sudo -u postgres psql -d nicky_agent -f deploy/db-platform.sql                          # platform tables + grants
```

`deploy/db-platform.sql` only adds what is missing, so run it again after
every update that changes `db/platform.sql` (the release notes say when).
Then move the existing Nicky knowledge base into the platform once:

```bash
cd /opt/nicky-service && sudo -u nicky node scripts/platform-migrate.js
```

The database password goes in Key Vault as part of `DATABASE-URL` (step 6),
not in `.env`.

## 5. systemd

`deploy/nicky-agent.service` is the unit. Set `User=nicky`,
`WorkingDirectory=/opt/nicky-service`, `ReadWritePaths=/opt/nicky-service`,
then:

```bash
sudo cp deploy/nicky-agent.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now nicky-agent
journalctl -u nicky-agent -f        # live log
```

`Restart=on-failure` brings it back after a crash. The unit already has the
hardening options (`ProtectSystem=strict` and so on).

## 6. Azure Key Vault checklist

Create the vault once and give the VM read access:

```bash
az keyvault create -n danubenet-agents -g <resource-group> -l westeurope --enable-rbac-authorization true
az role assignment create --assignee <VM principal id> --role "Key Vault Secrets User" \
  --scope $(az keyvault show -n danubenet-agents --query id -o tsv)
```

Secrets (Key Vault names use dashes; the service maps `XAI_API_KEY` to
`XAI-API-KEY` and so on). Tick each one off:

| Secret | Needed for | Notes |
| --- | --- | --- |
| `DATABASE-URL` | always | `postgres://nicky_app:<password>@127.0.0.1:5432/nicky_agent` |
| `XAI-API-KEY` | Grok voice | |
| `OPENAI-API-KEY` | OpenAI voice, summaries | |
| `ADMIN-PASSWORD-HASH` | old `/admin/` page | `node scripts/admin-password.js` |
| `XAI-TOKEN-CODE` | CRM token check | from the CRM team |
| `TWILIO-ACCOUNT-SID`, `TWILIO-AUTH-TOKEN` | phone calls | the platform Twilio account |
| `TELEPHONY-SECRET` | phone calls | `openssl rand -hex 32` |
| `OPENAI-WEBHOOK-SECRET` | SIP direct to OpenAI (optional) | from the OpenAI dashboard |
| `PLATFORM-ENCRYPTION-KEY` | CRM tokens, webhook secrets, school Twilio | `openssl rand -hex 32`. Never change it after schools have saved secrets |
| `RESEND-API-KEY` or `SENDGRID-API-KEY` or `SMTP-URL` | alert emails | one of them. Without any, alerts are only logged |

Then turn it on (the script checks it works and falls back to `.env` if not):

```bash
sudo bash deploy/key-vault.sh https://danubenet-agents.vault.azure.net
sudo bash deploy/key-vault.sh https://danubenet-agents.vault.azure.net --clean   # remove keys from .env once they load
```

What stays in `/opt/nicky-service/.env` (not secret):

```ini
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
TRUST_PROXY=1
AZURE_KEY_VAULT_URL=https://danubenet-agents.vault.azure.net
PLATFORM_PUBLIC_URL=https://agents.danubenet.com
TELEPHONY_PUBLIC_URL=https://agents.danubenet.com
ALERT_FROM_EMAIL=Voice Agents <alerts@danubenet.com>
PLATFORM_ALERT_EMAILS=ops@danubenet.com
LOG_LEVEL=info
```

Optional cost rates (cents per minute) used until a platform admin sets them
in Analytics > Usage & Cost: `CALL_COST_GROK`, `CALL_COST_OPENAI`,
`CALL_COST_CARRIER_IN`, `CALL_COST_CARRIER_OUT`.

Rotating a key: add a new version in Key Vault, then
`sudo systemctl restart nicky-agent`.

## 7. Caddy (HTTPS)

```bash
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt -y install caddy
sudo cp /opt/nicky-service/deploy/Caddyfile /etc/caddy/Caddyfile   # edit the host name first
sudo systemctl reload caddy
```

`deploy/Caddyfile` proxies everything (pages, API, WebSockets for web chat and
`/twilio/stream`) to `127.0.0.1:3000`, gets the certificate automatically, and
sets security headers. WebSockets need nothing extra in Caddy.

If the server still runs nginx (`deploy/nginx-agent.conf`), stop it before
starting Caddy: `sudo systemctl disable --now nginx`.

## 8. Twilio

In the Twilio console, for each platform number (or let the admin app's
**Phone Numbers > Buy / Assign** do it):

- A call comes in: Webhook, `https://agents.danubenet.com/twilio/voice`, HTTP POST.
- Call status changes: `https://agents.danubenet.com/twilio/status`.

Calls only work over HTTPS with a valid certificate. Twilio signs every
webhook; the service rejects unsigned ones.

## 9. Health check

`GET /health` returns `{"ok":true,...}` with the number of live sessions and
the voice providers' state. Use it for:

- Azure Monitor / an uptime checker: `https://agents.danubenet.com/health`
  every minute, alert after 3 failures.
- After every deploy: `curl -fsS https://agents.danubenet.com/health`.

The load test (`node scripts/load-test-calls.js`) is for a **test database
only**: it creates and deletes schools.

## 10. PostgreSQL backups

`deploy/pg-backup.sh` writes a compressed `pg_dump` every night, keeps 14
days locally and, when `AZ_BACKUP_CONTAINER` is set, copies each file to Azure
Blob Storage (the VM's managed identity needs "Storage Blob Data
Contributor" on that container).

```bash
sudo install -m 750 -o postgres /opt/nicky-service/deploy/pg-backup.sh /usr/local/bin/pg-backup
sudo mkdir -p /var/backups/nicky && sudo chown postgres /var/backups/nicky
echo '17 2 * * * postgres AZ_BACKUP_CONTAINER=https://<account>.blob.core.windows.net/nicky-backups /usr/local/bin/pg-backup >> /var/log/pg-backup.log 2>&1' | sudo tee /etc/cron.d/nicky-backup
```

Restore test (do it once a month into a scratch database):

```bash
createdb -U postgres restore_test && gunzip -c /var/backups/nicky/nicky_agent-<date>.sql.gz | psql -U postgres restore_test
```

## 11. Log retention

- The service logs one JSON line per event to stdout; systemd keeps it in the
  journal. Cap the journal at 2 GB and 30 days in
  `/etc/systemd/journald.conf`:

  ```ini
  SystemMaxUse=2G
  MaxRetentionSec=30day
  ```

  then `sudo systemctl restart systemd-journald`.
- Logs never contain API keys, tokens or call audio. Phone numbers appear in
  call events only.
- Caddy's access log: `/var/log/caddy/access.log`, rolled at 50 MB, 10 files
  kept (set in the Caddyfile).
- Data kept in the database:
  - Nicky chat history: `retentionDays` in `config/settings.json`, purged hourly.
  - Calls, transcripts, audit log, alert log: kept until a school is
    deleted. Ask before adding automatic deletion; schools may need them.

## 12. Go-live checklist

- [ ] `curl https://agents.danubenet.com/health` is OK.
- [ ] Platform admin signs in at `/app/` (create with
      `node scripts/platform-admin.js <email>`).
- [ ] Key Vault: `journalctl -u nicky-agent | grep key_vault_loaded` lists all secrets.
- [ ] A test call to a platform number reaches the agent and shows in Calls
      and Live Now.
- [ ] School Settings > Notifications > Send test email arrives.
- [ ] Backup ran once: `ls -lh /var/backups/nicky`.
- [ ] Old Nicky in the CRM still works (`/widget/` chat).
