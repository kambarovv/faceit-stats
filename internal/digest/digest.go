// Package digest — еженедельное письмо «твоя неделя в CS2»: ELO за неделю, матчи, лучшая карта.
package digest

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"fmt"
	"log"
	"net/url"
	"strconv"
	"strings"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/mail"
	"faceit-stats/internal/stats"
	"faceit-stats/internal/storage"
)

const week = 7 * 24 * time.Hour

// Store и FaceitAPI — что рассылке нужно от базы и от FACEIT (в тестах — подделки).
type Store interface {
	DigestRecipients(ctx context.Context, sentBefore time.Time) ([]storage.User, error)
	MarkDigestSent(ctx context.Context, userID int) error
	EloBaselines(ctx context.Context, playerIDs []string, since time.Time) (map[string]storage.EloBaseline, error)
	SaveElo(ctx context.Context, playerID, nickname string, elo, level int) error
}

type FaceitAPI interface {
	GetPlayer(ctx context.Context, nickname string) (*faceit.Player, error)
	GetRecentMatches(ctx context.Context, playerID string, limit int) ([]faceit.Match, error)
}

type Digest struct {
	store  Store
	faceit FaceitAPI
	mailer mail.Sender
	appURL string
	secret []byte
}

func New(store Store, fc FaceitAPI, mailer mail.Sender, appURL string, secret []byte) *Digest {
	return &Digest{store: store, faceit: fc, mailer: mailer, appURL: strings.TrimRight(appURL, "/"), secret: secret}
}

// Run раз в час проверяет, не пора ли рассылать. Письма уходят по понедельникам с 09:00 UTC.
// Если сервер был выключен, письмо уйдёт после включения (в тот же понедельник);
// digest_sent_at не даст отправить его дважды.
func (d *Digest) Run(ctx context.Context) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		if due(time.Now()) {
			d.sendAll(ctx)
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func due(now time.Time) bool {
	now = now.UTC()
	return now.Weekday() == time.Monday && now.Hour() >= 9
}

func (d *Digest) sendAll(ctx context.Context) {
	// «Не получал письмо 6 дней» — а не 7: чтобы небольшой сдвиг по времени не пропустил неделю.
	users, err := d.store.DigestRecipients(ctx, time.Now().Add(-6*24*time.Hour))
	if err != nil {
		log.Println("digest: recipients:", err)
		return
	}
	sent := 0
	for _, u := range users {
		if ctx.Err() != nil {
			return
		}
		ok, err := d.sendOne(ctx, u)
		if err != nil {
			log.Printf("digest: user %d: %v", u.ID, err)
			continue // не отмечаем — попробуем через час
		}
		if err := d.store.MarkDigestSent(ctx, u.ID); err != nil {
			log.Println("digest: mark:", err)
		}
		if ok {
			sent++
		}
		time.Sleep(500 * time.Millisecond) // бережём FACEIT и почтовый сервис
	}
	if len(users) > 0 {
		log.Printf("digest: sent %d of %d", sent, len(users))
	}
}

// sendOne собирает и отправляет письмо. false — письма не было (за неделю ни матчей, ни изменений ELO).
func (d *Digest) sendOne(ctx context.Context, u storage.User) (bool, error) {
	p, err := d.faceit.GetPlayer(ctx, u.FaceitNickname)
	if err != nil {
		return false, fmt.Errorf("player: %w", err)
	}
	matches, err := d.faceit.GetRecentMatches(ctx, p.ID, faceit.MaxMatches)
	if err != nil {
		return false, fmt.Errorf("matches: %w", err)
	}
	now := time.Now()
	// Записываем текущий ELO: тогда через неделю будет, с чем сравнить.
	if err := d.store.SaveElo(ctx, p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
		log.Println("digest: save elo:", err)
	}
	base, err := d.store.EloBaselines(ctx, []string{p.ID}, now.Add(-week))
	if err != nil {
		return false, fmt.Errorf("baseline: %w", err)
	}
	var baseElo *int
	if b, ok := base[p.ID]; ok && now.Sub(b.RecordedAt) >= 6*24*time.Hour {
		baseElo = &b.Elo // сравниваем, только если запись действительно примерно недельной давности
	}

	w := Week{
		Nickname: p.Nickname,
		Lang:     u.Lang,
		Elo:      p.Games.CS2.Elo,
		BaseElo:  baseElo,
		Matches:  lastWeek(matches, now),
	}
	if len(w.Matches) == 0 && (baseElo == nil || *baseElo == w.Elo) {
		return false, nil
	}
	subject, body := Compose(w, d.appURL, d.UnsubscribeURL(u.ID))
	return true, d.mailer.Send(ctx, u.Email, subject, body)
}

func lastWeek(matches []faceit.Match, now time.Time) []faceit.Match {
	var out []faceit.Match
	for _, m := range matches {
		if now.Sub(m.PlayedAt) <= week {
			out = append(out, m)
		}
	}
	return out
}

// Week — данные для письма.
type Week struct {
	Nickname string
	Lang     string // язык письма: "ru" или "en"
	Elo      int
	BaseElo  *int // ELO неделю назад; nil — не знаем
	Matches  []faceit.Match
}

// Compose собирает тему и текст письма. Ничего не запрашивает — поэтому легко проверить тестом.
func Compose(w Week, appURL, unsubscribeURL string) (subject, body string) {
	t, ok := texts[w.Lang]
	if !ok {
		t = texts["ru"]
	}
	var b strings.Builder
	fmt.Fprintf(&b, t.hello, w.Nickname)

	subject = t.subject
	if w.BaseElo != nil {
		diff := w.Elo - *w.BaseElo
		fmt.Fprintf(&b, t.eloChange, w.Elo, signed(diff))
		subject = fmt.Sprintf(t.subjectElo, signed(diff))
	} else {
		fmt.Fprintf(&b, "ELO: %d\n", w.Elo)
	}

	if n := len(w.Matches); n == 0 {
		b.WriteString(t.noMatches)
	} else {
		f := stats.RecentForm(w.Matches)
		wins := 0
		for _, m := range w.Matches {
			if m.Result {
				wins++
			}
		}
		fmt.Fprintf(&b, t.matches, n, wins, f.WinRate)
		fmt.Fprintf(&b, t.form, f.KD, f.ADR, f.Headshots)
		if m, ok := bestMap(w.Matches); ok {
			fmt.Fprintf(&b, t.bestMap, m.Map, m.WinRate, m.Matches, t.matchWord(m.Matches))
		}
	}

	fmt.Fprintf(&b, t.profile, appURL, url.PathEscape(w.Nickname))
	b.WriteString(t.why)
	fmt.Fprintf(&b, t.unsubscribe, unsubscribeURL)
	return subject, b.String()
}

// Тексты письма на двух языках. Добавляешь строку — добавь в оба.
type digestTexts struct {
	subject, subjectElo, hello, eloChange, noMatches, matches, form, bestMap, profile, why, unsubscribe string
	matchWord                                                                                           func(int) string
}

var texts = map[string]digestTexts{
	"ru": {
		subject:     "Твоя неделя в CS2 — CS2 Form",
		subjectElo:  "ELO за неделю: %s — CS2 Form",
		hello:       "Привет, %s!\n\nТвоя неделя в CS2 на FACEIT:\n\n",
		eloChange:   "ELO: %d (%s за неделю)\n",
		noMatches:   "Матчей на этой неделе не было.\n",
		matches:     "Матчей: %d, побед: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Хедшоты: %.0f%%\n",
		bestMap:     "Лучшая карта недели: %s — побед %.0f%% (%d %s)\n",
		profile:     "\nПрофиль: %s/player/%s\n",
		why:         "\n—\nТы получаешь это письмо, потому что включил его в настройках CS2 Form.\n",
		unsubscribe: "Отписаться в один клик: %s\n",
		matchWord:   matchWordRu,
	},
	"en": {
		subject:     "Your week in CS2 — CS2 Form",
		subjectElo:  "ELO this week: %s — CS2 Form",
		hello:       "Hi, %s!\n\nYour week in CS2 on FACEIT:\n\n",
		eloChange:   "ELO: %d (%s this week)\n",
		noMatches:   "No matches this week.\n",
		matches:     "Matches: %d, wins: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshots: %.0f%%\n",
		bestMap:     "Best map of the week: %s — %.0f%% wins (%d %s)\n",
		profile:     "\nProfile: %s/en/player/%s\n",
		why:         "\n—\nYou get this email because you turned it on in CS2 Form settings.\n",
		unsubscribe: "Unsubscribe in one click: %s\n",
		matchWord: func(n int) string {
			if n == 1 {
				return "match"
			}
			return "matches"
		},
	},
}

// bestMap — карта недели с лучшим винрейтом среди сыгранных хотя бы дважды.
func bestMap(matches []faceit.Match) (faceit.MapStats, bool) {
	var best faceit.MapStats
	found := false
	for _, m := range stats.MapsFromMatches(matches) {
		if m.Matches < 2 {
			continue
		}
		if !found || m.WinRate > best.WinRate || (m.WinRate == best.WinRate && m.Matches > best.Matches) {
			best, found = m, true
		}
	}
	return best, found
}

func signed(n int) string {
	if n > 0 {
		return "+" + strconv.Itoa(n)
	}
	return strconv.Itoa(n) // у отрицательных минус уже есть, 0 — без знака
}

func matchWordRu(n int) string {
	switch {
	case n%10 == 1 && n%100 != 11:
		return "матч"
	case n%10 >= 2 && n%10 <= 4 && (n%100 < 12 || n%100 > 14):
		return "матча"
	default:
		return "матчей"
	}
}

// Ссылка «отписаться» работает без входа: в ней id пользователя и подпись HMAC.
// Подделать подпись без JWT_SECRET нельзя, поэтому чужой id подставить не получится.
func (d *Digest) UnsubscribeURL(userID int) string {
	return d.appURL + "/#unsubscribe/" + UnsubscribeToken(d.secret, userID)
}

func UnsubscribeToken(secret []byte, userID int) string {
	id := strconv.Itoa(userID)
	return id + "." + sign(secret, id)
}

// ParseUnsubscribe проверяет ссылку отписки и возвращает id пользователя.
func ParseUnsubscribe(secret []byte, token string) (int, bool) {
	id, sig, ok := strings.Cut(token, ".")
	if !ok || !hmac.Equal([]byte(sig), []byte(sign(secret, id))) {
		return 0, false
	}
	n, err := strconv.Atoi(id)
	return n, err == nil
}

func sign(secret []byte, id string) string {
	// Отдельная «приставка», чтобы эту подпись нельзя было выдать за что-то другое.
	m := hmac.New(sha256.New, secret)
	m.Write([]byte("unsubscribe:" + id))
	return base64.RawURLEncoding.EncodeToString(m.Sum(nil))
}
