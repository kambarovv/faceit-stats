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

	"faceit-stats/internal/faceit"
)

// fakeFaceit — поддельный FACEIT: отвечает тем, что положили в поля.
// Он подходит под интерфейс FaceitAPI, потому что у него есть все нужные методы.
type fakeFaceit struct {
	playerErr  error
	statsErr   error
	matches    []faceit.Match
	matchesErr error
}

func (f *fakeFaceit) GetPlayer(_ context.Context, nick string) (*faceit.Player, error) {
	if f.playerErr != nil {
		return nil, f.playerErr
	}
	p := &faceit.Player{ID: "id-1", Nickname: nick}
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
