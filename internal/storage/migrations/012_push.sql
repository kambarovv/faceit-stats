-- Push-уведомления на телефон и компьютер (Web Push).
-- Одна строка — одно устройство (браузер), куда пользователь разрешил уведомления.
-- endpoint — адрес сервиса уведомлений браузера (Google, Mozilla, Apple), уникален для устройства.
CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint   TEXT PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    p256dh     TEXT NOT NULL,
    auth       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_subscriptions_user ON push_subscriptions (user_id);

-- Что мы уже сообщили пользователю, чтобы не присылать одно и то же дважды.
CREATE TABLE IF NOT EXISTS push_state (
    user_id        INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    friends_above  TEXT[] NOT NULL DEFAULT '{}', -- id друзей, у которых ELO был выше нашего
    goal_notified  INT,                          -- для какой цели уже сообщили «цель достигнута»
    weekly_sent_at TIMESTAMPTZ                   -- когда ушло недельное уведомление
);
