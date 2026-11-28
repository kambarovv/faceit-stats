CREATE TABLE IF NOT EXISTS friends (
    user_id   INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    player_id TEXT NOT NULL,
    nickname  TEXT NOT NULL,
    added_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, player_id)
);
