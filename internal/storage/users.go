package storage

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5/pgconn"
)

var ErrEmailTaken = errors.New("email already registered")

func (s *Storage) CreateUser(ctx context.Context, email, passwordHash, nickname string) (int, error) {
	var id int
	err := s.pool.QueryRow(ctx,
		`INSERT INTO users (email, password_hash, faceit_nickname)
		 VALUES ($1, $2, $3) RETURNING id`,
		email, passwordHash, nickname,
	).Scan(&id)

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return 0, ErrEmailTaken
	}
	return id, err
}
