#!/usr/bin/env bash
# Nightly PostgreSQL backup for the Voice Agent Platform (see docs/SERVER-DEPLOY-AZURE.md).
# Runs as the postgres user from cron. Keeps KEEP_DAYS days locally; with
# AZ_BACKUP_CONTAINER set (https://<account>.blob.core.windows.net/<container>)
# each file is also copied to Azure Blob Storage using the VM's managed identity.
set -euo pipefail
DB="${DB:-nicky_agent}"
DIR="${BACKUP_DIR:-/var/backups/nicky}"
KEEP_DAYS="${KEEP_DAYS:-14}"
mkdir -p "$DIR"
FILE="$DIR/$DB-$(date -u +%Y%m%d-%H%M).sql.gz"
pg_dump --no-owner --no-privileges "$DB" | gzip -9 > "$FILE.part"
mv "$FILE.part" "$FILE"
echo "$(date -u +%FT%TZ) backup ok $FILE $(du -h "$FILE" | cut -f1)"
find "$DIR" -name "$DB-*.sql.gz" -mtime +"$KEEP_DAYS" -delete
if [ -n "${AZ_BACKUP_CONTAINER:-}" ]; then
  # Token for Azure Storage from the VM's managed identity (no keys on disk).
  TOKEN=$(curl -fsS -H Metadata:true "http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https://storage.azure.com/" | sed -E 's/.*"access_token":"([^"]+)".*/\1/')
  curl -fsS -X PUT -T "$FILE" -H "Authorization: Bearer $TOKEN" -H "x-ms-version: 2021-08-06" -H "x-ms-blob-type: BlockBlob" \
    "$AZ_BACKUP_CONTAINER/$(basename "$FILE")" && echo "$(date -u +%FT%TZ) uploaded to $AZ_BACKUP_CONTAINER"
fi
