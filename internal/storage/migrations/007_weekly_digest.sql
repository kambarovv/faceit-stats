-- Еженедельное письмо «твоя неделя в CS2». По умолчанию выключено: человек включает сам в настройках.
ALTER TABLE users ADD COLUMN IF NOT EXISTS weekly_digest BOOLEAN NOT NULL DEFAULT false;
-- Когда письмо ушло в последний раз: так после перезапуска сервера письмо не уйдёт второй раз.
ALTER TABLE users ADD COLUMN IF NOT EXISTS digest_sent_at TIMESTAMPTZ;
