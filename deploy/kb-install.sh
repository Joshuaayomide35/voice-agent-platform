#!/usr/bin/env bash
# Installs a help-guide set into Nicky (keeps a backup of the old guides).
#   bash nicky-service/deploy/kb-install.sh            (installs nicky-service/kb-import/tds)
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
SRC="${1:-$(cd "$(dirname "$0")/.." && pwd)/kb-import/tds}"
APP=/opt/nicky-service
KB="$APP/config/kb"
[ -d "$SRC" ] || { echo "No guides found in $SRC"; exit 1; }
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$APP/config/backups"
if [ -d "$KB" ]; then tar -C "$APP/config" -czf "$APP/config/backups/kb-before-$STAMP.tar.gz" kb; fi
mkdir -p "$KB/img"
rm -f "$KB"/sample-*.json                     # the test samples are replaced by the real guides
# Guides sit in folders that match the CRM menu (Account Management/, Configuration/ ...).
node "$APP/scripts/kb-organize.js" "$KB" >/dev/null       # sort any old loose guides first, so nothing is doubled
(cd "$SRC" && find . -type f \( -name '*.md' -o -name '*.json' \) ! -path './img/*' -print0 | while IFS= read -r -d '' f; do mkdir -p "$KB/$(dirname "$f")"; cp "$f" "$KB/$f"; done)
[ -d "$SRC/img" ] && cp "$SRC"/img/* "$KB/img/" 2>/dev/null || true
chown -R nicky:nicky "$KB" "$APP/config/backups"
echo "==> Installed $(find "$SRC" -name '*.md' ! -path '*/img/*' | wc -l) guides and $(ls "$SRC/img" 2>/dev/null | wc -l) screenshots. Old guides saved in config/backups/kb-before-$STAMP.tar.gz"
systemctl restart nicky-agent
sleep 2
curl -fsS http://127.0.0.1:3000/health >/dev/null && echo "==> Nicky restarted. The Knowledge base page in settings now lists the new guides."
