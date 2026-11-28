CREATE TABLE IF NOT EXISTS elo_history (
    id          SERIAL PRIMARY KEY,
    player_id   TEXT NOT NULL,
    nickname    TEXT NOT NULL,
    elo         INT NOT NULL,
    level       INT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
