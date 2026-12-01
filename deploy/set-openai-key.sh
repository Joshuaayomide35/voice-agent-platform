#!/usr/bin/env bash
# Saves the OpenAI API key on the server (never in chat), tests it, restarts Nicky.
#   bash nicky-service/deploy/set-openai-key.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
APP=/opt/nicky-service
read -rsp "Paste the OpenAI API key (it will not show): " KEY; echo
[[ "$KEY" =~ ^sk-[A-Za-z0-9_-]{20,}$ ]] || { echo "That does not look like an OpenAI key (it starts with sk-)."; exit 1; }
for f in "$APP/.env" "$APP/demos/courier-live/.env"; do
  [ -f "$f" ] || continue
  sed -i '/^OPENAI_API_KEY=/d' "$f"
  echo "OPENAI_API_KEY=${KEY}" >> "$f"
done
echo "==> Testing the key with a short voice answer"
cd "$APP" && sudo -u nicky node scripts/check-openai.js || echo "(The key is saved; fix the problem above, then run: cd $APP && sudo -u nicky node scripts/check-openai.js)"
systemctl restart nicky-agent
systemctl is-enabled nicky-courier >/dev/null 2>&1 && systemctl restart nicky-courier || true
echo "==> Done. Choose Grok / OpenAI / Both in the settings page: Assistant > Voice provider."
