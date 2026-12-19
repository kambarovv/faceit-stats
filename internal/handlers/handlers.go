package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
	"faceit-stats/internal/storage"
)

// FaceitAPI — то, что обработчикам нужно от FACEIT.
// Это интерфейс: подходит любой тип с такими методами. В программе это *faceit.Client,
// а в тестах — «поддельный» клиент, который отвечает заготовленными данными без сети.
type FaceitAPI interface {
	GetPlayer(ctx context.Context, nickname string) (*faceit.Player, error)
	GetStats(ctx context.Context, playerID string) (*faceit.Stats, error)
	GetRecentMatches(ctx context.Context, playerID string, limit int) ([]faceit.Match, error)
	GetMatchStats(ctx context.Context, matchID string) (*faceit.MatchDetail, error)
	SearchPlayers(ctx context.Context, query string, limit int) ([]faceit.PlayerHit, error)
	GetHistory(ctx context.Context, playerID string, limit int) ([]faceit.HistoryMatch, error)
	GetRoom(ctx context.Context, matchID string) (*faceit.Room, error)
	GetRanking(ctx context.Context, region, country string, limit int) ([]faceit.RankedPlayer, error)
	GetYearMatches(ctx context.Context, playerID string, since time.Time) ([]faceit.Match, bool, error)
	GetHistorySince(ctx context.Context, playerID string, since time.Time, limit int) ([]faceit.HistoryMatch, error)
}

// Store — то, что обработчикам нужно от базы. В программе это *storage.Storage.
type Store interface {
	SaveElo(ctx context.Context, playerID, nickname string, elo, level int) error
	History(ctx context.Context, nickname string) ([]storage.EloPoint, error)
	AddTracked(ctx context.Context, playerID, nickname string) error
	AddFriend(ctx context.Context, userID int, playerID, nickname string) error
	ListFriends(ctx context.Context, userID int) ([]storage.Friend, error)
	RemoveFriend(ctx context.Context, userID int, nickname string) (bool, error)
	GetUserByID(ctx context.Context, id int) (storage.User, error)
	IsTracked(ctx context.Context, playerID string) (bool, error)
	CountTracked(ctx context.Context) (int, error)
	Ping(ctx context.Context) error
	EloBaselines(ctx context.Context, playerIDs []string, since time.Time) (map[string]storage.EloBaseline, error)
	SaveInventoryValue(ctx context.Context, steamID string, value float64, items int, viewed bool) error
	InventoryHistory(ctx context.Context, steamID string, since time.Time) ([]storage.InventoryPoint, error)
	LatestInventoryValues(ctx context.Context, steamIDs []string) (map[string]storage.InventoryPoint, error)
	StaleInventories(ctx context.Context, activeSince time.Time, limit int) ([]string, error)
}

type Handler struct {
	client   FaceitAPI
	store    Store
	ranking  rankingCache  // ТОП-100 по регионам (social.go)
	pros     prosCache     // про-команды (pros.go)
	wrapped  wrappedCache  // итоги года (wrapped.go)
	activity activityCache // календарь активности и «ты в прошлом» (activity.go)
	live     liveCache     // виджет для стримеров (live.go)
	proStyle proStyleCache // статистика про для «На какого про ты похож» (prolike.go)

	inv       InventoryAPI   // Steam + Skinport (inventory.go); nil — инвентарь выключен
	inventory inventoryCache // готовые инвентари по Steam ID
}

func New(client FaceitAPI, store Store) *Handler {
	return &Handler{client: client, store: store, ranking: rankingCache{entries: map[string]rankingEntry{}},
		wrapped: wrappedCache{entries: map[string]wrappedEntry{}}, activity: activityCache{entries: map[string]activityEntry{}}, live: liveCache{entries: map[string]liveEntry{}}}
}

type PlayerResponse struct {
	PlayerID string             `json:"player_id"`
	SteamID  string             `json:"-"` // для рейтинга друзей по инвентарю; на сайт не отдаём
	Nickname string             `json:"nickname"`
	Country  string             `json:"country"`
	Avatar   string             `json:"avatar"`     // "" — нет аватарки, фронтенд покажет значок-инкогнито
	URL      string             `json:"faceit_url"` // профиль игрока на FACEIT
	Level    int                `json:"level"`
	Elo      int                `json:"elo"`
	Role     string             `json:"role"`
	Stats    faceit.PlayerStats `json:"stats"`
	Recent   *stats.Form        `json:"recent"` // nil → в JSON будет null
}

// recentLimit — сколько последних матчей берём для формы.
const recentLimit = 20

// ProfileResponse — ответ /api/player/{nick}: всё из PlayerResponse плюс список матчей.
// PlayerResponse «встроен» (embedding): его поля попадают в JSON на тот же уровень,
// как будто объявлены прямо здесь. Матчи нужны только странице профиля, поэтому
// в сравнение и рейтинг друзей они не попадают.
type ProfileResponse struct {
	PlayerResponse
	Matches []faceit.Match    `json:"matches"` // null — не загрузились, [] — матчей нет
	Maps    []faceit.MapStats `json:"maps"`    // по картам за всё время, сначала самые сыгранные
	// RecentMaps — по картам за последние 10 матчей; null, если матчи не загрузились.
	RecentMaps []faceit.MapStats `json:"recent_maps"`
	// Tracked — трекер записывает ELO игрока каждый час (кнопка «Следить за ELO»).
	Tracked bool `json:"tracked"`
	// Card — карточка игрока «как в FIFA» (оценки 30–99), Badges — значки достижений.
	Card   stats.Card    `json:"card"`
	Badges []stats.Badge `json:"badges"`
}

// MapSet — карты одного игрока за два периода (для сравнения).
type MapSet struct {
	All    []faceit.MapStats `json:"all"`
	Recent []faceit.MapStats `json:"recent"` // null, если матчи не загрузились
}

type CompareResponse struct {
	A    PlayerResponse `json:"a"`
	B    PlayerResponse `json:"b"`
	Rows []stats.Row    `json:"rows"`
	// RecentRows — сравнение за последние матчи; null, если у кого-то нет формы.
	RecentRows []stats.Row `json:"recent_rows"`
	Maps       struct {
		A MapSet `json:"a"`
		B MapSet `json:"b"`
	} `json:"maps"`
	// Strength — «игра тянет на N ELO» с учётом уровня соперников (stats.Strength).
	// Recent — по последним матчам (null, если у кого-то нет формы), All — за всё время.
	Strength struct {
		Recent *StrengthPair `json:"recent"`
		All    StrengthPair  `json:"all"`
	} `json:"strength"`
}

type StrengthPair struct {
	A int `json:"a"`
	B int `json:"b"`
}

func (h *Handler) load(ctx context.Context, nickname string) (PlayerResponse, error) {
	resp, err := h.loadProfile(ctx, nickname)
	return resp.PlayerResponse, err
}

// loadProfile — всё для страницы профиля: игрок, форма, матчи (nil, если не загрузились) и карты.
// load берёт отсюда только PlayerResponse.
func (h *Handler) loadProfile(ctx context.Context, nickname string) (ProfileResponse, error) {
	p, err := h.client.GetPlayer(ctx, nickname)
	if err != nil {
		return ProfileResponse{}, err
	}
	raw, err := h.client.GetStats(ctx, p.ID)
	if err != nil {
		return ProfileResponse{}, err
	}
	ps := raw.Summary()

	// Форма за последние матчи — дополнительная информация.
	// Если FACEIT не отдал матчи, профиль всё равно показываем, recent = null.
	// Если матчей CS2 нет вообще — тоже null: нулевая форма только запутает.
	var recent *stats.Form
	matches, err := h.client.GetRecentMatches(ctx, p.ID, recentLimit)
	if err != nil {
		log.Println("recent matches:", err)
	} else if len(matches) > 0 {
		f := stats.RecentForm(matches)
		recent = &f
	}
	var recentMaps []faceit.MapStats // nil → null: матчи не загрузились
	if matches != nil {
		recentMaps = stats.RecentMaps(matches)
	}

	if err := h.store.SaveElo(ctx, p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
		log.Println("save elo:", err)
	}

	allMaps := raw.Maps()
	badges := stats.Badges(ps, p.Games.CS2.Level, recent, matches, allMaps)
	if badges == nil {
		badges = []stats.Badge{} // [] вместо null: сайту проще
	}

	return ProfileResponse{
		PlayerResponse: PlayerResponse{
			PlayerID: p.ID,
			SteamID:  p.SteamID,
			Nickname: p.Nickname,
			Country:  p.Country,
			Avatar:   safeURL(p.Avatar),
			URL:      safeURL(strings.ReplaceAll(p.URL, "{lang}", "ru")),
			Level:    p.Games.CS2.Level,
			Elo:      p.Games.CS2.Elo,
			Role:     stats.MainRole(ps),
			Stats:    ps,
			Recent:   recent,
		},
		Matches:    matches,
		Maps:       allMaps,
		RecentMaps: recentMaps,
		Card:       stats.PlayerCard(ps, recent, p.Games.CS2.Elo),
		Badges:     badges,
	}, nil
}

// GET /api/player/{nick}
func (h *Handler) Player(w http.ResponseWriter, r *http.Request) {
	resp, err := h.loadProfile(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	// Не получилось узнать — показываем кнопку «Следить» (повторное нажатие ничего не сломает).
	if resp.Tracked, err = h.store.IsTracked(r.Context(), resp.PlayerID); err != nil {
		log.Println("is tracked:", err)
	}
	writeJSON(w, http.StatusOK, resp)
}

// matchIDPattern — как выглядит id матча FACEIT ("1-3f2a...-..."). Проверяем, потому что id
// попадает в адрес запроса к FACEIT. regexp.MustCompile один раз при запуске, а не на каждый запрос.
var matchIDPattern = regexp.MustCompile(`^[0-9A-Za-z-]{1,64}$`)

// GET /api/match/{id}
func (h *Handler) Match(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if !matchIDPattern.MatchString(id) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "bad match id"})
		return
	}
	m, err := h.client.GetMatchStats(r.Context(), id)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, m)
}

// GET /api/search?q=aen — подсказки при вводе ника.
// От 3 символов: по 1–2 буквам вариантов тысячи, а запрос к FACEIT всё равно тратится.
func (h *Handler) Search(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if n := utf8.RuneCountInString(q); n < 3 || n > 32 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "q must be 3-32 characters"})
		return
	}
	hits, err := h.client.SearchPlayers(r.Context(), q, 6)
	if err != nil {
		writeError(w, err)
		return
	}
	players := make([]faceit.PlayerHit, 0, len(hits))
	for _, p := range hits {
		p.Avatar = safeURL(p.Avatar)
		players = append(players, p)
	}
	writeJSON(w, http.StatusOK, map[string]any{"players": players})
}

// GET /api/player/{nick}/history
func (h *Handler) History(w http.ResponseWriter, r *http.Request) {
	nick := r.PathValue("nick")
	points, err := h.store.History(r.Context(), nick)
	if err != nil {
		log.Println("history:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "database error"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"nickname": nick,
		"history":  points,
	})
}

// GET /api/compare?a=nick1&b=nick2
func (h *Handler) Compare(w http.ResponseWriter, r *http.Request) {
	a := r.URL.Query().Get("a")
	b := r.URL.Query().Get("b")
	if a == "" || b == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "use ?a=nick1&b=nick2"})
		return
	}

	var wg sync.WaitGroup
	// loadProfile, а не load: сравнению нужны ещё и карты. Матчи всё равно загружаются ради формы.
	var respA, respB ProfileResponse
	var errA, errB error

	wg.Add(2)
	go func() {
		defer wg.Done()
		respA, errA = h.loadProfile(r.Context(), a)
	}()
	go func() {
		defer wg.Done()
		respB, errB = h.loadProfile(r.Context(), b)
	}()
	wg.Wait()

	if errA != nil {
		writeError(w, errA)
		return
	}
	if errB != nil {
		writeError(w, errB)
		return
	}

	resp := CompareResponse{
		A:    respA.PlayerResponse,
		B:    respB.PlayerResponse,
		Rows: stats.Compare(respA.Stats, respB.Stats, respA.Elo, respB.Elo),
	}
	// Сила с учётом лобби: ELO + насколько уверенно игрок играет против своего уровня.
	resp.Strength.All = StrengthPair{
		A: stats.Strength(respA.Elo, respA.Stats.KD, respA.Stats.WinRate, respA.Stats.Matches),
		B: stats.Strength(respB.Elo, respB.Stats.KD, respB.Stats.WinRate, respB.Stats.Matches),
	}
	resp.Maps.A = MapSet{All: respA.Maps, Recent: respA.RecentMaps}
	resp.Maps.B = MapSet{All: respB.Maps, Recent: respB.RecentMaps}
	// Винрейт на картах — тоже с учётом уровня соперников: пересчитываем в лобби сильнейшего.
	ref := max(respA.Elo, respB.Elo)
	for _, set := range []struct {
		maps []faceit.MapStats
		elo  int
	}{{respA.Maps, respA.Elo}, {respA.RecentMaps, respA.Elo}, {respB.Maps, respB.Elo}, {respB.RecentMaps, respB.Elo}} {
		for i := range set.maps {
			adj := stats.InLobbyPercent(set.maps[i].WinRate, set.elo, ref)
			set.maps[i].AdjWinRate = &adj
		}
	}
	if respA.Recent != nil && respB.Recent != nil {
		ra, rb := *respA.Recent, *respB.Recent
		resp.RecentRows = stats.CompareForm(ra, rb, respA.Elo, respB.Elo)
		resp.Strength.Recent = &StrengthPair{
			A: stats.Strength(respA.Elo, ra.KD, ra.WinRate, ra.Matches),
			B: stats.Strength(respB.Elo, rb.KD, rb.WinRate, rb.Matches),
		}
	}
	writeJSON(w, http.StatusOK, resp)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, err error) {
	status := http.StatusBadGateway
	if errors.Is(err, faceit.ErrNotFound) {
		status = http.StatusNotFound
	}
	writeJSON(w, status, map[string]string{"error": err.Error()})
}

// GET /api/health — жив ли сайт (для UptimeRobot). Проверяем и базу: без неё сайт не работает.
// FACEIT не проверяем: если упал он, мы тут ни при чём, и будить тебя ночью незачем.
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := h.store.Ping(ctx); err != nil {
		log.Println("health:", err)
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "db down"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

// maxTracked — сколько всего игроков может отслеживать трекер. Каждый — запрос к FACEIT раз в час,
// поэтому без потолка кто-то мог бы добавить тысячи игроков и упереться в лимит FACEIT API.
const maxTracked = 1000

// POST /api/track/{nick} — только для вошедших (RequireAuth в main.go).
func (h *Handler) Track(w http.ResponseWriter, r *http.Request) {
	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	already, err := h.store.IsTracked(r.Context(), p.ID)
	if err != nil {
		serverError(w, "track", err)
		return
	}
	if !already {
		n, err := h.store.CountTracked(r.Context())
		if err != nil {
			serverError(w, "track", err)
			return
		}
		if n >= maxTracked {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "tracking limit reached"})
			return
		}
	}
	if err := h.store.AddTracked(r.Context(), p.ID, p.Nickname); err != nil {
		log.Println("track:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "database error"})
		return
	}
	if err := h.store.SaveElo(r.Context(), p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
		log.Println("track: save elo:", err)
	}
	writeJSON(w, http.StatusCreated, map[string]string{"tracking": p.Nickname})
}

// safeURL пропускает только https-ссылки: адрес приходит от FACEIT и попадёт в <img src> и <a href>.
// Всё остальное (пусто, http, javascript:...) превращаем в "".
func safeURL(u string) string {
	if strings.HasPrefix(u, "https://") {
		return u
	}
	return ""
}
