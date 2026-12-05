#!/usr/bin/env bash
# Выкладка новой версии: ./deploy/deploy.sh (запускать на своём Mac, из любой папки).
# Собирает сайт и Go-программу, отправляет на сервер и перезапускает сервис.
set -euo pipefail

SERVER="${SERVER:-root@5.222.26.121}"
KEY="${KEY:-$HOME/.ssh/cs2form}"
SSH=(ssh -i "$KEY" -o IdentitiesOnly=yes)

cd "$(dirname "$0")/.."

echo "== Проверки"
go vet ./...
go test ./...

echo "== Сборка сайта"
(cd web && npm run build)

echo "== Сборка программы под сервер"
case "$("${SSH[@]}" "$SERVER" uname -m)" in
  x86_64) ARCH=amd64 ;;
  aarch64) ARCH=arm64 ;;
  *) echo "неизвестная архитектура сервера"; exit 1 ;;
esac
mkdir -p build
CGO_ENABLED=0 GOOS=linux GOARCH="$ARCH" go build -trimpath -ldflags="-s -w" -o build/server ./cmd/server

echo "== Отправка на сервер"
rsync -az --delete -e "${SSH[*]}" web/dist/ "$SERVER:/var/www/cs2form/"
rsync -az -e "${SSH[*]}" build/server "$SERVER:/opt/cs2form/server.new"
rsync -az -e "${SSH[*]}" deploy/Caddyfile deploy/cs2form.service "$SERVER:/tmp/"
"${SSH[@]}" "$SERVER" '
  set -e
  # Сначала новая программа и сервис, потом Caddy: иначе пару секунд Caddy слал бы
  # новые адреса (/player/...) в старую программу, которая их ещё не знает.
  install -m 644 /tmp/cs2form.service /etc/systemd/system/cs2form.service && systemctl daemon-reload
  install -m 755 /opt/cs2form/server.new /opt/cs2form/server && rm /opt/cs2form/server.new
  systemctl restart cs2form
  sleep 2
  systemctl is-active cs2form
  # Caddyfile сначала проверяем: с ошибкой в нём Caddy не трогаем, сайт работает на старых настройках.
  if caddy validate --config /tmp/Caddyfile --adapter caddyfile >/dev/null 2>&1; then
    install -m 644 /tmp/Caddyfile /etc/caddy/Caddyfile && systemctl reload caddy
  else
    echo "Caddyfile с ошибкой — Caddy не перезагружен"
  fi
  rm -f /tmp/Caddyfile /tmp/cs2form.service
  journalctl -u cs2form -n 5 --no-pager
'
echo "Готово: https://cs2form.com"
