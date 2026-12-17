package handlers

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"reflect"
	"testing"

	"faceit-stats/internal/faceit"
)

func TestParseTeam(t *testing.T) {
	got := parseTeam(" aeng1, 911,,AENG1 , donk666")
	if want := []string{"aeng1", "911", "donk666"}; !reflect.DeepEqual(got, want) {
		t.Errorf("parseTeam = %v, ждали %v", got, want)
	}
}

func TestTeamsHandler(t *testing.T) {
	tests := []struct {
		name   string
		query  string
		fake   *fakeFaceit
		status int
	}{
		{"две команды", "a=p1,p2,p3&b=q1,q2", &fakeFaceit{}, http.StatusOK},
		{"пустая команда", "a=p1&b=", &fakeFaceit{}, http.StatusBadRequest},
		{"шесть игроков", "a=1,2,3,4,5,6&b=q1", &fakeFaceit{}, http.StatusBadRequest},
		{"игрок не найден", "a=p1&b=q1", &fakeFaceit{playerErr: faceit.ErrNotFound}, http.StatusNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			h := New(tt.fake, fakeStore{})
			rec := httptest.NewRecorder()
			h.Teams(rec, httptest.NewRequest("GET", "/api/teams?"+tt.query, nil))
			if rec.Code != tt.status {
				t.Fatalf("статус %d, ждали %d; тело: %s", rec.Code, tt.status, rec.Body)
			}
			if tt.status == http.StatusNotFound {
				var body map[string]string
				_ = json.Unmarshal(rec.Body.Bytes(), &body)
				if body["nickname"] == "" {
					t.Error("404 без ника — фронтенд не поймёт, какое поле подсветить")
				}
			}
			if tt.status != http.StatusOK {
				return
			}
			var body TeamsResponse
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if len(body.A.Players) != 3 || len(body.B.Players) != 2 {
				t.Errorf("игроков: %d и %d, ждали 3 и 2", len(body.A.Players), len(body.B.Players))
			}
			if body.A.Summary.AvgElo != 1141 || body.WinChance != 50 {
				t.Errorf("средний ELO %d, шанс %v — у одинаковых игроков ждали 1141 и 50", body.A.Summary.AvgElo, body.WinChance)
			}
		})
	}
}
