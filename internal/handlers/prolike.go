package handlers

import (
	"context"
	"log"
	"net/http"
	"sort"
	"sync"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
)

// «На какого про ты похож»: GET /api/player/{nick}/pro-like
// Берём стиль игрока (stats.StyleSimilarity) и сравниваем с каждым про из раздела «Про».

// proStyleTTL — статистика про за всё время за 6 часов почти не меняется, а собрать её — ~40 запросов к FACEIT.
// Если какие-то про не загрузились, пробуем снова через prosRetry.
const proStyleTTL = 6 * time.Hour

// proLikeTop — сколько самых похожих про показываем.
const proLikeTop = 3

type proStyle struct {
	ProPlayer
	Team  string
	Stats faceit.PlayerStats
}

type proStyleCache struct {
	mu      sync.Mutex
	list    []proStyle
	expires time.Time
}

type ProLike struct {
	ProPlayer
	Team       string             `json:"team"`
	Similarity int                `json:"similarity"` // 0–100%
	Style      map[string]float64 `json:"style"`
}

type ProLikeResponse struct {
	Nickname string             `json:"nickname"`
	Enough   bool               `json:"enough"` // false — мало матчей, стиль ещё не сложился
	Style    map[string]float64 `json:"style"`  // стиль самого игрока
	Pros     []ProLike          `json:"pros"`   // самые похожие, сначала самый похожий
}

func (h *Handler) ProLike(w http.ResponseWriter, r *http.Request) {
	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	raw, err := h.client.GetStats(r.Context(), p.ID)
	if err != nil {
		writeError(w, err)
		return
	}
	me := raw.Summary()
	resp := ProLikeResponse{Nickname: p.Nickname, Style: stats.StyleValues(me), Pros: []ProLike{}}
	if me.Matches < stats.MinStyleMatches {
		writeJSON(w, http.StatusOK, resp)
		return
	}
	resp.Enough = true

	for _, pro := range h.proStyles(r.Context()) {
		if pro.ID == p.ID {
			continue // про сравнивает себя — сам с собой похож на 100%, это неинтересно
		}
		resp.Pros = append(resp.Pros, ProLike{ProPlayer: pro.ProPlayer, Team: pro.Team,
			Similarity: stats.StyleSimilarity(me, pro.Stats), Style: stats.StyleValues(pro.Stats)})
	}
	sort.SliceStable(resp.Pros, func(a, b int) bool { return resp.Pros[a].Similarity > resp.Pros[b].Similarity })
	resp.Pros = resp.Pros[:min(proLikeTop, len(resp.Pros))]
	writeJSON(w, http.StatusOK, resp)
}

// proStyles — статистика всех найденных про (из кэша или заново).
func (h *Handler) proStyles(ctx context.Context) []proStyle {
	h.proStyle.mu.Lock()
	defer h.proStyle.mu.Unlock() // собирает один запрос, остальные ждут его
	if time.Now().Before(h.proStyle.expires) {
		return h.proStyle.list
	}

	// Отдельный контекст: ушедший посетитель не должен оборвать сбор для остальных.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 30*time.Second)
	defer cancel()

	var players []proStyle
	for _, t := range h.cachedPros(ctx) {
		for _, p := range t.Players {
			players = append(players, proStyle{ProPlayer: p, Team: t.Team})
		}
	}
	ok := make([]bool, len(players)) // каждая горутина пишет в свою ячейку — Mutex не нужен
	var wg sync.WaitGroup
	sem := make(chan struct{}, prosParallel) // как в pros.go: не больше 4 запросов к FACEIT сразу
	for i := range players {
		wg.Add(1)
		go func() {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()
			raw, err := h.client.GetStats(ctx, players[i].ID)
			if err != nil {
				log.Printf("pro-like: %s: %v", players[i].Nickname, err)
				return
			}
			players[i].Stats = raw.Summary()
			ok[i] = players[i].Stats.Matches >= stats.MinStyleMatches
		}()
	}
	wg.Wait()

	list := players[:0]
	failed := false
	for i, p := range players {
		if ok[i] {
			list = append(list, p)
		} else {
			failed = true
		}
	}
	ttl := proStyleTTL
	if failed || len(list) == 0 {
		ttl = prosRetry
	}
	h.proStyle.list, h.proStyle.expires = list, time.Now().Add(ttl)
	return list
}
