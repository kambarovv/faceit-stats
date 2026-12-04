package storage

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Storage struct {
	pool *pgxpool.Pool
}

func New(ctx context.Context, dsn string) (*Storage, error) {
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		return nil, err
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	return &Storage{pool: pool}, nil
}

func (s *Storage) Close() {
	s.pool.Close()
}

// Ping проверяет, что база отвечает (для /api/health).
func (s *Storage) Ping(ctx context.Context) error {
	return s.pool.Ping(ctx)
}

type EloPoint struct {
	Elo        int       `json:"elo"`
	Level      int       `json:"level"`
	RecordedAt time.Time `json:"recorded_at"`
}

func (s *Storage) lastElo(ctx context.Context, playerID string) (int, bool, error) {
	var elo int
	err := s.pool.QueryRow(ctx,
		`SELECT elo FROM elo_history WHERE player_id = $1 ORDER BY recorded_at DESC LIMIT 1`,
		playerID,
	).Scan(&elo)

	if errors.Is(err, pgx.ErrNoRows) {
		return 0, false, nil
	}
	if err != nil {
		return 0, false, err
	}
	return elo, true, nil
}

// SaveElo записывает ELO, только если он изменился с прошлого раза
func (s *Storage) SaveElo(ctx context.Context, playerID, nickname string, elo, level int) error {
	last, found, err := s.lastElo(ctx, playerID)
	if err != nil {
		return err
	}
	if found && last == elo {
		return nil
	}

	_, err = s.pool.Exec(ctx,
		`INSERT INTO elo_history (player_id, nickname, elo, level) VALUES ($1, $2, $3, $4)`,
		playerID, nickname, elo, level,
	)
	return err
}

func (s *Storage) History(ctx context.Context, nickname string) ([]EloPoint, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT elo, level, recorded_at FROM elo_history
		 WHERE LOWER(nickname) = LOWER($1)
		 ORDER BY recorded_at`,
		nickname,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	points := []EloPoint{}
	for rows.Next() {
		var p EloPoint
		if err := rows.Scan(&p.Elo, &p.Level, &p.RecordedAt); err != nil {
			return nil, err
		}
		points = append(points, p)
	}
	return points, rows.Err()
}
