#!/usr/bin/env bash
# Первая настройка нового сервера (Ubuntu). Запускать от root, один раз.
# Повторный запуск безопасен: пароли и база не пересоздаются.
set -euo pipefail

echo "== 1. Обновления и программы"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get upgrade -yq
apt-get install -yq postgresql caddy ufw fail2ban unattended-upgrades rsync openssl

echo "== 2. Firewall: открыты только SSH, HTTP и HTTPS"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "== 3. SSH: вход только по ключу"
cat > /etc/ssh/sshd_config.d/99-cs2form.conf <<'CONF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
CONF
systemctl reload ssh

echo "== 4. Файл подкачки, если памяти мало"
if [ ! -f /swapfile ] && [ "$(awk '/MemTotal/ {print $2}' /proc/meminfo)" -lt 3000000 ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 5. Пользователь и папки"
id cs2form >/dev/null 2>&1 || useradd --system --home /opt/cs2form --shell /usr/sbin/nologin cs2form
mkdir -p /opt/cs2form /var/www/cs2form /etc/cs2form
chmod 700 /etc/cs2form

echo "== 6. База и секреты (только при первом запуске)"
if [ ! -f /etc/cs2form/env ]; then
  DB_PASS=$(openssl rand -hex 24)
  JWT=$(openssl rand -hex 32)
  sudo -u postgres psql -q -v ON_ERROR_STOP=1 \
    -c "CREATE ROLE faceit_app LOGIN PASSWORD '${DB_PASS}'" \
    -c "CREATE DATABASE faceit_stats OWNER faceit_app"
  umask 077
  cat > /etc/cs2form/env <<ENV
ADDR=127.0.0.1:8080
APP_URL=https://cs2form.com
DATABASE_URL=postgres://faceit_app:${DB_PASS}@localhost:5432/faceit_stats?sslmode=disable
JWT_SECRET=${JWT}
TRACK_INTERVAL=1h

# Заполни сам (sudo nano /etc/cs2form/env), никому не пересылай:
FACEIT_API_KEY=
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=no-reply@cs2form.com
ENV
  chmod 600 /etc/cs2form/env
  echo "   создан /etc/cs2form/env — впиши FACEIT_API_KEY, SMTP_USER и SMTP_PASS"
fi

echo "== 7. Сервис и Caddy"
install -m 644 /tmp/cs2form-deploy/cs2form.service /etc/systemd/system/cs2form.service
install -m 644 /tmp/cs2form-deploy/Caddyfile /etc/caddy/Caddyfile
install -m 755 /tmp/cs2form-deploy/backup.sh /usr/local/bin/cs2form-backup
install -m 644 /tmp/cs2form-deploy/cs2form-backup.service /etc/systemd/system/cs2form-backup.service
install -m 644 /tmp/cs2form-deploy/cs2form-backup.timer /etc/systemd/system/cs2form-backup.timer
systemctl daemon-reload
systemctl enable cs2form
systemctl enable --now cs2form-backup.timer
systemctl reload caddy || systemctl restart caddy

echo "Готово."
