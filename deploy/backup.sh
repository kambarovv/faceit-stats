#!/usr/bin/env bash
# Ночная копия базы (запускает таймер cs2form-backup.timer). Хранит копии за 14 дней.
# Восстановить: sudo -u postgres pg_restore --clean -d faceit_stats /var/backups/cs2form/<файл>.dump
set -euo pipefail
DIR=/var/backups/cs2form
mkdir -p "$DIR"
chmod 700 "$DIR"
FILE="$DIR/faceit_stats-$(date +%F).dump"
# -Fc — сжатый формат pg_restore. Пишем во временный файл: оборванная копия не заменит хорошую.
sudo -u postgres pg_dump -Fc faceit_stats > "$FILE.tmp"
mv "$FILE.tmp" "$FILE"
find "$DIR" -name 'faceit_stats-*.dump' -mtime +14 -delete
echo "backup ok: $FILE ($(du -h "$FILE" | cut -f1))"
