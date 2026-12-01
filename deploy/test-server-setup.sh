#!/usr/bin/env bash
# =====================================================================
#  Nicky TEST LINK setup (for a small Ubuntu 24.04 server, run as root)
#
#  Gives you, with free HTTPS:
#    https://crm.<ip>.sslip.io     sample CRM page with the Nicky button
#                                  (password protected, so strangers
#                                   cannot use your xAI minutes)
#    https://<ip>.sslip.io/admin/  Nicky settings page (own password)
#
#  Usage (on the server):  bash nicky-service/deploy/test-server-setup.sh
#  Safe to run again (keeps the database, makes new passwords).
#  This is for TESTING. The real install goes on the client's server
#  with the README checklist.
# =====================================================================
set -euo pipefail

say()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
fail() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*"; exit 1; }

[ "$(id -u)" = 0 ] || fail "Run this as root (you are logged in as root on the DigitalOcean server)."
grep -q "24.04" /etc/os-release || echo "Note: tested on Ubuntu 24.04; continuing anyway."

SRC="$(cd "$(dirname "$0")/.." && pwd)"
APP=/opt/nicky-service
IP="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
[[ "$IP" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "Could not find the server's public IP."
DASHED="${IP//./-}"
AGENT_DOMAIN="${DASHED}.sslip.io"
CRM_DOMAIN="crm.${DASHED}.sslip.io"

# ---------- xAI key ----------
# Either a real xAI key, or (press Enter) borrow short-lived passes from the
# old demo, which keeps its key locked in Vercel. Same Grok, same billing.
DEMO_TOKEN_URL="https://crm-agent-test.vercel.app/api/token"
DEMO_TOKEN_CODE="grok-8f06f6"
XAI_KEY="${XAI_API_KEY:-}"
if [ -z "$XAI_KEY" ] && [ -f "$APP/.env" ]; then XAI_KEY="$(grep -E '^XAI_API_KEY=' "$APP/.env" | cut -d= -f2- || true)"; fi
if [ -z "$XAI_KEY" ]; then
  read -rsp "Paste an xAI API key, or just press Enter to use the demo's key: " XAI_KEY; echo
fi
if [ -z "$XAI_KEY" ]; then
  curl -fsS --max-time 10 -X POST -H "x-access-code: ${DEMO_TOKEN_CODE}" "$DEMO_TOKEN_URL" | grep -q '"value"' \
    || fail "Could not get a pass from the demo. Paste a real xAI key instead."
  echo "Using the demo's key (short-lived passes from the demo)."
fi

say "1/9  Adding 1 GB of swap memory (small servers need it)"
if ! swapon --show | grep -q .; then
  fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "2/9  Installing system packages (a few minutes)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg unzip postgresql debian-keyring debian-archive-keyring apt-transport-https >/dev/null

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  say "     Installing Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
if ! command -v caddy >/dev/null; then
  say "     Installing Caddy (automatic HTTPS)"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy >/dev/null
fi
echo "Node $(node -v), $(caddy version | cut -d' ' -f1), PostgreSQL $(psql --version | awk '{print $3}')"

say "3/9  Copying Nicky to $APP"
id nicky >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin nicky
mkdir -p "$APP"
# keep settings/prompt/guides edited on the settings page, if this is a re-run
KEEP=""; [ -f "$APP/config/settings.json" ] && KEEP=1
EXCL=(--exclude=./node_modules --exclude=./.env --exclude=./dev)
[ -n "$KEEP" ] && EXCL+=(--exclude=./config)
tar -C "$SRC" "${EXCL[@]}" -cf - . | tar -C "$APP" -xf -
chown -R nicky:nicky "$APP"
chmod 755 "$APP"

say "4/9  Installing Nicky's packages"
cd "$APP"
sudo -u nicky -H npm install --omit=dev --no-audit --no-fund --loglevel=error

say "5/9  Creating the test login keys"
sudo -u nicky node scripts/dev-keys.js >/dev/null 2>&1 || true
[ -f "$APP/dev/dev-public.pem" ] || fail "Could not create the test login keys."
chmod 700 "$APP/dev"

say "6/9  Setting up the chat history database"
DB_PASS="$(openssl rand -hex 18)"
systemctl enable --now postgresql >/dev/null 2>&1 || true
if sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='nicky_agent'" | grep -q 1; then
  sudo -u postgres psql -q -c "ALTER ROLE nicky_app PASSWORD '${DB_PASS}'"
  (cd "$APP" && sudo -u postgres psql -q -d nicky_agent -c "SET ROLE nicky_owner" -f db/schema.sql -f db/platform.sql -c "RESET ROLE" \
     -c "GRANT USAGE ON SCHEMA platform TO nicky_app" -c "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA nicky, platform TO nicky_app" \
     -c "GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA nicky, platform TO nicky_app" >/dev/null 2>&1)
else
  (cd "$APP" && sudo -u postgres psql -q -v app_password="$DB_PASS" -f deploy/db-setup.sql)
fi

say "7/9  Writing settings and passwords"
ADMIN_PASS="$(openssl rand -base64 18 | tr -dc 'A-Za-z0-9' | head -c 16)"
CRM_PASS="$(openssl rand -base64 18 | tr -dc 'A-Za-z0-9' | head -c 12)"
ADMIN_HASH="$(cd "$APP" && node -e "console.log(require('./src/admin').hashPassword(process.argv[1]))" "$ADMIN_PASS")"
umask 077
cat > "$APP/.env" <<EOF
HOST=127.0.0.1
PORT=3000
XAI_API_KEY=${XAI_KEY}
$( [ -z "$XAI_KEY" ] && printf 'XAI_TOKEN_URL=%s\nXAI_TOKEN_CODE=%s\nXAI_REALTIME_URL=wss://api.x.ai/v1/realtime' "$DEMO_TOKEN_URL" "$DEMO_TOKEN_CODE" )
JWT_PUBLIC_KEY_FILE=dev/dev-public.pem
JWT_ISSUER=dss-test
DATABASE_URL=postgres://nicky_app:${DB_PASS}@127.0.0.1:5432/nicky_agent
ADMIN_USER=anatolij
ADMIN_PASSWORD_HASH=${ADMIN_HASH}
TRUST_PROXY=1
LOG_LEVEL=info
EOF
umask 022
chown nicky:nicky "$APP/.env"; chmod 600 "$APP/.env"
# Only the sample CRM may show the chat window.
sudo -u nicky node -e '
  const fs=require("fs"); const f="config/settings.json"; const s=JSON.parse(fs.readFileSync(f,"utf8"));
  s.allowedOrigins=[process.argv[1]]; fs.writeFileSync(f, JSON.stringify(s,null,2)+"\n");' "https://${CRM_DOMAIN}"

say "8/9  Starting the services"
cat > /etc/systemd/system/nicky-agent.service <<EOF
[Unit]
Description=Nicky help assistant (test)
After=network-online.target postgresql.service
Wants=network-online.target
[Service]
User=nicky
WorkingDirectory=${APP}
ExecStart=$(command -v node) src/server.js
Restart=on-failure
RestartSec=3
Environment=NODE_ENV=production
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=${APP}
[Install]
WantedBy=multi-user.target
EOF
cat > /etc/systemd/system/nicky-demo-crm.service <<EOF
[Unit]
Description=Sample CRM page for testing Nicky
After=network-online.target
[Service]
User=nicky
WorkingDirectory=${APP}
Environment=AGENT_URL=https://${AGENT_DOMAIN}
Environment=DEMO_PRIVATE_KEY_FILE=${APP}/dev/dev-private.pem
Environment=JWT_ISSUER=dss-test
Environment=DEMO_PORT=4100
ExecStart=$(command -v node) scripts/demo-crm.js
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
[Install]
WantedBy=multi-user.target
EOF
CRM_HASH="$(caddy hash-password --plaintext "$CRM_PASS")"
cat > /etc/caddy/Caddyfile <<EOF
# Nicky test link (HTTPS certificates are automatic)
${AGENT_DOMAIN} {
	encode gzip
	reverse_proxy 127.0.0.1:3000
}
${CRM_DOMAIN} {
	basic_auth {
		dss ${CRM_HASH}
	}
	encode gzip
	reverse_proxy 127.0.0.1:4100
}
EOF
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi
systemctl daemon-reload
systemctl enable --now nicky-agent nicky-demo-crm >/dev/null 2>&1
systemctl restart nicky-agent nicky-demo-crm
systemctl enable caddy >/dev/null 2>&1; systemctl restart caddy

say "9/9  Checking everything (HTTPS certificates can take up to a minute)"
ok=""
for _ in $(seq 1 30); do
  if curl -fsS --max-time 5 "https://${AGENT_DOMAIN}/health" 2>/dev/null | grep -q '"ok":true'; then ok=1; break; fi
  sleep 3
done
HEALTH="$(curl -fsS --max-time 5 http://127.0.0.1:3000/health || echo 'not answering')"
[ -n "$ok" ] || echo "HTTPS is not ready yet. If it stays like this, check: journalctl -u caddy -n 30"
VOICES="$(cd "$APP" && sudo -u nicky node scripts/voices.js 2>&1 | tail -2 || true)"

CRED=/root/nicky-test-credentials.txt
cat > "$CRED" <<EOF
NICKY TEST LINK  ($(date -u '+%Y-%m-%d %H:%M UTC'))

1) Sample CRM page with Nicky:  https://${CRM_DOMAIN}
   Browser login:  user  dss   password  ${CRM_PASS}

2) Settings page:  https://${AGENT_DOMAIN}/admin/
   User  anatolij   password  ${ADMIN_PASS}

Service health: ${HEALTH}
${VOICES}
EOF
chmod 600 "$CRED"
say "DONE"
cat "$CRED"
echo
echo "(Saved in $CRED. Logs: journalctl -u nicky-agent -f)"
