#!/usr/bin/env bash
# Adds the DeliveryDesk demo (sample courier CRM + "Noa" assistant) to the
# Nicky TEST server. Run after test-server-setup.sh. Safe to run again.
#   bash nicky-service/deploy/courier-demo-setup.sh
# It uses the same Grok access and database as Nicky, but its own settings,
# prompt and help guides (in /opt/nicky-service/demos/courier-live).
set -euo pipefail
say() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }
fail() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || fail "Run as root."
APP=/opt/nicky-service
[ -f "$APP/.env" ] || fail "Nicky is not installed yet. Run deploy/test-server-setup.sh first."
SRC="$(cd "$(dirname "$0")/.." && pwd)"

IP="$(curl -fsS --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
DASHED="${IP//./-}"
HELP_DOMAIN="help.courier.${DASHED}.sslip.io"
CRM_DOMAIN="courier.${DASHED}.sslip.io"
LIVE="$APP/demos/courier-live"

say "1/4  Copying the code"
tar -C "$SRC" --exclude=./node_modules --exclude=./.env --exclude=./dev --exclude=./config -cf - . | tar -C "$APP" -xf -
mkdir -p "$LIVE"
# Settings, prompt and guides are copied only the first time, so edits are kept.
[ -f "$LIVE/settings.json" ] || cp -r "$APP/demos/courier/." "$LIVE/"
chown -R nicky:nicky "$APP"
(cd "$APP" && sudo -u nicky -H npm install --omit=dev --no-audit --no-fund --loglevel=error)
sudo -u nicky node -e '
  const fs=require("fs"); const f=process.argv[2]; const s=JSON.parse(fs.readFileSync(f,"utf8"));
  s.allowedOrigins=[process.argv[1]]; fs.writeFileSync(f, JSON.stringify(s,null,2)+"\n");' "https://${CRM_DOMAIN}" "$LIVE/settings.json"

say "2/4  Writing the demo settings"
pick() { grep -E "^$1=" "$APP/.env" | cut -d= -f2- || true; }
umask 077
cat > "$LIVE/.env" <<EOF
HOST=127.0.0.1
PORT=3010
XAI_API_KEY=$(pick XAI_API_KEY)
XAI_TOKEN_URL=$(pick XAI_TOKEN_URL)
XAI_TOKEN_CODE=$(pick XAI_TOKEN_CODE)
XAI_REALTIME_URL=$(pick XAI_REALTIME_URL)
JWT_PUBLIC_KEY_FILE=${APP}/dev/dev-public.pem
JWT_ISSUER=courier-demo
DATABASE_URL=$(pick DATABASE_URL)
SETTINGS_FILE=${LIVE}/settings.json
PROMPT_FILE=${LIVE}/prompt.txt
TOOLS_FILE=${LIVE}/tools.json
KB_DIR=${LIVE}/kb
TRUST_PROXY=1
LOG_LEVEL=info
EOF
umask 022
sed -i '/^[A-Z_]*=$/d' "$LIVE/.env"
chown nicky:nicky "$LIVE/.env"; chmod 600 "$LIVE/.env"
CRM_PASS_FILE=/root/courier-demo-credentials.txt
if [ -f "$CRM_PASS_FILE" ]; then CRM_PASS="$(grep -oP 'password  \K\S+' "$CRM_PASS_FILE" | head -1)"; fi
CRM_PASS="${CRM_PASS:-$(openssl rand -base64 18 | tr -dc 'A-Za-z0-9' | head -c 10)}"

say "3/4  Starting the services"
NODE="$(command -v node)"
cat > /etc/systemd/system/nicky-courier.service <<EOF
[Unit]
Description=Noa assistant for the DeliveryDesk demo
After=network-online.target postgresql.service
[Service]
User=nicky
WorkingDirectory=${APP}
Environment=ENV_FILE=${LIVE}/.env
Environment=NODE_ENV=production
ExecStart=${NODE} src/server.js
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=${APP}
[Install]
WantedBy=multi-user.target
EOF
cat > /etc/systemd/system/courier-demo-crm.service <<EOF
[Unit]
Description=DeliveryDesk sample CRM (demo)
After=network-online.target
[Service]
User=nicky
WorkingDirectory=${APP}
Environment=AGENT_URL=https://${HELP_DOMAIN}
Environment=DEMO_PRIVATE_KEY_FILE=${APP}/dev/dev-private.pem
Environment=JWT_ISSUER=courier-demo
Environment=DEMO_PORT=4110
ExecStart=${NODE} scripts/demo-courier.js
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
[Install]
WantedBy=multi-user.target
EOF
CRM_HASH="$(caddy hash-password --plaintext "$CRM_PASS")"
# Replace our block in the Caddyfile (between the markers), keep everything else.
sed -i '/# BEGIN courier-demo/,/# END courier-demo/d' /etc/caddy/Caddyfile
cat >> /etc/caddy/Caddyfile <<EOF
# BEGIN courier-demo
${HELP_DOMAIN} {
	encode gzip
	reverse_proxy 127.0.0.1:3010
}
${CRM_DOMAIN} {
	basic_auth {
		demo ${CRM_HASH}
	}
	encode gzip
	reverse_proxy 127.0.0.1:4110
}
# END courier-demo
EOF
systemctl daemon-reload
systemctl enable --now nicky-courier courier-demo-crm >/dev/null 2>&1
systemctl restart nicky-courier courier-demo-crm
systemctl reload caddy || systemctl restart caddy

say "4/4  Checking (HTTPS can take up to a minute the first time)"
ok=""
for _ in $(seq 1 30); do
  if curl -fsS --max-time 5 "https://${HELP_DOMAIN}/health" 2>/dev/null | grep -q '"ok":true'; then ok=1; break; fi
  sleep 3
done
[ -n "$ok" ] || echo "HTTPS not ready yet. Check: journalctl -u caddy -n 30"
cat > "$CRM_PASS_FILE" <<EOF
DELIVERYDESK DEMO (Noa assistant)

Demo link:  https://${CRM_DOMAIN}
Browser login:  user  demo   password  ${CRM_PASS}
EOF
chmod 600 "$CRM_PASS_FILE"
cat "$CRM_PASS_FILE"
echo
echo "(Saved in $CRM_PASS_FILE. Logs: journalctl -u nicky-courier -f)"
