CREATE INDEX IF NOT EXISTS idx_elo_history_player_time
    ON elo_history (player_id, recorded_at DESC);
