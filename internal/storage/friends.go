package storage

import "context"

type Friend struct {
	PlayerID string `json:"player_id"`
	Nickname string `json:"nickname"`
}

func (s *Storage) AddFriend(ctx context.Context, userID int, playerID, nickname string) error {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO friends (user_id, player_id, nickname) VALUES ($1, $2, $3)
		 ON CONFLICT (user_id, player_id) DO UPDATE SET nickname = EXCLUDED.nickname`,
		userID, playerID, nickname,
	)
	return err
}

func (s *Storage) ListFriends(ctx context.Context, userID int) ([]Friend, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT player_id, nickname FROM friends WHERE user_id = $1 ORDER BY nickname`,
		userID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	friends := []Friend{}
	for rows.Next() {
		var f Friend
		if err := rows.Scan(&f.PlayerID, &f.Nickname); err != nil {
			return nil, err
		}
		friends = append(friends, f)
	}
	return friends, rows.Err()
}

func (s *Storage) RemoveFriend(ctx context.Context, userID int, nickname string) (bool, error) {
	tag, err := s.pool.Exec(ctx,
		`DELETE FROM friends WHERE user_id = $1 AND LOWER(nickname) = LOWER($2)`,
		userID, nickname,
	)
	if err != nil {
		return false, err
	}
	return tag.RowsAffected() > 0, nil
}
