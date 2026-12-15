package digest

import (
	"context"
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"
)

func TestCompose(t *testing.T) {
	base := 2091
	now := time.Now()
	w := Week{
		Nickname: "911",
		Lang:     "ru",
		Elo:      2136,
		BaseElo:  &base,
		Matches: []faceit.Match{
			{Map: "de_mirage", Result: true, Kills: 20, Deaths: 10, KD: 2, Damage: 2000, Rounds: 20, Headshots: 50, PlayedAt: now},
			{Map: "de_mirage", Result: true, Kills: 15, Deaths: 15, KD: 1, Damage: 1600, Rounds: 20, Headshots: 40, PlayedAt: now},
			{Map: "de_nuke", Result: false, Kills: 10, Deaths: 20, KD: 0.5, Damage: 1200, Rounds: 20, Headshots: 30, PlayedAt: now},
		},
	}
	subject, body := Compose(w, "https://cs2form.com", "https://cs2form.com/#unsubscribe/1.x")
	if subject != "ELO за неделю: +45 — CS2 Form" {
		t.Errorf("тема: %q", subject)
	}
	for _, want := range []string{
		"ELO: 2136 (+45 за неделю)",
		"Матчей: 3, побед: 2 (67%)",
		"Лучшая карта недели: Mirage — побед 100% (2 матча)",
		"https://cs2form.com/ru/player/911", // ссылка ведёт на версию сайта на языке письма
		"Отписаться в один клик: https://cs2form.com/#unsubscribe/1.x",
	} {
		if !strings.Contains(body, want) {
			t.Errorf("в письме нет %q:\n%s", want, body)
		}
	}

	_, body = Compose(Week{Nickname: "a b", Lang: "ru", Elo: 1000}, "https://x", "u")
	if !strings.Contains(body, "Матчей на этой неделе не было") || strings.Contains(body, "за неделю)") {
		t.Errorf("неделя без матчей и без истории ELO:\n%s", body)
	}
	if !strings.Contains(body, "/player/a%20b") {
		t.Errorf("ник с пробелом в ссылке не закодирован:\n%s", body)
	}
}

func TestUnsubscribeToken(t *testing.T) {
	secret := []byte(strings.Repeat("s", 32))
	tok := UnsubscribeToken(secret, 42)
	if id, ok := ParseUnsubscribe(secret, tok); !ok || id != 42 {
		t.Fatalf("своя ссылка: %d %v", id, ok)
	}
	sig := tok[strings.Index(tok, "."):]
	for _, bad := range []string{"43" + sig, tok + "x", "42", "", "x.y"} {
		if _, ok := ParseUnsubscribe(secret, bad); ok {
			t.Errorf("поддельная ссылка %q принята", bad)
		}
	}
	if _, ok := ParseUnsubscribe([]byte(strings.Repeat("o", 32)), tok); ok {
		t.Error("ссылка с другим секретом принята")
	}
}

func TestDue(t *testing.T) {
	mon := time.Date(2026, 12, 7, 0, 0, 0, 0, time.UTC) // понедельник
	tests := map[time.Time]bool{
		mon.Add(8 * time.Hour):       false,
		mon.Add(9 * time.Hour):       true,
		mon.Add(23 * time.Hour):      true,
		mon.Add(24*time.Hour + 9*60): false, // вторник
	}
	for at, want := range tests {
		if got := due(at); got != want {
			t.Errorf("due(%v) = %v, want %v", at, got, want)
		}
	}
}

// Подделки: два получателя, у второго за неделю ничего не было — письма нет, но отмечен.
type fakeStore struct {
	users  []storage.User
	marked []int
}

func (s *fakeStore) DigestRecipients(context.Context, time.Time) ([]storage.User, error) {
	return s.users, nil
}
func (s *fakeStore) MarkDigestSent(_ context.Context, id int) error {
	s.marked = append(s.marked, id)
	return nil
}
func (s *fakeStore) EloBaselines(context.Context, []string, time.Time) (map[string]storage.EloBaseline, error) {
	return map[string]storage.EloBaseline{}, nil
}
func (s *fakeStore) SaveElo(context.Context, string, string, int, int) error { return nil }

type fakeFaceit struct{}

func (fakeFaceit) GetPlayer(_ context.Context, nick string) (*faceit.Player, error) {
	p := &faceit.Player{ID: nick, Nickname: nick}
	p.Games.CS2.Elo = 1500
	return p, nil
}
func (fakeFaceit) GetRecentMatches(_ context.Context, id string, _ int) ([]faceit.Match, error) {
	if id == "idle" {
		return []faceit.Match{{PlayedAt: time.Now().Add(-30 * 24 * time.Hour)}}, nil
	}
	return []faceit.Match{{Map: "de_dust2", Result: true, Kills: 10, Deaths: 5, KD: 2, PlayedAt: time.Now()}}, nil
}

type fakeMailer struct{ to []string }

func (m *fakeMailer) Send(_ context.Context, to, _, _ string) error {
	m.to = append(m.to, to)
	return nil
}

func TestSendAll(t *testing.T) {
	store := &fakeStore{users: []storage.User{
		{ID: 1, Email: "a@x.test", FaceitNickname: "active"},
		{ID: 2, Email: "b@x.test", FaceitNickname: "idle"},
	}}
	mailer := &fakeMailer{}
	New(store, fakeFaceit{}, mailer, "https://x", []byte("s")).sendAll(context.Background())
	if len(mailer.to) != 1 || mailer.to[0] != "a@x.test" {
		t.Errorf("письма ушли: %v, ждали только a@x.test", mailer.to)
	}
	if len(store.marked) != 2 {
		t.Errorf("отмечены %v, ждали обоих", store.marked)
	}
}

func TestComposeEnglish(t *testing.T) {
	base := 1600
	subject, body := Compose(Week{Nickname: "s1mple", Lang: "en", Elo: 1550, BaseElo: &base}, "https://x", "u")
	if subject != "ELO this week: -50 — CS2 Form" {
		t.Errorf("тема: %q", subject)
	}
	for _, want := range []string{"Hi, s1mple!", "https://x/player/s1mple", "ELO: 1550 (-50 this week)", "No matches this week.", "Unsubscribe in one click: u"} {
		if !strings.Contains(body, want) {
			t.Errorf("нет %q:\n%s", want, body)
		}
	}
}

// Еженедельное письмо есть на каждом языке сайта (как LANGS в web/src/route.js).
func TestTextsComplete(t *testing.T) {
	for _, lang := range []string{"en", "ru", "uz", "uk", "pt", "es", "de", "pl", "tr"} {
		tx, ok := texts[lang]
		if !ok || tx.subject == "" || tx.unsubscribe == "" || tx.matchWord == nil || tx.matchWord(2) == "" {
			t.Errorf("нет текстов еженедельного письма на языке %s", lang)
			continue
		}
		subject, body := Compose(Week{Nickname: "x", Lang: lang, Elo: 1000}, "https://x", "U")
		if subject == "" || !strings.Contains(body, "https://x") || !strings.Contains(body, "U") || strings.Contains(body, "%!") {
			t.Errorf("%s: письмо собирается с ошибкой:\n%s", lang, body)
		}
		// цель: не достигнута — «осталось 140», достигнута — другая строка
		left, done := 1140, 900
		_, body = Compose(Week{Nickname: "x", Lang: lang, Elo: 1000, Goal: &left}, "https://x", "U")
		_, body2 := Compose(Week{Nickname: "x", Lang: lang, Elo: 1000, Goal: &done}, "https://x", "U")
		if tx.goalLeft == "" || tx.goalDone == "" || !strings.Contains(body, "1140") || !strings.Contains(body, "140") ||
			!strings.Contains(body2, "900") || strings.Contains(body+body2, "%!") {
			t.Errorf("%s: строка про цель:\n%s\n%s", lang, body, body2)
		}
	}
}
