package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"
)

// fakeFaceit — поддельный FACEIT: отвечает тем, что положили в поля.
// Он подходит под интерфейс FaceitAPI, потому что у него есть все нужные методы.
type fakeFaceit struct {
	playerErr  error
	statsErr   error
	matches    []faceit.Match
	matchesErr error

	verified     bool // GetPlayer отдаёт аккаунт с галочкой FACEIT
	history      []faceit.HistoryMatch
	room         *faceit.Room
	rankingCalls int
	steamID      string // Steam ID в профиле (для инвентаря)
}

func (f *fakeFaceit) GetPlayer(_ context.Context, nick string) (*faceit.Player, error) {
	if f.playerErr != nil {
		return nil, f.playerErr
	}
	p := &faceit.Player{ID: "id-" + nick, Nickname: nick, Verified: f.verified, SteamID: f.steamID}
	p.Games.CS2.Elo = 1141
	return p, nil
}

func (f *fakeFaceit) GetStats(_ context.Context, _ string) (*faceit.Stats, error) {
	if f.statsErr != nil {
		return nil, f.statsErr
	}
	return &faceit.Stats{Lifetime: map[string]any{"Matches": "100", "Average K/D Ratio": "1.2"}}, nil
}

func (f *fakeFaceit) GetRecentMatches(_ context.Context, _ string, _ int) ([]faceit.Match, error) {
	return f.matches, f.matchesErr
}

// fakeStore — поддельная база. Встроенный интерфейс Store «закрывает» все методы,
// которые мы не переопределили (если тест их вызовет — будет panic, и мы это заметим).
// Здесь нужен только SaveElo.
func (f *fakeFaceit) GetMatchStats(_ context.Context, id string) (*faceit.MatchDetail, error) {
	return &faceit.MatchDetail{ID: id}, nil
}

func (f *fakeFaceit) SearchPlayers(_ context.Context, q string, _ int) ([]faceit.PlayerHit, error) {
	return []faceit.PlayerHit{{Nickname: q + "1", Avatar: "javascript:alert(1)"}}, nil
}

type fakeStore struct {
	Store
}

func (fakeStore) SaveElo(context.Context, string, string, int, int) error { return nil }
func (fakeStore) IsTracked(context.Context, string) (bool, error)         { return false, nil }
func (fakeStore) History(context.Context, string) ([]storage.EloPoint, error) {
	return []storage.EloPoint{{Elo: 1500, RecordedAt: time.Now().AddDate(0, 0, -45)}}, nil
}
func (fakeStore) SaveInventoryValue(context.Context, string, float64, int, bool) error { return nil }
func (fakeStore) InventoryHistory(context.Context, string, time.Time) ([]storage.InventoryPoint, error) {
	return []storage.InventoryPoint{}, nil
}

func TestPlayerHandler(t *testing.T) {
	twoMatches := []faceit.Match{
		{Result: true, Kills: 20, Deaths: 10, ADR: 90},
		{Result: false, Kills: 10, Deaths: 10, ADR: 70},
	}

	tests := []struct {
		name        string
		fake        *fakeFaceit
		wantStatus  int
		wantRecent  bool // ждём ли непустой recent
		wantMatches int  // -1 — ждём matches = null
	}{
		{"обычный профиль", &fakeFaceit{matches: twoMatches}, http.StatusOK, true, 2},
		{"матчи не загрузились", &fakeFaceit{matchesErr: errors.New("timeout")}, http.StatusOK, false, -1},
		{"матчей нет", &fakeFaceit{matches: []faceit.Match{}}, http.StatusOK, false, 0},
		{"игрок не найден", &fakeFaceit{playerErr: faceit.ErrNotFound}, http.StatusNotFound, false, -1},
		{"FACEIT упал", &fakeFaceit{statsErr: errors.New("status 500")}, http.StatusBadGateway, false, -1},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			h := New(tt.fake, fakeStore{})

			// httptest.NewRecorder «записывает» ответ обработчика — сервер запускать не нужно.
			req := httptest.NewRequest("GET", "/api/player/aeng1", nil)
			req.SetPathValue("nick", "aeng1")
			rec := httptest.NewRecorder()
			h.Player(rec, req)

			if rec.Code != tt.wantStatus {
				t.Fatalf("статус %d, ждали %d; тело: %s", rec.Code, tt.wantStatus, rec.Body)
			}
			if tt.wantStatus != http.StatusOK {
				return
			}

			var body struct {
				Elo     int              `json:"elo"`
				Recent  *json.RawMessage `json:"recent"`
				Matches []faceit.Match   `json:"matches"`
				// RecentMaps — null, когда матчи не загрузились, иначе список (может быть пустым).
				RecentMaps []faceit.MapStats `json:"recent_maps"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if body.Elo != 1141 {
				t.Errorf("elo = %d, ждали 1141", body.Elo)
			}
			if gotRecent := body.Recent != nil; gotRecent != tt.wantRecent {
				t.Errorf("recent есть = %v, ждали %v", gotRecent, tt.wantRecent)
			}
			if tt.wantMatches == -1 {
				if body.Matches != nil {
					t.Errorf("matches = %v, ждали null", body.Matches)
				}
			} else if len(body.Matches) != tt.wantMatches || body.Matches == nil {
				t.Errorf("matches: %d шт., ждали %d", len(body.Matches), tt.wantMatches)
			}
			if wantNull := tt.wantMatches == -1; (body.RecentMaps == nil) != wantNull {
				t.Errorf("recent_maps = %v, ждали null = %v", body.RecentMaps, wantNull)
			}
		})
	}
}

func TestCompareHandlerMaps(t *testing.T) {
	matches := []faceit.Match{{Map: "de_mirage", Result: true, Kills: 20, Deaths: 10}}
	h := New(&fakeFaceit{matches: matches}, fakeStore{})
	req := httptest.NewRequest("GET", "/api/compare?a=aeng1&b=911", nil)
	rec := httptest.NewRecorder()
	h.Compare(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("статус %d; тело: %s", rec.Code, rec.Body)
	}

	var body struct {
		Maps struct {
			A MapSet `json:"a"`
			B MapSet `json:"b"`
		} `json:"maps"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	for side, set := range map[string]MapSet{"a": body.Maps.A, "b": body.Maps.B} {
		if len(set.Recent) != 1 || set.Recent[0].Map != "Mirage" || set.Recent[0].WinRate != 100 {
			t.Errorf("maps.%s.recent = %+v, ждали Mirage 100%%", side, set.Recent)
		}
	}
}

func TestMatchHandlerID(t *testing.T) {
	tests := []struct {
		id         string
		wantStatus int
	}{
		{"1-3f2a9c1e-aaaa-bbbb-cccc-0123456789ab", http.StatusOK},
		{"../players", http.StatusBadRequest}, // попытка выйти из /matches/ в другой путь FACEIT
		{"abc?x=1", http.StatusBadRequest},
		{"", http.StatusBadRequest},
	}
	for _, tt := range tests {
		t.Run(tt.id, func(t *testing.T) {
			h := New(&fakeFaceit{}, fakeStore{})
			req := httptest.NewRequest("GET", "/api/match/x", nil)
			req.SetPathValue("id", tt.id)
			rec := httptest.NewRecorder()
			h.Match(rec, req)
			if rec.Code != tt.wantStatus {
				t.Errorf("статус %d, ждали %d", rec.Code, tt.wantStatus)
			}
		})
	}
}

func TestSafeURL(t *testing.T) {
	tests := map[string]string{
		"https://cdn.faceit.com/a.jpg": "https://cdn.faceit.com/a.jpg",
		"http://cdn.faceit.com/a.jpg":  "",
		"javascript:alert(1)":          "",
		"":                             "",
	}
	for in, want := range tests {
		if got := safeURL(in); got != want {
			t.Errorf("safeURL(%q) = %q, ждали %q", in, got, want)
		}
	}
}

func TestSearchHandler(t *testing.T) {
	tests := []struct {
		q          string
		wantStatus int
	}{
		{"aen", http.StatusOK},
		{"ae", http.StatusBadRequest},  // меньше 3 символов
		{"   ", http.StatusBadRequest}, // одни пробелы
		{"абв", http.StatusOK},         // 3 буквы кириллицей — это 3 символа, хотя 6 байт
	}
	for _, tt := range tests {
		t.Run(tt.q, func(t *testing.T) {
			h := New(&fakeFaceit{}, fakeStore{})
			req := httptest.NewRequest("GET", "/api/search?q="+url.QueryEscape(tt.q), nil)
			rec := httptest.NewRecorder()
			h.Search(rec, req)
			if rec.Code != tt.wantStatus {
				t.Fatalf("статус %d, ждали %d", rec.Code, tt.wantStatus)
			}
			if tt.wantStatus == http.StatusOK && strings.Contains(rec.Body.String(), "javascript:") {
				t.Errorf("небезопасная ссылка на аватарку прошла: %s", rec.Body)
			}
		})
	}
}

// trackStore — поддельная база для «Следить за ELO»: сколько уже отслеживается и добавили ли.
type trackStore struct {
	fakeStore
	count   int
	already bool
	added   *bool
}

func (s trackStore) IsTracked(context.Context, string) (bool, error) { return s.already, nil }
func (s trackStore) CountTracked(context.Context) (int, error)       { return s.count, nil }
func (s trackStore) AddTracked(context.Context, string, string) error {
	*s.added = true
	return nil
}

func TestTrackLimit(t *testing.T) {
	tests := []struct {
		name      string
		count     int
		already   bool
		wantCode  int
		wantAdded bool
	}{
		{"есть место", 10, false, http.StatusCreated, true},
		{"потолок", maxTracked, false, http.StatusServiceUnavailable, false},
		{"уже отслеживается — потолок не мешает", maxTracked, true, http.StatusCreated, true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			added := false
			h := New(&fakeFaceit{}, trackStore{count: tt.count, already: tt.already, added: &added})
			req := httptest.NewRequest("POST", "/api/track/aeng1", nil)
			req.SetPathValue("nick", "aeng1")
			rec := httptest.NewRecorder()
			h.Track(rec, req)
			if rec.Code != tt.wantCode || added != tt.wantAdded {
				t.Fatalf("code %d added %v, want %d %v", rec.Code, added, tt.wantCode, tt.wantAdded)
			}
		})
	}
}

func (f *fakeFaceit) GetHistory(context.Context, string, int) ([]faceit.HistoryMatch, error) {
	return f.history, nil
}

func (f *fakeFaceit) GetRoom(_ context.Context, id string) (*faceit.Room, error) {
	if f.room == nil {
		return nil, faceit.ErrNotFound
	}
	return f.room, nil
}

func (f *fakeFaceit) GetRanking(context.Context, string, string, int) ([]faceit.RankedPlayer, error) {
	f.rankingCalls++
	return []faceit.RankedPlayer{{Position: 1, Nickname: "top1", Elo: 4000}}, nil
}

func TestPickerHandler(t *testing.T) {
	team := func(prefix string) faceit.RoomTeam {
		var ps []faceit.TeamPlayer
		for i := 0; i < 5; i++ {
			ps = append(ps, faceit.TeamPlayer{ID: prefix + string(rune('0'+i)), Nickname: prefix, Avatar: "http://bad"})
		}
		return faceit.RoomTeam{Name: "team_" + prefix, Players: ps}
	}
	fake := &fakeFaceit{room: &faceit.Room{ID: "1-x", Teams: map[string]faceit.RoomTeam{"faction1": team("a"), "faction2": team("b")},
		Maps: []faceit.RoomMap{{ID: "de_mirage", Name: "Mirage"}, {ID: "de_nuke", Name: "Nuke"}, {ID: "de_anubis", Name: "Anubis"}}}}
	h := New(fake, fakeStore{})

	tests := []struct {
		match string
		code  int
	}{
		{"https://www.faceit.com/ru/cs2/room/1-0b3c5f2a-1111-2222-3333-444455556666/scoreboard", 200},
		{"1-0b3c5f2a-1111-2222-3333-444455556666", 200},
		{"https://evil.test/../matches", 400},
		{"", 400},
	}
	for _, tt := range tests {
		rec := httptest.NewRecorder()
		h.Picker(rec, httptest.NewRequest("GET", "/api/picker?match="+url.QueryEscape(tt.match), nil))
		if rec.Code != tt.code {
			t.Errorf("%q: %d, ждали %d", tt.match, rec.Code, tt.code)
		}
		if tt.code == 200 {
			var out PickerResponse
			json.Unmarshal(rec.Body.Bytes(), &out)
			if len(out.A.Players) != 5 || out.A.Players[0].Avatar != "" || len(out.Maps) != 3 || !out.MatchPool {
				t.Errorf("ответ: %+v", out)
			}
		}
	}
}

func TestTopHandlerCacheAndValidation(t *testing.T) {
	fake := &fakeFaceit{}
	h := New(fake, fakeStore{})
	for _, q := range []string{"region=eu", "region=EU", "region=eu&country=uz", "region=eu&country=uz"} {
		rec := httptest.NewRecorder()
		h.Top(rec, httptest.NewRequest("GET", "/api/top?"+q, nil))
		if rec.Code != 200 {
			t.Fatalf("%s: %d", q, rec.Code)
		}
	}
	if fake.rankingCalls != 2 { // EU и EU+uz; повторы — из кэша
		t.Errorf("запросов к FACEIT %d, ждали 2", fake.rankingCalls)
	}
	for _, q := range []string{"region=XX", "region=eu&country=uzb", "region=eu&country=../x"} {
		rec := httptest.NewRecorder()
		h.Top(rec, httptest.NewRequest("GET", "/api/top?"+q, nil))
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s: %d, ждали 400", q, rec.Code)
		}
	}
}

func TestProsOnlyVerified(t *testing.T) {
	if len(proTeams) == 0 {
		t.Fatal("pros.json пустой")
	}
	for _, verified := range []bool{true, false} {
		h := New(&fakeFaceit{verified: verified}, fakeStore{})
		rec := httptest.NewRecorder()
		h.Pros(rec, httptest.NewRequest("GET", "/api/pros", nil))
		var out struct{ Teams []ProTeam }
		json.Unmarshal(rec.Body.Bytes(), &out)
		if verified && (len(out.Teams) != len(proTeams) || out.Teams[0].AvgElo != 1141) {
			t.Errorf("подтверждённые: %d команд, ждали %d: %+v", len(out.Teams), len(proTeams), out.Teams)
		}
		if !verified && len(out.Teams) != 0 {
			t.Errorf("неподтверждённые аккаунты показаны: %+v", out.Teams)
		}
	}
}

func (f *fakeFaceit) GetYearMatches(context.Context, string, time.Time) ([]faceit.Match, bool, error) {
	return f.matches, false, f.matchesErr
}

func (f *fakeFaceit) GetHistorySince(context.Context, string, time.Time, int) ([]faceit.HistoryMatch, error) {
	return f.history, nil
}

func TestWrappedHandler(t *testing.T) {
	now := time.Now()
	fake := &fakeFaceit{matches: []faceit.Match{
		{Result: true, Kills: 30, Deaths: 10, KD: 3, PlayedAt: now},
		{Result: false, Kills: 10, Deaths: 20, KD: 0.5, PlayedAt: now},
	}}
	h := New(fake, fakeStore{})
	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/api/player/aeng1/wrapped?tz=300", nil)
	req.SetPathValue("nick", "aeng1")
	h.Wrapped(rec, req)
	var out WrappedResponse
	json.Unmarshal(rec.Body.Bytes(), &out)
	if rec.Code != 200 || out.Matches != 2 || out.Wins != 1 || out.BestMatch == nil || out.BestMatch.Kills != 30 || out.Year != now.Year() {
		t.Fatalf("%d %+v", rec.Code, out)
	}
	// второй запрос — из кэша: даже если FACEIT «сломался», ответ тот же
	fake.matchesErr = errors.New("down")
	rec = httptest.NewRecorder()
	h.Wrapped(rec, req)
	if rec.Code != 200 {
		t.Errorf("повторный запрос не из кэша: %d", rec.Code)
	}
}

func TestActivityHandler(t *testing.T) {
	now := time.Now()
	// 10 матчей сегодня (8 побед) и 10 матчей ~40 дней назад (все поражения)
	var matches []faceit.Match
	for i := range 10 {
		matches = append(matches, faceit.Match{Result: i < 8, KD: 1.5, PlayedAt: now.Add(-time.Duration(i) * time.Minute)})
	}
	for i := range 10 {
		matches = append(matches, faceit.Match{Result: false, KD: 0.8, PlayedAt: now.AddDate(0, 0, -40).Add(-time.Duration(i) * time.Minute)})
	}
	h := New(&fakeFaceit{matches: matches}, fakeStore{})
	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/api/player/aeng1/activity?tz=0", nil)
	req.SetPathValue("nick", "aeng1")
	h.Activity(rec, req)
	var out ActivityResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil || rec.Code != 200 {
		t.Fatalf("%d %s", rec.Code, rec.Body.String())
	}
	if len(out.Days) == 0 || out.Days[len(out.Days)-1].Wins == 0 {
		t.Errorf("days = %+v", out.Days)
	}
	if out.Now == nil || out.Now.Matches != 20 {
		t.Errorf("now = %+v, want 20 matches", out.Now)
	}
	// месяц назад были только поражения; 3 и 6 месяцев назад матчей нет — их не отдаём
	if len(out.Past) != 1 || out.Past[0].Months != 1 || out.Past[0].Form.WinRate != 0 || out.Past[0].Elo != 1500 {
		t.Errorf("past = %+v", out.Past)
	}
}
