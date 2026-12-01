#!/usr/bin/env bash
# Lets a real CRM (for example the DSS staging app) log admins in to Nicky,
# next to the test CRM. Nothing else changes.
#   bash nicky-service/deploy/connect-crm.sh <issuer> <crm address> <public key file>
#   e.g. bash nicky-service/deploy/connect-crm.sh dss-staging https://staging.drivingschoolsoftware.com /root/dss-staging-public.pem
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
ISS="${1:-}"; ORIGIN="${2:-}"; KEY="${3:-}"
[[ "$ISS" =~ ^[A-Za-z0-9._-]{1,120}$ ]] || { echo "Issuer: letters, numbers, . _ - only (the same value the CRM puts in iss)."; exit 1; }
[[ "$ORIGIN" =~ ^https?://[^/]+$ ]] || { echo "CRM address like https://staging.example.com (no path, no slash at the end)."; exit 1; }
[ -f "$KEY" ] || { echo "Public key file not found: $KEY"; exit 1; }
openssl pkey -pubin -in "$KEY" -noout 2>/dev/null || { echo "That file is not a public key (it should start with -----BEGIN PUBLIC KEY-----)."; exit 1; }
grep -q "PRIVATE KEY" "$KEY" && { echo "That is a PRIVATE key. Only the public key goes on this server."; exit 1; }
APP=/opt/nicky-service; CFG="$APP/config"
mkdir -p "$CFG/jwt-keys"
cp "$KEY" "$CFG/jwt-keys/$ISS.pem"
cp "$CFG/settings.json" "$CFG/backups/settings--$(date +%Y%m%d-%H%M%S)-before-connect-crm.json" 2>/dev/null || true
cd "$APP" && node -e '
  const fs=require("fs"); const f=process.argv[1], o=process.argv[2];
  const s=JSON.parse(fs.readFileSync(f,"utf8")); s.allowedOrigins=[...new Set([...(s.allowedOrigins||[]), o])];
  fs.writeFileSync(f, JSON.stringify(s,null,2)+"\n"); console.log("   allowed CRM addresses:", s.allowedOrigins.join(", "));' "$CFG/settings.json" "$ORIGIN"
chown -R nicky:nicky "$CFG"
systemctl restart nicky-agent
sleep 2
curl -fsS http://127.0.0.1:3000/health >/dev/null && journalctl -u nicky-agent -n 30 --no-pager | grep -o '"issuers":\[[^]]*\]' | tail -1
echo "==> Done. $ORIGIN can now show Nicky (tokens with iss \"$ISS\")."
