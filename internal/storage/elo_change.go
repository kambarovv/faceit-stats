package storage

import (
	"context"
	"time"
)

// EloBaseline — от какого ELO считать рост игрока.
type EloBaseline struct {
	Elo        int
	RecordedAt time.Time // когда был этот ELO; позже since, если истории меньше недели
}

// EloBaselines возвращает для каждого игрока ELO на момент since:
// последнюю запись не позже since, а если таких нет — самую раннюю после since.
// Ключ map — player_id. Игроков без истории в map нет.
func (s *Storage) EloBaselines(ctx context.Context, playerIDs []string, since time.Time) (map[string]EloBaseline, error) {
	// DISTINCT ON (player_id) оставляет по одной строке на игрока — первую по ORDER BY.
	// Сортировка: сначала записи до since (от новых к старым), потом после since (от старых к новым).
	rows, err := s.pool.Query(ctx,
		`SELECT DISTINCT ON (player_id) player_id, elo, recorded_at
		 FROM elo_history
		 WHERE player_id = ANY($1) AND elo > 0 -- 0 = у игрока не было ELO в CS2
		 ORDER BY player_id,
		          recorded_at > $2,
		          CASE WHEN recorded_at <= $2 THEN recorded_at END DESC NULLS LAST,
		          recorded_at`,
		playerIDs, since,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make(map[string]EloBaseline, len(playerIDs))
	for rows.Next() {
		var id string
		var b EloBaseline
		if err := rows.Scan(&id, &b.Elo, &b.RecordedAt); err != nil {
			return nil, err
		}
		out[id] = b
	}
	return out, rows.Err()
}
