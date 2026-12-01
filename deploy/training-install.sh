#!/usr/bin/env bash
# Switches Nicky to the onboarding trainer (Trainings #1-#5 + help mode).
#   bash nicky-service/deploy/training-install.sh          install
#   bash nicky-service/deploy/training-install.sh undo     put the previous prompt and settings back
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
SRC="$(cd "$(dirname "$0")/.." && pwd)/kb-import/training"
APP=/opt/nicky-service
CFG="$APP/config"
B="$CFG/backups"
mkdir -p "$B"
if [ "${1:-}" = "undo" ]; then
  [ -f "$B/prompt-before-training.txt" ] || { echo "Nothing to undo."; exit 1; }
  cp "$B/prompt-before-training.txt" "$CFG/prompt.txt"
  [ -f "$B/settings-before-training.json" ] && cp "$B/settings-before-training.json" "$CFG/settings.json"
  chown -R nicky:nicky "$CFG"; systemctl restart nicky-agent
  echo "==> Previous prompt and settings are back."; exit 0
fi
[ -f "$SRC/nicky-training-prompt.txt" ] || { echo "Training files not found in $SRC"; exit 1; }
[ -f "$B/prompt-before-training.txt" ] || cp "$CFG/prompt.txt" "$B/prompt-before-training.txt"
[ -f "$B/settings-before-training.json" ] || cp "$CFG/settings.json" "$B/settings-before-training.json"
echo "==> Adding the 5 training guides to the knowledge base (folder Training)"
mkdir -p "$CFG/kb/Training"
cp "$SRC"/*.md "$CFG/kb/Training/"
echo "==> Installing the training prompt (the current one is backed up first)"
cp "$CFG/prompt.txt" "$B/prompt--$(date +%Y%m%d-%H%M%S)-before-training-update.txt"
cp "$SRC/nicky-training-prompt.txt" "$CFG/prompt.txt"
echo "==> Longer sessions (60 min), chats kept forever, Nicky looks back 30 days"
cd "$APP" && node -e '
  const fs=require("fs"); const f=process.argv[1]; const s=JSON.parse(fs.readFileSync(f,"utf8"));
  s.maxMinutes=60; s.silenceSeconds=60; s.warnBeforeEndSeconds=120;
  if (!s.retentionDays || s.retentionDays === 7) s.retentionDays=0;
  if (!s.memoryDays) s.memoryDays=30;
  s.greeting="Say your opening line now, warmly, in two short sentences, then wait. Introduce yourself as Nicky, their assistant for Driving School Software. Do not say onboarding agent or trainer. If their profile or earlier chats show training in progress, welcome them back and offer to continue where they left off. If they are returning without training in progress, welcome them back and ask what they need help with today. If you know nothing about them yet, ask whether they are new to Driving School Software or already using it.";
  fs.writeFileSync(f, JSON.stringify(s,null,2)+"\n");' "$CFG/settings.json"
chown -R nicky:nicky "$CFG"
systemctl restart nicky-agent
sleep 2
curl -fsS http://127.0.0.1:3000/health >/dev/null && echo "==> Done. Nicky is now the onboarding trainer. To go back: bash nicky-service/deploy/training-install.sh undo"
