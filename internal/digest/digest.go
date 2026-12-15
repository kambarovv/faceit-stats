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
		Goal:     u.EloGoal,
		Matches:  lastWeek(matches, now),
	}
	if len(w.Matches) == 0 && (baseElo == nil || *baseElo == w.Elo) {
		return false, nil
	}
	subject, body := Compose(w, d.appURL, d.UnsubscribeURL(u.ID, u.Lang))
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
	Lang     string // язык письма: "en", "ru", "de"...
	Elo      int
	BaseElo  *int // ELO неделю назад; nil — не знаем
	Goal     *int // цель по ELO; nil — цели нет
	Matches  []faceit.Match
}

// Compose собирает тему и текст письма. Ничего не запрашивает — поэтому легко проверить тестом.
func Compose(w Week, appURL, unsubscribeURL string) (subject, body string) {
	t, ok := texts[w.Lang]
	if !ok {
		t = texts["en"]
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

	if w.Goal != nil {
		if w.Elo >= *w.Goal {
			fmt.Fprintf(&b, t.goalDone, *w.Goal)
		} else {
			fmt.Fprintf(&b, t.goalLeft, *w.Goal, *w.Goal-w.Elo)
		}
	}

	fmt.Fprintf(&b, t.profile, appURL+langPrefix(w.Lang)+"/player/"+url.PathEscape(w.Nickname))
	b.WriteString(t.why)
	fmt.Fprintf(&b, t.unsubscribe, unsubscribeURL)
	return subject, b.String()
}

// Тексты письма на всех языках сайта. Добавляешь строку — добавь во все.
// matchWord — слово «матч» в нужной форме для числа (у каждого языка свои правила).
type digestTexts struct {
	subject, subjectElo, hello, eloChange, noMatches, matches, form, bestMap, profile, why, unsubscribe string
	goalLeft, goalDone                                                                                  string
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
		profile:     "\nПрофиль: %s\n",
		goalLeft:    "Цель: %d ELO — осталось %d\n",
		goalDone:    "Цель %d ELO достигнута! Поставь новую в профиле.\n",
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
		profile:     "\nProfile: %s\n",
		goalLeft:    "Goal: %d ELO — %d to go\n",
		goalDone:    "Goal of %d ELO reached! Set a new one on your profile.\n",
		why:         "\n—\nYou get this email because you turned it on in CS2 Form settings.\n",
		unsubscribe: "Unsubscribe in one click: %s\n",
		matchWord: func(n int) string {
			if n == 1 {
				return "match"
			}
			return "matches"
		},
	},
	"uz": {
		subject:     "CS2'dagi haftang — CS2 Form",
		subjectElo:  "Haftalik ELO: %s — CS2 Form",
		hello:       "Salom, %s!\n\nFACEIT'da CS2'dagi haftang:\n\n",
		eloChange:   "ELO: %d (hafta davomida %s)\n",
		noMatches:   "Bu hafta o'yinlar bo'lmadi.\n",
		matches:     "O'yinlar: %d, g'alabalar: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshotlar: %.0f%%\n",
		bestMap:     "Haftaning eng yaxshi xaritasi: %s — %.0f%% g'alaba (%d %s)\n",
		profile:     "\nProfil: %s\n",
		goalLeft:    "Maqsad: %d ELO — %d qoldi\n",
		goalDone:    "%d ELO maqsadiga erishding! Profilda yangisini qo'y.\n",
		why:         "\n—\nBu xatni CS2 Form sozlamalarida yoqib qo'yganing uchun olyapsan.\n",
		unsubscribe: "Bir bosishda obunani bekor qilish: %s\n",
		matchWord:   func(int) string { return "ta o'yin" }, // по-узбекски после числа слово не меняется: «3 ta o'yin»
	},
	"uk": {
		subject:     "Твій тиждень у CS2 — CS2 Form",
		subjectElo:  "ELO за тиждень: %s — CS2 Form",
		hello:       "Привіт, %s!\n\nТвій тиждень у CS2 на FACEIT:\n\n",
		eloChange:   "ELO: %d (%s за тиждень)\n",
		noMatches:   "Цього тижня матчів не було.\n",
		matches:     "Матчів: %d, перемог: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Хедшоти: %.0f%%\n",
		bestMap:     "Найкраща карта тижня: %s — перемог %.0f%% (%d %s)\n",
		profile:     "\nПрофіль: %s\n",
		goalLeft:    "Ціль: %d ELO — залишилося %d\n",
		goalDone:    "Ціль %d ELO досягнуто! Постав нову в профілі.\n",
		why:         "\n—\nТи отримуєш цей лист, бо увімкнув його в налаштуваннях CS2 Form.\n",
		unsubscribe: "Відписатися в один клік: %s\n",
		matchWord:   matchWordUk,
	},
	"pt": {
		subject:     "Sua semana no CS2 — CS2 Form",
		subjectElo:  "ELO da semana: %s — CS2 Form",
		hello:       "Oi, %s!\n\nSua semana no CS2 na FACEIT:\n\n",
		eloChange:   "ELO: %d (%s nesta semana)\n",
		noMatches:   "Nenhuma partida nesta semana.\n",
		matches:     "Partidas: %d, vitórias: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshots: %.0f%%\n",
		bestMap:     "Melhor mapa da semana: %s — %.0f%% de vitórias (%d %s)\n",
		profile:     "\nPerfil: %s\n",
		goalLeft:    "Meta: %d de ELO — faltam %d\n",
		goalDone:    "Meta de %d de ELO alcançada! Defina uma nova no seu perfil.\n",
		why:         "\n—\nVocê recebe este e-mail porque o ativou nas configurações do CS2 Form.\n",
		unsubscribe: "Cancelar a inscrição com um clique: %s\n",
		matchWord:   matchWordPartida,
	},
	"es": {
		subject:     "Tu semana en CS2 — CS2 Form",
		subjectElo:  "ELO esta semana: %s — CS2 Form",
		hello:       "¡Hola, %s!\n\nTu semana en CS2 en FACEIT:\n\n",
		eloChange:   "ELO: %d (%s esta semana)\n",
		noMatches:   "No jugaste partidas esta semana.\n",
		matches:     "Partidas: %d, victorias: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshots: %.0f%%\n",
		bestMap:     "Mejor mapa de la semana: %s — %.0f%% de victorias (%d %s)\n",
		profile:     "\nPerfil: %s\n",
		goalLeft:    "Objetivo: %d de ELO — faltan %d\n",
		goalDone:    "¡Objetivo de %d de ELO conseguido! Pon uno nuevo en tu perfil.\n",
		why:         "\n—\nRecibes este correo porque lo activaste en los ajustes de CS2 Form.\n",
		unsubscribe: "Darte de baja con un clic: %s\n",
		matchWord:   matchWordPartida,
	},
	"de": {
		subject:     "Deine Woche in CS2 — CS2 Form",
		subjectElo:  "ELO diese Woche: %s — CS2 Form",
		hello:       "Hi %s!\n\nDeine Woche in CS2 auf FACEIT:\n\n",
		eloChange:   "ELO: %d (%s diese Woche)\n",
		noMatches:   "Diese Woche keine Spiele.\n",
		matches:     "Spiele: %d, Siege: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshots: %.0f%%\n",
		bestMap:     "Beste Map der Woche: %s — %.0f%% Siege (%d %s)\n",
		profile:     "\nProfil: %s\n",
		goalLeft:    "Ziel: %d ELO — noch %d\n",
		goalDone:    "Ziel von %d ELO erreicht! Setz dir im Profil ein neues.\n",
		why:         "\n—\nDu bekommst diese E-Mail, weil du sie in den Einstellungen von CS2 Form aktiviert hast.\n",
		unsubscribe: "Mit einem Klick abmelden: %s\n",
		matchWord: func(n int) string {
			if n == 1 {
				return "Spiel"
			}
			return "Spiele"
		},
	},
	"pl": {
		subject:     "Twój tydzień w CS2 — CS2 Form",
		subjectElo:  "ELO w tym tygodniu: %s — CS2 Form",
		hello:       "Cześć, %s!\n\nTwój tydzień w CS2 na FACEIT:\n\n",
		eloChange:   "ELO: %d (%s w tym tygodniu)\n",
		noMatches:   "W tym tygodniu nie było meczów.\n",
		matches:     "Mecze: %d, wygrane: %d (%.0f%%)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshoty: %.0f%%\n",
		bestMap:     "Najlepsza mapa tygodnia: %s — %.0f%% wygranych (%d %s)\n",
		profile:     "\nProfil: %s\n",
		goalLeft:    "Cel: %d ELO — zostało %d\n",
		goalDone:    "Cel %d ELO osiągnięty! Ustaw nowy w profilu.\n",
		why:         "\n—\nDostajesz ten e-mail, bo włączyłeś go w ustawieniach CS2 Form.\n",
		unsubscribe: "Wypisz się jednym kliknięciem: %s\n",
		matchWord:   matchWordPl,
	},
	"tr": {
		subject:     "CS2'de haftan — CS2 Form",
		subjectElo:  "Haftalık ELO: %s — CS2 Form",
		hello:       "Selam %s!\n\nFACEIT'te CS2 haftan:\n\n",
		eloChange:   "ELO: %d (bu hafta %s)\n",
		noMatches:   "Bu hafta maç oynamadın.\n",
		matches:     "Maç: %d, galibiyet: %d (%%%.0f)\n",
		form:        "K/D: %.2f · ADR: %.1f · Headshot: %%%.0f\n",
		bestMap:     "Haftanın en iyi haritası: %s — %%%.0f galibiyet (%d %s)\n",
		profile:     "\nProfil: %s\n",
		goalLeft:    "Hedef: %d ELO — %d kaldı\n",
		goalDone:    "%d ELO hedefine ulaştın! Profilinden yenisini belirle.\n",
		why:         "\n—\nBu e-postayı CS2 Form ayarlarında açtığın için alıyorsun.\n",
		unsubscribe: "Tek tıkla abonelikten çık: %s\n",
		matchWord:   func(int) string { return "maç" }, // по-турецки после числа — единственное число: «3 maç»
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

func matchWordUk(n int) string {
	switch {
	case n%10 == 1 && n%100 != 11:
		return "матч"
	case n%10 >= 2 && n%10 <= 4 && (n%100 < 12 || n%100 > 14):
		return "матчі"
	default:
		return "матчів"
	}
}

// matchWordPl — по-польски 1 mecz, 2–4 mecze (но 12–14 meczów), остальные — meczów (и 21 тоже).
func matchWordPl(n int) string {
	switch {
	case n == 1:
		return "mecz"
	case n%10 >= 2 && n%10 <= 4 && (n%100 < 12 || n%100 > 14):
		return "mecze"
	default:
		return "meczów"
	}
}

// matchWordPartida — португальский и испанский: 1 partida, остальные — partidas.
func matchWordPartida(n int) string {
	if n == 1 {
		return "partida"
	}
	return "partidas"
}

// Ссылка «отписаться» работает без входа: в ней id пользователя и подпись HMAC.
// Подделать подпись без JWT_SECRET нельзя, поэтому чужой id подставить не получится.
func (d *Digest) UnsubscribeURL(userID int, lang string) string {
	return d.appURL + langPrefix(lang) + "/#unsubscribe/" + UnsubscribeToken(d.secret, userID)
}

// langPrefix — приставка языка в адресе сайта: английский без неё, остальные — "/ru", "/de"...
// (то же, что в handlers/letters.go; языки — те, для которых есть тексты письма).
func langPrefix(lang string) string {
	if _, ok := texts[lang]; !ok || lang == "en" {
		return ""
	}
	return "/" + lang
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
