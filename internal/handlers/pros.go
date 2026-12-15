package handlers

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"slices"
	"sort"
	"sync"
	"time"

	"faceit-stats/internal/faceit"
)

// Про-команды и аккаунты их игроков на FACEIT. Списка про в FACEIT API нет, поэтому ведём его сами:
// pros.json — команда и ники на FACEIT (ник на FACEIT часто не совпадает с игровым!).
// Поменялся состав — правь pros.json и выкладывай. Ник, которого нет на FACEIT, просто не покажется
// (и попадёт в лог «pros: not found»). Показываем только аккаунты с галочкой FACEIT (verified).

//go:embed pros.json
var prosJSON []byte

type proTeamConfig struct {
	Team    string   `json:"team"`
	Players []string `json:"players"`
}

var proTeams = mustProTeams()

func mustProTeams() []proTeamConfig {
	var teams []proTeamConfig
	if err := json.Unmarshal(prosJSON, &teams); err != nil {
		panic("pros.json: " + err.Error()) // файл встроен в программу: ошибка видна сразу при запуске и в тестах
	}
	return teams
}

type ProPlayer struct {
	ID       string `json:"-"` // id на FACEIT — нужен «На какого про ты похож» (prolike.go), на сайт не отдаём
	Nickname string `json:"nickname"`
	Avatar   string `json:"avatar"`
	Country  string `json:"country"`
	Level    int    `json:"level"`
	Elo      int    `json:"elo"`
	Verified bool   `json:"verified"`
}

type ProTeam struct {
	Team    string      `json:"team"`
	AvgElo  int         `json:"avg_elo"` // средний ELO найденных игроков
	Roster  int         `json:"roster"`  // сколько игроков в составе по pros.json (найдено может быть меньше)
	Players []ProPlayer `json:"players"` // сначала с большим ELO
}

// prosTTL — составы и ELO про меняются медленно, а запрос стоит ~60 обращений к FACEIT.
// Если FACEIT ответил ошибкой (не «не найден»), список неполный — пробуем снова через prosRetry.
const (
	prosTTL   = 10 * time.Minute
	prosRetry = time.Minute
)

// prosParallel — сколько запросов к FACEIT одновременно. 60 сразу FACEIT не пропускает (429).
const prosParallel = 4

type prosCache struct {
	mu      sync.Mutex
	teams   []ProTeam
	expires time.Time
}

// GET /api/pros — про-команды, сначала с самым высоким средним ELO.
func (h *Handler) Pros(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"teams": h.cachedPros(r.Context())})
}

// cachedPros — команды из кэша; устарели — собирает заново.
func (h *Handler) cachedPros(ctx context.Context) []ProTeam {
	h.pros.mu.Lock()
	defer h.pros.mu.Unlock() // пока один запрос собирает список, остальные ждут его, а не идут в FACEIT
	if time.Now().After(h.pros.expires) {
		teams, complete := h.loadPros(ctx)
		h.pros.teams = teams
		ttl := prosTTL
		if !complete {
			ttl = prosRetry
		}
		h.pros.expires = time.Now().Add(ttl)
	}
	return h.pros.teams
}

// loadPros собирает команды. complete = false — какие-то игроки не загрузились из-за сбоя FACEIT.
func (h *Handler) loadPros(ctx context.Context) (teams []ProTeam, complete bool) {
	// Отдельный контекст на 20 секунд: если первый посетитель закроет страницу,
	// список всё равно соберётся для следующих.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 20*time.Second)
	defer cancel()

	loaded := make([]ProTeam, len(proTeams))
	failed := make([]bool, len(proTeams)) // у каждой команды своя ячейка — горутины не мешают друг другу
	var wg sync.WaitGroup
	var failMu sync.Mutex
	// Семафор на канале: в канал помещается prosParallel «пропусков». Горутина кладёт пропуск
	// перед запросом и забирает после; когда пропуски кончились, следующая ждёт.
	sem := make(chan struct{}, prosParallel)
	for i, cfg := range proTeams {
		loaded[i] = ProTeam{Team: cfg.Team, Roster: len(cfg.Players), Players: make([]ProPlayer, len(cfg.Players))}
		for j, nick := range cfg.Players {
			wg.Add(1)
			// Каждая горутина пишет только в свою ячейку loaded[i].Players[j] — Mutex не нужен.
			go func() {
				defer wg.Done()
				sem <- struct{}{}        // взять пропуск (ждём, если все заняты)
				defer func() { <-sem }() // вернуть пропуск
				p, err := h.client.GetPlayer(ctx, nick)
				if err != nil {
					log.Printf("pros: %s (%s): %v", nick, cfg.Team, err)
					if !errors.Is(err, faceit.ErrNotFound) {
						failMu.Lock() // в одну ячейку failed[i] пишут пять горутин команды — тут нужен Mutex
						failed[i] = true
						failMu.Unlock()
					}
					return
				}
				// Только подтверждённые аккаунты (галочка FACEIT): под ником про часто сидит
				// случайный человек — например, «flameZ» с ELO 0. Такие не показываем.
				if !p.Verified {
					log.Printf("pros: %s (%s): аккаунт не подтверждён — пропускаем", nick, cfg.Team)
					return
				}
				loaded[i].Players[j] = ProPlayer{
					ID: p.ID, Nickname: p.Nickname, Avatar: safeURL(p.Avatar), Country: p.Country,
					Level: p.Games.CS2.Level, Elo: p.Games.CS2.Elo, Verified: p.Verified,
				}
			}()
		}
	}
	wg.Wait()

	complete = !slices.Contains(failed, true)
	out := make([]ProTeam, 0, len(loaded))
	for _, t := range loaded {
		found := t.Players[:0] // фильтруем на месте: оставляем только найденных
		sum := 0
		for _, p := range t.Players {
			if p.Nickname != "" {
				found = append(found, p)
				sum += p.Elo
			}
		}
		if len(found) == 0 {
			continue
		}
		sort.Slice(found, func(a, b int) bool { return found[a].Elo > found[b].Elo })
		t.Players = found
		t.AvgElo = sum / len(found)
		out = append(out, t)
	}
	sort.SliceStable(out, func(a, b int) bool { return out[a].AvgElo > out[b].AvgElo })
	return out, complete
}
