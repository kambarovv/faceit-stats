package web

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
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
		{"/", 200, []string{`<html lang="en">`, "<title>CS2 Form — FACEIT CS2 stats",
			`hreflang="ru" href="https://cs2form.com/ru"`, `hreflang="pt-BR" href="https://cs2form.com/pt"`,
			`hreflang="x-default" href="https://cs2form.com/"`}, []string{"old"}},
		{"/ru", 200, []string{`<html lang="ru">`, "<title>CS2 Form — статистика FACEIT CS2", `<link rel="canonical" href="https://cs2form.com/ru" />`}, nil},
		{"/pt", 200, []string{`<html lang="pt-BR">`, `content="pt_BR"`}, nil},
		{"/player/aeng1", 200, []string{
			"level 10, rifler",
			`<link rel="canonical" href="https://cs2form.com/player/aeng1" />`,
			`hreflang="de" href="https://cs2form.com/de/player/aeng1"`,
			"<h1>aeng1</h1>", "2136 ELO", `<script src="/assets/app.js">`,
		}, nil},
		{"/ru/player/aeng1", 200, []string{"<title>aeng1 — статистика FACEIT CS2, уровень 10, райфлер</title>",
			`<link rel="canonical" href="https://cs2form.com/ru/player/aeng1" />`}, nil},
		{"/player/nobody", 404, []string{`<meta name="robots" content="noindex" />`}, nil},
		{"/ru/compare/aeng1-vs-911", 200, []string{"<title>aeng1 vs 911 — сравнение статистики FACEIT CS2</title>", "<h1>aeng1 против 911</h1>"}, nil},
		{"/compare/aeng1", 404, nil, nil},
		{"/ru/top/eu", 200, []string{"<title>ТОП-100 игроков FACEIT CS2 — Европа</title>"}, nil},
		{"/top/sea", 200, []string{"Southeast Asia"}, nil},
		{"/top/mars", 404, nil, nil},
		{"/ru/wrapped/aeng1", 200, []string{"Итоги ", " года в CS2 — aeng1</title>"}, nil},
		{"/wrapped/aeng1", 200, []string{"aeng1&#39;s ", " in CS2 — Wrapped"}, nil},
		{"/wrapped/nobody", 404, nil, nil},
		{"/ru/wrapped", 200, []string{"Итоги года в CS2"}, nil},
		{"/ru/picker", 200, []string{"Пик карт FACEIT"}, nil},
		{"/settings", 200, []string{`content="noindex"`}, []string{"canonical"}},
		{"/nope/nope", 404, nil, nil},
		{"/ru/de/player/x", 404, nil, nil},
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
	// старые английские адреса /en/... переехали на адреса без приставки
	for from, to := range map[string]string{"/en": "/", "/en/player/aeng1": "/player/aeng1", "/en/guides/rol-v-cs2": "/guides/rol-v-cs2"} {
		if rec := get(p, p.Serve, from); rec.Code != http.StatusMovedPermanently || rec.Header().Get("Location") != to {
			t.Errorf("%s: %d %q, ждали 301 на %s", from, rec.Code, rec.Header().Get("Location"), to)
		}
	}
	if len(guides) < 3 {
		t.Fatalf("статей загружено %d, ждали 3", len(guides))
	}
	// статья открывается на любом языке интерфейса, но canonical — адрес на языке самой статьи;
	// у статьи с парой (ru ↔ en) есть hreflang на обе версии
	for slug, g := range guides {
		prefix := ""
		if g.Lang == "ru" {
			prefix = "/ru"
		}
		canonical := `<link rel="canonical" href="https://cs2form.com` + prefix + `/guides/` + slug + `" />`
		for _, ui := range []string{"", "/ru", "/de"} {
			body := get(p, p.Serve, ui+"/guides/"+slug).Body.String()
			if !strings.Contains(body, "<article") || !strings.Contains(body, canonical) {
				t.Errorf("статья %s%s: нет текста или не тот canonical", ui, slug)
			}
			if hasPair := g.Pair != ""; hasPair != strings.Contains(body, "hreflang") {
				t.Errorf("статья %s%s: пара %q, а hreflang в странице: %v", ui, slug, g.Pair, !hasPair)
			}
		}
	}
	// пары взаимные: ru-статья ссылается на en-статью и наоборот
	for slug, g := range guides {
		other, ok := guides[g.Pair]
		if g.Pair != "" && (!ok || other.Pair != slug || other.Lang == g.Lang) {
			t.Errorf("пара %s ↔ %s не взаимная", slug, g.Pair)
		}
	}
	sm := get(p, p.Sitemap, "/sitemap.xml").Body.String()
	for _, s := range []string{"<loc>https://cs2form.com/player/aeng1</loc>", "<loc>https://cs2form.com/ru/player/aeng1</loc>", "<loc>https://cs2form.com/tr/player/aeng1</loc>", "<lastmod>2026-12-01</lastmod>", "<loc>https://cs2form.com/ru/guides/rol-v-cs2</loc>", "<loc>https://cs2form.com/guides/cs2-roles-explained</loc>"} {
		if !strings.Contains(sm, s) {
			t.Errorf("sitemap: нет %q", s)
		}
	}
	if r := get(p, p.Robots, "/robots.txt").Body.String(); !strings.Contains(r, "Sitemap: https://cs2form.com/sitemap.xml") || !strings.Contains(r, "Disallow: /uz/settings") {
		t.Errorf("robots: %s", r)
	}
}

func TestSplitLang(t *testing.T) {
	tests := map[string][2]string{
		"/":            {"en", "/"},
		"/player/x":    {"en", "/player/x"},
		"/ru":          {"ru", "/"},
		"/ru/":         {"ru", "/"},
		"/pt/player/x": {"pt", "/player/x"},
		"/russian":     {"en", "/russian"},
		"/ru/de":       {"", "/ru/de"},
	}
	for in, want := range tests {
		if lang, rest := splitLang(in); lang != want[0] || rest != want[1] {
			t.Errorf("splitLang(%q) = %q %q, want %q %q", in, lang, rest, want[0], want[1])
		}
	}
}

// У каждого языка заполнены все SEO-тексты и есть те же страницы, что у английского.
func TestTextsComplete(t *testing.T) {
	for _, lang := range langs {
		v := reflect.ValueOf(texts[lang])
		for i := range v.NumField() {
			f := v.Field(i)
			if (f.Kind() == reflect.String && f.String() == "") || (f.Kind() == reflect.Map && f.Len() != reflect.ValueOf(texts["en"]).Field(i).Len()) {
				t.Errorf("%s: не заполнено %s", lang, v.Type().Field(i).Name)
			}
		}
		for name, en := range staticPages["en"] {
			pg, ok := staticPages[lang][name]
			if !ok || pg.Title == "" || pg.Description == "" || pg.NoIndex != en.NoIndex {
				t.Errorf("%s: нет страницы %s (или NoIndex не как у английской)", lang, name)
			}
		}
		if _, ok := ogLocale[lang]; !ok {
			t.Errorf("%s: нет og:locale", lang)
		}
	}
}
