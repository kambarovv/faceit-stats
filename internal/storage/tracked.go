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

// IsTracked — записывает ли трекер ELO этого игрока.
func (s *Storage) IsTracked(ctx context.Context, playerID string) (bool, error) {
	var ok bool
	err := s.pool.QueryRow(ctx,
		`SELECT EXISTS (SELECT 1 FROM tracked_players WHERE player_id = $1)`, playerID,
	).Scan(&ok)
	return ok, err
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

// CountTracked — сколько игроков сейчас отслеживает трекер.
func (s *Storage) CountTracked(ctx context.Context) (int, error) {
	var n int
	err := s.pool.QueryRow(ctx, `SELECT count(*) FROM tracked_players`).Scan(&n)
	return n, err
}
