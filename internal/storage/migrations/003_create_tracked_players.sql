CREATE TABLE IF NOT EXISTS tracked_players (
    player_id TEXT PRIMARY KEY,
    nickname  TEXT NOT NULL,
    added_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
