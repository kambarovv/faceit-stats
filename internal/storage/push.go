package storage

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// PushSub — одно устройство, куда можно присылать уведомления.
type PushSub struct {
	Endpoint string
	P256dh   string
	Auth     string
}

// PushState — что уже сообщили пользователю. Found=false — проверок ещё не было.
type PushState struct {
	Found        bool
	FriendsAbove []string
	GoalNotified *int
	WeeklySentAt *time.Time
}

// PushUser — пользователь, у которого есть хотя бы одно устройство с уведомлениями.
type PushUser struct {
	ID             int
	FaceitNickname string
	Lang           string
	EloGoal        *int
}

// SavePushSub сохраняет устройство. Тот же endpoint у другого пользователя (вошли другим
// аккаунтом в том же браузере) переходит новому — уведомления получает тот, кто вошёл сейчас.
func (s *Storage) SavePushSub(ctx context.Context, userID int, sub PushSub) error {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES ($1, $2, $3, $4)
		 ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
		sub.Endpoint, userID, sub.P256dh, sub.Auth)
	return err
}

// CountPushSubs — сколько устройств у пользователя (ограничиваем, чтобы таблицу не забили).
func (s *Storage) CountPushSubs(ctx context.Context, userID int) (int, error) {
	var n int
	err := s.pool.QueryRow(ctx, `SELECT count(*) FROM push_subscriptions WHERE user_id = $1`, userID).Scan(&n)
	return n, err
}

// DeletePushSub — пользователь выключил уведомления на устройстве. Чужое устройство удалить нельзя.
func (s *Storage) DeletePushSub(ctx context.Context, userID int, endpoint string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2`, endpoint, userID)
	return err
}

// DropPushEndpoint — сервис уведомлений ответил, что устройства больше нет (410/404).
func (s *Storage) DropPushEndpoint(ctx context.Context, endpoint string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM push_subscriptions WHERE endpoint = $1`, endpoint)
	return err
}

// PushSubs — все устройства пользователя.
func (s *Storage) PushSubs(ctx context.Context, userID int) ([]PushSub, error) {
	rows, err := s.pool.Query(ctx, `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []PushSub
	for rows.Next() {
		var p PushSub
		if err := rows.Scan(&p.Endpoint, &p.P256dh, &p.Auth); err != nil {
			return nil, err
		}
		list = append(list, p)
	}
	return list, rows.Err()
}

// PushUsers — пользователи с ником и хотя бы одним устройством.
func (s *Storage) PushUsers(ctx context.Context) ([]PushUser, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT u.id, u.faceit_nickname, u.lang, u.elo_goal FROM users u
		 WHERE u.faceit_nickname <> '' AND EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = u.id)
		 ORDER BY u.id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []PushUser
	for rows.Next() {
		var u PushUser
		if err := rows.Scan(&u.ID, &u.FaceitNickname, &u.Lang, &u.EloGoal); err != nil {
			return nil, err
		}
		list = append(list, u)
	}
	return list, rows.Err()
}

// GetPushState — что уже сообщили пользователю.
func (s *Storage) GetPushState(ctx context.Context, userID int) (PushState, error) {
	st := PushState{Found: true}
	err := s.pool.QueryRow(ctx,
		`SELECT friends_above, goal_notified, weekly_sent_at FROM push_state WHERE user_id = $1`, userID,
	).Scan(&st.FriendsAbove, &st.GoalNotified, &st.WeeklySentAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return PushState{}, nil
	}
	return st, err
}

// SavePushState записывает состояние целиком (upsert).
func (s *Storage) SavePushState(ctx context.Context, userID int, st PushState) error {
	above := st.FriendsAbove
	if above == nil {
		above = []string{} // NOT NULL: пустой массив, а не NULL
	}
	_, err := s.pool.Exec(ctx,
		`INSERT INTO push_state (user_id, friends_above, goal_notified, weekly_sent_at) VALUES ($1, $2, $3, $4)
		 ON CONFLICT (user_id) DO UPDATE SET friends_above = EXCLUDED.friends_above,
		     goal_notified = EXCLUDED.goal_notified, weekly_sent_at = EXCLUDED.weekly_sent_at`,
		userID, above, st.GoalNotified, st.WeeklySentAt)
	return err
}

// LatestElos — последний известный ELO игроков из elo_history (трекер обновляет раз в час).
func (s *Storage) LatestElos(ctx context.Context, playerIDs []string) (map[string]int, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT DISTINCT ON (player_id) player_id, elo FROM elo_history
		 WHERE player_id = ANY($1) AND elo > 0
		 ORDER BY player_id, recorded_at DESC`, playerIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make(map[string]int, len(playerIDs))
	for rows.Next() {
		var id string
		var elo int
		if err := rows.Scan(&id, &elo); err != nil {
			return nil, err
		}
		out[id] = elo
	}
	return out, rows.Err()
}
