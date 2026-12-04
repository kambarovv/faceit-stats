package storage

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// Для чего выдан код из письма.
const (
	PurposeVerify = "verify" // подтверждение почты
	PurposeReset  = "reset"  // сброс пароля
)

// ErrTokenInvalid — кода нет, он истёк или уже использован. Причину наружу не раскрываем.
var ErrTokenInvalid = errors.New("token invalid or expired")

// CreateEmailToken сохраняет хэш нового кода.
func (s *Storage) CreateEmailToken(ctx context.Context, userID int, purpose, tokenHash string, ttl time.Duration) error {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO email_tokens (token_hash, user_id, purpose, expires_at) VALUES ($1, $2, $3, $4)`,
		tokenHash, userID, purpose, time.Now().Add(ttl),
	)
	return err
}

// LastEmailTokenAt — когда последний раз отправляли код такого типа (ноль — ни разу).
// Нужно, чтобы не слать письма чаще раза в минуту.
func (s *Storage) LastEmailTokenAt(ctx context.Context, userID int, purpose string) (time.Time, error) {
	var t *time.Time
	err := s.pool.QueryRow(ctx,
		`SELECT max(created_at) FROM email_tokens WHERE user_id = $1 AND purpose = $2`,
		userID, purpose,
	).Scan(&t)
	if err != nil || t == nil {
		return time.Time{}, err
	}
	return *t, nil
}

// UseEmailToken «гасит» код и возвращает, чей он. Одним запросом UPDATE ... RETURNING:
// если две вкладки отправят один код одновременно, сработает только одна.
func (s *Storage) UseEmailToken(ctx context.Context, tokenHash, purpose string) (int, error) {
	var userID int
	err := s.pool.QueryRow(ctx,
		`UPDATE email_tokens SET used_at = now()
		 WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now()
		 RETURNING user_id`,
		tokenHash, purpose,
	).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, ErrTokenInvalid
	}
	return userID, err
}

// MarkEmailVerified отмечает почту подтверждённой (повторный вызов ничего не меняет).
func (s *Storage) MarkEmailVerified(ctx context.Context, userID int) error {
	_, err := s.pool.Exec(ctx,
		`UPDATE users SET email_verified_at = now() WHERE id = $1 AND email_verified_at IS NULL`, userID)
	return err
}

// ResetPassword меняет пароль и гасит все остальные коды сброса этого пользователя.
// Обе записи — в одной транзакции: либо выполнятся обе, либо ни одна.
// Почту тоже считаем подтверждённой: письмо со сбросом дошло до этого ящика.
func (s *Storage) ResetPassword(ctx context.Context, userID int, passwordHash string) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx) // после Commit ничего не делает; при ошибке — отменяет всё

	if _, err := tx.Exec(ctx,
		`UPDATE users SET password_hash = $2, password_changed_at = now(),
		        email_verified_at = COALESCE(email_verified_at, now())
		 WHERE id = $1`, userID, passwordHash); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx,
		`UPDATE email_tokens SET used_at = now()
		 WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL`, userID, PurposeReset); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
