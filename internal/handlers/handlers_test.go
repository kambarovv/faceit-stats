package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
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

func (f *fakeFaceit) PlayerID(_ context.Context, _ string) (string, error) {
	return "id-1", f.playerErr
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
type fakeStore struct {
	Store
}

func (fakeStore) SaveElo(context.Context, string, string, int, int) error { return nil }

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
		})
	}
}

func TestMatchesHandlerLimit(t *testing.T) {
	tests := []struct {
		query      string
		wantStatus int
	}{
		{"", http.StatusOK},
		{"?limit=10", http.StatusOK},
		{"?limit=0", http.StatusBadRequest},
		{"?limit=51", http.StatusBadRequest},
		{"?limit=abc", http.StatusBadRequest},
	}
	for _, tt := range tests {
		t.Run(tt.query, func(t *testing.T) {
			h := New(&fakeFaceit{matches: []faceit.Match{}}, fakeStore{})
			req := httptest.NewRequest("GET", "/api/player/aeng1/matches"+tt.query, nil)
			req.SetPathValue("nick", "aeng1")
			rec := httptest.NewRecorder()
			h.Matches(rec, req)
			if rec.Code != tt.wantStatus {
				t.Errorf("статус %d, ждали %d", rec.Code, tt.wantStatus)
			}
		})
	}
}
