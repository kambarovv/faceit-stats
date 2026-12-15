package web

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"
)

const testIndex = `<!doctype html>
<html lang="ru">
  <head>
    <!--seo--><title>old</title><!--/seo-->
  </head>
  <body><div id="root"></div><script src="/assets/app.js"></script></body>
</html>`

type fakeFaceit struct{}

func (fakeFaceit) GetPlayer(_ context.Context, nick string) (*faceit.Player, error) {
	if strings.HasPrefix(nick, "nobody") {
		return nil, faceit.ErrNotFound
	}
	p := &faceit.Player{ID: "id-" + nick, Nickname: nick}
	p.Games.CS2.Elo = 2136
	p.Games.CS2.Level = 10
	return p, nil
}

func (fakeFaceit) GetStats(context.Context, string) (*faceit.Stats, error) {
	return &faceit.Stats{Lifetime: map[string]any{"Matches": "100", "Wins": "55", "K/D Ratio": "120"}}, nil
}

type fakeStore struct{}

func (fakeStore) KnownPlayers(context.Context, int) ([]storage.KnownPlayer, error) {
	return []storage.KnownPlayer{{Nickname: "aeng1", Updated: time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)}}, nil
}

func testPages(t *testing.T) *Pages {
	t.Helper()
	path := filepath.Join(t.TempDir(), "index.html") // t.TempDir — папка, которую Go сам удалит после теста
	if err := os.WriteFile(path, []byte(testIndex), 0o600); err != nil {
		t.Fatal(err)
	}
	p, err := New(path, "https://cs2form.com/", fakeFaceit{}, fakeStore{})
	if err != nil {
		t.Fatal(err)
	}
	return p
}

func get(p *Pages, h http.HandlerFunc, path string) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	h(rec, httptest.NewRequest("GET", path, nil))
	return rec
}

func TestPages(t *testing.T) {
	p := testPages(t)
	tests := []struct {
		path     string
		code     int
		contains []string
		absent   []string
	}{
		{"/", 200, []string{"<title>CS2 Form — статистика FACEIT CS2", `hreflang="en" href="https://cs2form.com/en"`}, []string{"old"}},
		{"/en", 200, []string{`<html lang="en">`, "<title>CS2 Form — FACEIT CS2 stats"}, nil},
		{"/player/aeng1", 200, []string{
			"<title>aeng1 — статистика FACEIT CS2, уровень 10, райфлер</title>",
			`<link rel="canonical" href="https://cs2form.com/player/aeng1" />`,
			"<h1>aeng1</h1>", "2136 ELO", `<script src="/assets/app.js">`,
		}, nil},
		{"/en/player/aeng1", 200, []string{"level 10, rifler", `href="https://cs2form.com/en/player/aeng1"`}, nil},
		{"/player/nobody", 404, []string{`<meta name="robots" content="noindex" />`}, nil},
		{"/compare/aeng1-vs-911", 200, []string{"<title>aeng1 vs 911 — сравнение статистики FACEIT CS2</title>", "<h1>aeng1 против 911</h1>"}, nil},
		{"/compare/aeng1", 404, nil, nil},
		{"/top/eu", 200, []string{"<title>ТОП-100 игроков FACEIT CS2 — Европа</title>"}, nil},
		{"/en/top/sea", 200, []string{"Southeast Asia"}, nil},
		{"/top/mars", 404, nil, nil},
		{"/wrapped/aeng1", 200, []string{"Итоги ", " года в CS2 — aeng1</title>"}, nil},
		{"/en/wrapped/aeng1", 200, []string{"aeng1&#39;s ", " in CS2 — Wrapped"}, nil},
		{"/wrapped/nobody", 404, nil, nil},
		{"/wrapped", 200, []string{"Итоги года в CS2"}, nil},
		{"/picker", 200, []string{"Пик карт FACEIT"}, nil},
		{"/settings", 200, []string{`content="noindex"`}, []string{"canonical"}},
		{"/nope/nope", 404, nil, nil},
		{"/en/en/player/x", 404, nil, nil},
	}
	for _, tt := range tests {
		rec := get(p, p.Serve, tt.path)
		body := rec.Body.String()
		if rec.Code != tt.code {
			t.Errorf("%s: код %d, ждали %d", tt.path, rec.Code, tt.code)
		}
		for _, s := range tt.contains {
			if !strings.Contains(body, s) {
				t.Errorf("%s: нет %q", tt.path, s)
			}
		}
		for _, s := range tt.absent {
			if strings.Contains(body, s) {
				t.Errorf("%s: лишнее %q", tt.path, s)
			}
		}
	}
}

// Ник из адреса попадает в HTML — html/template обязан его экранировать.
func TestPagesEscapeNick(t *testing.T) {
	p := testPages(t)
	// %22 = ", %3C = <, %3E = >. Слэша в нике нет — иначе адрес разобьётся и страница будет 404.
	rec := get(p, p.Serve, "/player/x%22%3E%3Cimg%20src=x%20onerror=alert(1)%3E")
	body := rec.Body.String()
	if rec.Code != http.StatusOK || !strings.Contains(body, "&lt;img") {
		t.Fatalf("ник не дошёл до страницы — тест ничего не проверяет: %d\n%s", rec.Code, body)
	}
	if strings.Contains(body, "<img") || strings.Contains(body, `x"><`) {
		t.Fatalf("ник не экранирован:\n%s", body)
	}
}

func TestGuidesRedirectAndSitemap(t *testing.T) {
	p := testPages(t)
	if rec := get(p, p.Serve, "/en/guides/rol-v-cs2"); rec.Code != http.StatusMovedPermanently || rec.Header().Get("Location") != "/guides/rol-v-cs2" {
		t.Errorf("/en/guides: %d %q", rec.Code, rec.Header().Get("Location"))
	}
	if len(guides) < 3 {
		t.Fatalf("статей загружено %d, ждали 3", len(guides))
	}
	for slug := range guides {
		body := get(p, p.Serve, "/guides/"+slug).Body.String()
		if !strings.Contains(body, "<article>") || strings.Contains(body, `hreflang="en"`) {
			t.Errorf("статья %s: нет текста или есть ссылка на английскую версию", slug)
		}
	}
	sm := get(p, p.Sitemap, "/sitemap.xml").Body.String()
	for _, s := range []string{"<loc>https://cs2form.com/player/aeng1</loc>", "<loc>https://cs2form.com/en/player/aeng1</loc>", "<lastmod>2026-12-01</lastmod>", "/guides/rol-v-cs2"} {
		if !strings.Contains(sm, s) {
			t.Errorf("sitemap: нет %q", s)
		}
	}
	if r := get(p, p.Robots, "/robots.txt").Body.String(); !strings.Contains(r, "Sitemap: https://cs2form.com/sitemap.xml") {
		t.Errorf("robots: %s", r)
	}
}

func TestSplitLang(t *testing.T) {
	tests := map[string][2]string{
		"/":            {"ru", "/"},
		"/en":          {"en", "/"},
		"/en/":         {"en", "/"},
		"/en/player/x": {"en", "/player/x"},
		"/english":     {"ru", "/english"},
		"/en/en":       {"", "/en/en"},
	}
	for in, want := range tests {
		if lang, rest := splitLang(in); lang != want[0] || rest != want[1] {
			t.Errorf("splitLang(%q) = %q %q, want %q %q", in, lang, rest, want[0], want[1])
		}
	}
}
