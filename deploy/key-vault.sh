#!/usr/bin/env bash
# Switch Nicky to Azure Key Vault.
#   sudo bash deploy/key-vault.sh https://<vault-name>.vault.azure.net        turn on + restart + check
#   sudo bash deploy/key-vault.sh https://<vault-name>.vault.azure.net --clean  also remove the keys from .env once they load from the vault
#   sudo bash deploy/key-vault.sh off                                          back to .env only
set -euo pipefail
APP=/opt/nicky-service
ENVF=$APP/.env
URL="${1:-}"
[ -n "$URL" ] || { echo "Usage: sudo bash $0 https://<vault-name>.vault.azure.net [--clean] | off"; exit 1; }
cp -a "$ENVF" "$ENVF.bak-$(date +%Y%m%d-%H%M%S)"
sed -i '/^AZURE_KEY_VAULT_URL=/d' "$ENVF"
if [ "$URL" = "off" ]; then
  systemctl restart nicky-agent; echo "Key Vault OFF. Nicky uses .env again."; exit 0
fi
echo "AZURE_KEY_VAULT_URL=$URL" >> "$ENVF"
systemctl restart nicky-agent
sleep 4
LINE=$(journalctl -u nicky-agent --since "-20s" --no-pager | grep -E 'key_vault_(loaded|failed)' | tail -1 || true)
echo "$LINE"
if ! echo "$LINE" | grep -q key_vault_loaded; then
  echo "Vault NOT working. Going back to .env so Nicky stays up."
  sed -i '/^AZURE_KEY_VAULT_URL=/d' "$ENVF"; systemctl restart nicky-agent; exit 1
fi
curl -fsS http://127.0.0.1:3000/health >/dev/null && echo "Nicky is up and using Key Vault."
if [ "${2:-}" = "--clean" ]; then
  LOADED=$(echo "$LINE" | grep -o '"loaded":\[[^]]*\]' | grep -o '"[A-Z_]*"' | tr -d '"' | grep -v '^loaded$' || true)
  for k in $LOADED; do sed -i "s/^$k=.*/# $k is in Azure Key Vault/" "$ENVF"; echo "removed $k from .env"; done
  systemctl restart nicky-agent; sleep 3; curl -fsS http://127.0.0.1:3000/health >/dev/null && echo "Still up after cleaning .env."
fi
