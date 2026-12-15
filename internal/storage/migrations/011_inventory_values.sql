-- Стоимость инвентаря CS2 по дням: для графика в профиле и рейтинга друзей.
-- Фоновая проверка обновляет только тех, кого открывали на сайте за последние 30 дней (viewed).
-- Одна запись на Steam-аккаунт в день (UTC); повторная проверка в тот же день обновляет запись.
CREATE TABLE IF NOT EXISTS inventory_values (
    steam_id    TEXT    NOT NULL,
    day         DATE    NOT NULL,
    value_cents BIGINT  NOT NULL CHECK (value_cents >= 0),
    items       INTEGER NOT NULL CHECK (items >= 0),
    viewed      BOOLEAN NOT NULL DEFAULT false, -- в этот день инвентарь открывали на сайте (а не только фоновая проверка)
    PRIMARY KEY (steam_id, day)
);
