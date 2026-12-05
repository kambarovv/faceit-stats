package storage

import (
	"context"
	"time"
)

// KnownPlayer — игрок, чей профиль уже открывали на сайте (есть в elo_history).
type KnownPlayer struct {
	Nickname string
	Updated  time.Time // когда в последний раз менялся ELO — для <lastmod> в sitemap.xml
}

// KnownPlayers — игроки для sitemap.xml: последний ник каждого игрока (ник на FACEIT можно сменить),
// сначала недавно обновлённые. limit — не больше стольких (в одном sitemap — до 50 000 адресов).
func (s *Storage) KnownPlayers(ctx context.Context, limit int) ([]KnownPlayer, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT nickname, recorded_at FROM (
		     SELECT DISTINCT ON (player_id) nickname, recorded_at
		     FROM elo_history
		     ORDER BY player_id, recorded_at DESC
		 ) last
		 ORDER BY recorded_at DESC
		 LIMIT $1`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []KnownPlayer
	for rows.Next() {
		var p KnownPlayer
		if err := rows.Scan(&p.Nickname, &p.Updated); err != nil {
			return nil, err
		}
		list = append(list, p)
	}
	return list, rows.Err()
}
