package storage

import "context"

type TrackedPlayer struct {
	PlayerID string
	Nickname string
}

func (s *Storage) AddTracked(ctx context.Context, playerID, nickname string) error {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO tracked_players (player_id, nickname) VALUES ($1, $2)
		 ON CONFLICT (player_id) DO UPDATE SET nickname = EXCLUDED.nickname`,
		playerID, nickname,
	)
	return err
}

func (s *Storage) ListTracked(ctx context.Context) ([]TrackedPlayer, error) {
	rows, err := s.pool.Query(ctx, `SELECT player_id, nickname FROM tracked_players`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []TrackedPlayer
	for rows.Next() {
		var tp TrackedPlayer
		if err := rows.Scan(&tp.PlayerID, &tp.Nickname); err != nil {
			return nil, err
		}
		list = append(list, tp)
	}
	return list, rows.Err()
}
