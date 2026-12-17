package push

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/url"
	"slices"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"
)

// Store — что фоновой проверке нужно от базы (в тестах — подделка).
type Store interface {
	PushUsers(ctx context.Context) ([]storage.PushUser, error)
	PushSubs(ctx context.Context, userID int) ([]storage.PushSub, error)
	DropPushEndpoint(ctx context.Context, endpoint string) error
	GetPushState(ctx context.Context, userID int) (storage.PushState, error)
	SavePushState(ctx context.Context, userID int, st storage.PushState) error
	ListFriends(ctx context.Context, userID int) ([]storage.Friend, error)
	LatestElos(ctx context.Context, playerIDs []string) (map[string]int, error)
	EloBaselines(ctx context.Context, playerIDs []string, since time.Time) (map[string]storage.EloBaseline, error)
	SaveElo(ctx context.Context, playerID, nickname string, elo, level int) error
}

type FaceitAPI interface {
	GetPlayer(ctx context.Context, nickname string) (*faceit.Player, error)
}

// MessageSender — отправка одного уведомления на одно устройство (*Sender; в тестах — подделка).
type MessageSender interface {
	Send(ctx context.Context, sub storage.PushSub, msg Message) error
}

type Notifier struct {
	store  Store
	faceit FaceitAPI
	sender MessageSender
}

func NewNotifier(store Store, fc FaceitAPI, sender MessageSender) *Notifier {
	return &Notifier{store: store, faceit: fc, sender: sender}
}

// maxAheadPerCheck — не больше стольких «друг обогнал» за одну проверку: остальные — молча.
const maxAheadPerCheck = 3

// Run раз в час проверяет события у пользователей с включёнными уведомлениями.
// ELO друзей обновляет трекер (тоже раз в час), поэтому чаще проверять смысла нет.
func (n *Notifier) Run(ctx context.Context) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		n.checkAll(ctx)
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func (n *Notifier) checkAll(ctx context.Context) {
	users, err := n.store.PushUsers(ctx)
	if err != nil {
		log.Println("push: users:", err)
		return
	}
	sent := 0
	for _, u := range users {
		if ctx.Err() != nil {
			return
		}
		k, err := n.checkUser(ctx, u, time.Now())
		if err != nil {
			log.Printf("push: user %d: %v", u.ID, err)
		}
		sent += k
		time.Sleep(300 * time.Millisecond) // бережём FACEIT
	}
	if sent > 0 {
		log.Printf("push: sent %d notifications to %d users", sent, len(users))
	}
}

// FriendElo — друг и его последний известный ELO.
type FriendElo struct {
	ID, Nickname string
	Elo          int
}

// Input — всё, что нужно, чтобы решить, какие уведомления отправить.
type Input struct {
	Lang     string
	Nickname string
	Elo      int
	Goal     *int
	Friends  []FriendElo
	BaseElo  *int // ELO неделю назад; nil — истории ещё нет
	Now      time.Time
	State    storage.PushState
}

// Decide — чистая функция: какие уведомления отправить и какое состояние запомнить.
// Первая проверка (State.Found = false) только запоминает, ничего не отправляя:
// иначе человек, включивший уведомления, сразу получил бы «обогнал» про всех, кто и так выше.
func Decide(in Input) ([]Message, storage.PushState) {
	t := textsFor(in.Lang)
	prefix := langPrefix(in.Lang)
	profile := prefix + "/player/" + url.PathEscape(in.Nickname) + "?tab=elo"
	st := storage.PushState{Found: true, GoalNotified: in.State.GoalNotified, WeeklySentAt: in.State.WeeklySentAt}
	var msgs []Message

	// Друзья. «Выше» — ELO строго больше. При равном ELO друг остаётся там, где был.
	wasAbove := map[string]bool{}
	for _, id := range in.State.FriendsAbove {
		wasAbove[id] = true
	}
	ahead := 0
	for _, f := range in.Friends {
		above := f.Elo > in.Elo || (f.Elo == in.Elo && wasAbove[f.ID])
		if above {
			st.FriendsAbove = append(st.FriendsAbove, f.ID)
		}
		if !in.State.Found {
			continue
		}
		switch {
		case above && !wasAbove[f.ID] && ahead < maxAheadPerCheck:
			ahead++
			msgs = append(msgs, Message{
				Title: fill(t.AheadTitle, f.Nickname, f.Elo, in.Elo, 0, 0),
				Body:  fill(t.AheadBody, f.Nickname, f.Elo, in.Elo, 0, 0),
				URL:   prefix + "/friends", Tag: "friend-" + f.ID,
			})
		case !above && wasAbove[f.ID]:
			msgs = append(msgs, Message{
				Title: fill(t.PassedTitle, f.Nickname, f.Elo, in.Elo, 0, 0),
				Body:  fill(t.PassedBody, f.Nickname, f.Elo, in.Elo, 0, 0),
				URL:   prefix + "/friends", Tag: "friend-" + f.ID,
			})
		}
	}
	slices.Sort(st.FriendsAbove)

	// Цель: сообщаем один раз для каждой цели.
	if g := in.Goal; g != nil && in.Elo >= *g && (in.State.GoalNotified == nil || *in.State.GoalNotified != *g) {
		goal := *g
		st.GoalNotified = &goal
		if in.State.Found {
			msgs = append(msgs, Message{
				Title: fill(t.GoalTitle, "", 0, in.Elo, goal, 0),
				Body:  fill(t.GoalBody, "", 0, in.Elo, goal, 0),
				URL:   profile, Tag: "goal",
			})
		}
	}

	// Неделя: по понедельникам с 09:00 UTC, не чаще раза в 6 дней.
	now := in.Now.UTC()
	if now.Weekday() == time.Monday && now.Hour() >= 9 &&
		(in.State.WeeklySentAt == nil || now.Sub(*in.State.WeeklySentAt) >= 6*24*time.Hour) {
		sentAt := in.Now
		st.WeeklySentAt = &sentAt
		body := fill(t.WeekBodyFlat, "", 0, in.Elo, 0, 0)
		if in.BaseElo != nil {
			body = fill(t.WeekBody, "", 0, in.Elo, 0, in.Elo-*in.BaseElo)
		}
		msgs = append(msgs, Message{Title: t.WeekTitle, Body: body, URL: profile, Tag: "week"})
	}
	return msgs, st
}

// checkUser проверяет одного пользователя и возвращает, сколько уведомлений ушло.
func (n *Notifier) checkUser(ctx context.Context, u storage.PushUser, now time.Time) (int, error) {
	p, err := n.faceit.GetPlayer(ctx, u.FaceitNickname)
	if err != nil {
		return 0, fmt.Errorf("player: %w", err)
	}
	if p.Games.CS2.Elo <= 0 {
		return 0, nil // ELO в CS2 нет — сравнивать нечего
	}
	// Записываем свой ELO (пишется, только если изменился): через неделю будет с чем сравнить.
	if err := n.store.SaveElo(ctx, p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
		log.Println("push: save elo:", err)
	}
	state, err := n.store.GetPushState(ctx, u.ID)
	if err != nil {
		return 0, fmt.Errorf("state: %w", err)
	}
	friends, err := n.store.ListFriends(ctx, u.ID)
	if err != nil {
		return 0, fmt.Errorf("friends: %w", err)
	}
	ids := make([]string, 0, len(friends))
	for _, f := range friends {
		ids = append(ids, f.PlayerID)
	}
	elos, err := n.store.LatestElos(ctx, ids)
	if err != nil {
		return 0, fmt.Errorf("elos: %w", err)
	}
	in := Input{Lang: u.Lang, Nickname: p.Nickname, Elo: p.Games.CS2.Elo, Goal: u.EloGoal, Now: now, State: state}
	for _, f := range friends {
		if elo, ok := elos[f.PlayerID]; ok && f.PlayerID != p.ID {
			in.Friends = append(in.Friends, FriendElo{ID: f.PlayerID, Nickname: f.Nickname, Elo: elo})
		}
	}
	base, err := n.store.EloBaselines(ctx, []string{p.ID}, now.Add(-7*24*time.Hour))
	if err != nil {
		log.Println("push: baseline:", err) // без базы недельное уведомление будет без изменения
	} else if b, ok := base[p.ID]; ok && now.Sub(b.RecordedAt) >= 6*24*time.Hour {
		in.BaseElo = &b.Elo
	}

	msgs, newState := Decide(in)
	sent := 0
	if len(msgs) > 0 {
		subs, err := n.store.PushSubs(ctx, u.ID)
		if err != nil {
			return 0, fmt.Errorf("subs: %w", err)
		}
		for _, sub := range subs {
			for _, m := range msgs {
				err := n.sender.Send(ctx, sub, m)
				if errors.Is(err, ErrGone) {
					if err := n.store.DropPushEndpoint(ctx, sub.Endpoint); err != nil {
						log.Println("push: drop:", err)
					}
					break // устройства больше нет — остальные сообщения туда не шлём
				}
				if err != nil {
					log.Printf("push: user %d: send: %v", u.ID, err)
					continue
				}
				sent++
			}
		}
	}
	// Состояние запоминаем, даже если отправка не удалась: лучше пропустить одно
	// уведомление, чем присылать одно и то же каждый час.
	if err := n.store.SavePushState(ctx, u.ID, newState); err != nil {
		return sent, fmt.Errorf("save state: %w", err)
	}
	return sent, nil
}
