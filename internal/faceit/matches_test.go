package faceit

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

// fakeFaceit поднимает локальный HTTP-сервер вместо FACEIT и считает обращения к нему.
// httptest.NewServer запускает настоящий сервер на случайном порту — сеть не нужна.
func fakeFaceit(t *testing.T, delay time.Duration, status int) (*Client, *atomic.Int32) {
	t.Helper()
	var calls atomic.Int32 // счётчик, который безопасно увеличивать из разных горутин
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		time.Sleep(delay)
		if status != http.StatusOK {
			w.WriteHeader(status)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/players/") {
			fmt.Fprint(w, `{"items":[{"stats":{"Match Id":"m1","Map":"de_mirage","Result":"1",
				"Score":"9 / 13","Final Score":"13","Kills":"20","Deaths":"10"}}]}`)
			return
		}
		fmt.Fprint(w, `{"player_id":"id-1","nickname":"aeng1"}`) // GET /players?nickname=
	}))
	t.Cleanup(srv.Close) // сервер остановится, когда тест закончится

	c := NewClient("test-key")
	c.base = srv.URL
	return c, &calls
}

func TestRecentMatchesCache(t *testing.T) {
	c, calls := fakeFaceit(t, 0, http.StatusOK)
	ctx := context.Background()

	m, err := c.GetRecentMatches(ctx, "id-1", 20)
	if err != nil || len(m) != 1 || m[0].Score != "13 / 9" || !m[0].Result {
		t.Fatalf("первый запрос: %+v, %v", m, err)
	}
	if _, err := c.GetRecentMatches(ctx, "id-1", 20); err != nil {
		t.Fatal(err)
	}
	if got := calls.Load(); got != 1 {
		t.Fatalf("второй запрос должен прийти из кэша: обращений к FACEIT %d, ждали 1", got)
	}

	// Делаем запись просроченной — следующий запрос снова идёт в FACEIT.
	c.matchCache["id-1:20"] = cachedMatches{matches: m, expires: time.Now().Add(-time.Second)}
	if _, err := c.GetRecentMatches(ctx, "id-1", 20); err != nil {
		t.Fatal(err)
	}
	if got := calls.Load(); got != 2 {
		t.Fatalf("после устаревания: обращений %d, ждали 2", got)
	}
}

func TestRecentMatchesErrorNotCached(t *testing.T) {
	c, calls := fakeFaceit(t, 0, http.StatusServiceUnavailable)
	ctx := context.Background()
	for range 2 {
		if _, err := c.GetRecentMatches(ctx, "id-1", 20); err == nil {
			t.Fatal("ждали ошибку")
		}
	}
	if got := calls.Load(); got != 2 {
		t.Fatalf("ошибки не должны кэшироваться: обращений %d, ждали 2", got)
	}
}

func TestRecentMatchesConcurrentMiss(t *testing.T) {
	// FACEIT «думает» 100 мс, за это время 10 горутин просят одно и то же.
	c, calls := fakeFaceit(t, 100*time.Millisecond, http.StatusOK)

	var wg sync.WaitGroup
	errs := make([]error, 10)
	for i := range 10 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, errs[i] = c.GetRecentMatches(context.Background(), "id-1", 20)
		}()
	}
	wg.Wait()

	for _, err := range errs {
		if err != nil {
			t.Fatal(err)
		}
	}
	if got := calls.Load(); got != 1 {
		t.Fatalf("одновременные промахи должны дать один запрос: обращений %d", got)
	}
}

func TestPlayerIDCache(t *testing.T) {
	c, calls := fakeFaceit(t, 0, http.StatusOK)
	ctx := context.Background()
	for range 3 {
		id, err := c.PlayerID(ctx, "aeng1")
		if err != nil || id != "id-1" {
			t.Fatalf("PlayerID = %q, %v", id, err)
		}
	}
	if got := calls.Load(); got != 1 {
		t.Fatalf("id должен браться из кэша: обращений %d, ждали 1", got)
	}
}

func TestOurScore(t *testing.T) {
	tests := []struct{ score, ours, want string }{
		{"13 / 9", "13", "13 / 9"},
		{"8 / 13", "13", "13 / 8"}, // наша команда была второй
		{"10 / 13", "10", "10 / 13"},
		{"", "13", ""},
	}
	for _, tt := range tests {
		if got := ourScore(tt.score, tt.ours); got != tt.want {
			t.Errorf("ourScore(%q, %q) = %q, want %q", tt.score, tt.ours, got, tt.want)
		}
	}
}
