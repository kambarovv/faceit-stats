package storage

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

var (
	ErrEmailTaken   = errors.New("email already registered")
	ErrUserNotFound = errors.New("user not found")
)

type User struct {
	ID                int
	Email             string
	PasswordHash      string
	FaceitNickname    string
	EmailVerified     bool
	PasswordChangedAt *time.Time // nil — пароль не меняли
	WeeklyDigest      bool       // получать еженедельное письмо
	Lang              string     // язык писем: "en", "ru", "de"...
	EloGoal           *int       // цель по ELO; nil — нет цели
}

// userColumns — одни и те же поля для всех запросов пользователя (порядок как в scanUser).
const userColumns = `id, email, password_hash, faceit_nickname, email_verified_at IS NOT NULL, password_changed_at, weekly_digest, lang, elo_goal`

func scanUser(row pgx.Row) (User, error) {
	var u User
	err := row.Scan(&u.ID, &u.Email, &u.PasswordHash, &u.FaceitNickname, &u.EmailVerified, &u.PasswordChangedAt, &u.WeeklyDigest, &u.Lang, &u.EloGoal)
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, ErrUserNotFound
	}
	return u, err
}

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

func (s *Storage) GetUserByEmail(ctx context.Context, email string) (User, error) {
	return scanUser(s.pool.QueryRow(ctx, `SELECT `+userColumns+` FROM users WHERE email = $1`, email))
}

func (s *Storage) GetUserByID(ctx context.Context, id int) (User, error) {
	return scanUser(s.pool.QueryRow(ctx, `SELECT `+userColumns+` FROM users WHERE id = $1`, id))
}

// UpdateNickname меняет ник FACEIT пользователя ("" — без ника).
func (s *Storage) UpdateNickname(ctx context.Context, userID int, nickname string) error {
	_, err := s.pool.Exec(ctx, `UPDATE users SET faceit_nickname = $2 WHERE id = $1`, userID, nickname)
	return err
}

// DeleteUser удаляет аккаунт. Друзья и коды из писем удаляются вместе с ним (ON DELETE CASCADE).
func (s *Storage) DeleteUser(ctx context.Context, userID int) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM users WHERE id = $1`, userID)
	return err
}

// SetEloGoal ставит цель по ELO (nil — убрать цель).
func (s *Storage) SetEloGoal(ctx context.Context, userID int, goal *int) error {
	_, err := s.pool.Exec(ctx, `UPDATE users SET elo_goal = $2 WHERE id = $1`, userID, goal)
	return err
}

// SetLang меняет язык писем (только языки сайта — остальное база не примет, миграция 009).
func (s *Storage) SetLang(ctx context.Context, userID int, lang string) error {
	_, err := s.pool.Exec(ctx, `UPDATE users SET lang = $2 WHERE id = $1`, userID, lang)
	return err
}
