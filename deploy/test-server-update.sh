#!/usr/bin/env bash
# Updates the Nicky TEST server with a new version of the code.
# Keeps the settings, prompt, help guides, .env, passwords, test keys and chat history.
#   unzip -o nicky-service.zip && bash nicky-service/deploy/test-server-update.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
SRC="$(cd "$(dirname "$0")/.." && pwd)"
APP=/opt/nicky-service
[ -f "$APP/.env" ] || { echo "Nicky is not installed yet. Run deploy/test-server-setup.sh first."; exit 1; }

echo "==> Copying the new code (settings, prompt, guides and passwords are kept)"
tar -C "$SRC" --exclude=./node_modules --exclude=./.env --exclude=./dev --exclude=./config -cf - . | tar -C "$APP" -xf -
chown -R nicky:nicky "$APP"

echo "==> Updating the database tables (new tables only, nothing is deleted)"
if sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='nicky_agent'" 2>/dev/null | grep -q 1; then
  (cd "$APP" && sudo -u postgres psql -q -d nicky_agent -c "SET ROLE nicky_owner" -f db/schema.sql -f db/platform.sql -c "RESET ROLE" \
     -c "GRANT USAGE ON SCHEMA platform TO nicky_app" -c "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA nicky, platform TO nicky_app" \
     -c "GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA nicky, platform TO nicky_app" >/dev/null) || echo "   (could not update the tables: check that PostgreSQL is running)"
fi

echo "==> Sorting loose help guides into menu folders (Account Management, Configuration ...)"
sudo -u nicky node "$APP/scripts/kb-organize.js" "$APP/config/kb" | tail -1 || true

echo "==> Installing packages"
cd "$APP" && sudo -u nicky -H npm install --omit=dev --no-audit --no-fund --loglevel=error

echo "==> Restarting"
systemctl restart nicky-agent nicky-demo-crm
if systemctl list-unit-files nicky-courier.service >/dev/null 2>&1 && [ -f "$APP/demos/courier-live/.env" ]; then systemctl restart nicky-courier courier-demo-crm; fi
sleep 2
curl -fsS http://127.0.0.1:3000/health && echo && echo "==> Updated. Same links and passwords as before."
