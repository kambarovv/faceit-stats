// Package web отдаёт HTML-страницы сайта для поисковиков и ссылок в мессенджерах.
//
// Сайт — одностраничное React-приложение: в index.html почти ничего нет, данные приходят из /api.
// Поисковик (особенно Яндекс) и превью ссылок в Telegram JavaScript не выполняют и видят пустую страницу.
// Поэтому для каждого адреса (/player/aeng1, /compare/a-vs-b, /guides/...) Go-сервер берёт собранный
// index.html и вставляет в него заголовок, описание, превью и короткий текст страницы.
// Потом загружается React и рисует страницу как обычно (текст внутри #root он заменяет своим).
package web

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"html/template"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"
	"faceit-stats/internal/storage"
)

// FaceitAPI и Store — что страницам нужно от FACEIT и базы (в тестах — подделки).
type FaceitAPI interface {
	GetPlayer(ctx context.Context, nickname string) (*faceit.Player, error)
	GetStats(ctx context.Context, playerID string) (*faceit.Stats, error)
}

type Store interface {
	KnownPlayers(ctx context.Context, limit int) ([]storage.KnownPlayer, error)
}

// Маркеры в web/index.html: между ними Go подставляет свои теги, а <div id="root"></div> — с текстом.
const (
	seoStart = "<!--seo-->"
	seoEnd   = "<!--/seo-->"
	rootTag  = `<div id="root"></div>`
)

type Pages struct {
	before, after string // index.html до и после блока SEO
	baseURL       string // https://cs2form.com, без "/" в конце
	faceit        FaceitAPI
	store         Store
}

// New читает собранный index.html. Ошибка — файла нет или в нём нет маркеров
// (тогда страницы не включаем: в разработке сайт отдаёт Vite).
func New(indexPath, baseURL string, fc FaceitAPI, store Store) (*Pages, error) {
	b, err := os.ReadFile(indexPath)
	if err != nil {
		return nil, err
	}
	html := string(b)
	i := strings.Index(html, seoStart)
	j := strings.Index(html, seoEnd)
	if i < 0 || j < i || !strings.Contains(html, rootTag) {
		return nil, errors.New("index.html: нет маркеров <!--seo--> / <div id=\"root\">")
	}
	return &Pages{
		before:  html[:i],
		after:   html[j+len(seoEnd):],
		baseURL: strings.TrimRight(baseURL, "/"),
		faceit:  fc,
		store:   store,
	}, nil
}

type alternate struct{ Hreflang, URL string }

// contentAlt — версия статьи на другом языке: язык текста и путь без приставки.
type contentAlt struct{ Lang, Path string }

// page — что вставить в HTML.
type page struct {
	Lang        string
	Path        string // адрес без приставки языка, например /player/aeng1 — от него строим ссылки на все версии
	Title       string
	Description string
	NoIndex     bool          // не показывать в поиске (настройки, 404...)
	Body        template.HTML // текст для поисковика внутри #root
	// Статьи: текст на одном языке (ContentLang), а интерфейс — на любом. Основной адрес (canonical) —
	// версия на языке текста; hreflang — только на пару статьи на другом языке (ContentAlts).
	ContentLang string
	ContentAlts []contentAlt
	status      int
}

// GET / (и всё, что не /api) — HTML-страница.
func (p *Pages) Serve(w http.ResponseWriter, r *http.Request) {
	// Раньше английская версия жила на /en/...; теперь английский — основной, без приставки.
	// 301 — «переехало навсегда»: поисковики перенесут старые адреса на новые.
	if r.URL.Path == "/en" || strings.HasPrefix(r.URL.Path, "/en/") {
		target := strings.TrimPrefix(r.URL.Path, "/en")
		if target == "" {
			target = "/"
		}
		if r.URL.RawQuery != "" {
			target += "?" + r.URL.RawQuery
		}
		http.Redirect(w, r, target, http.StatusMovedPermanently)
		return
	}

	lang, path := splitLang(r.URL.Path)
	if lang == "" { // /ru/de/... и прочие странные адреса
		p.write(w, notFound(defaultLang, r.URL.Path))
		return
	}
	// Ник в адресе приходит закодированным (%20 и т.п.) — r.URL.Path уже раскодирован.
	parts := strings.Split(strings.Trim(path, "/"), "/")

	var pg page
	switch {
	case path == "/":
		pg = home(lang)
	case path == "/guides":
		pg = guidesIndex(lang)
	case len(parts) == 1 && staticPages[lang][parts[0]].Title != "":
		pg = staticPages[lang][parts[0]]
		pg.Path = "/" + parts[0]
	case len(parts) == 2 && parts[0] == "player":
		pg = p.player(r.Context(), lang, parts[1])
	case len(parts) == 2 && parts[0] == "compare":
		pg = p.compare(r.Context(), lang, parts[1])
	case len(parts) == 2 && parts[0] == "wrapped":
		pg = p.wrapped(r.Context(), lang, parts[1])
	case len(parts) == 2 && parts[0] == "overlay":
		// виджет для OBS: в поиске ему делать нечего, FACEIT заранее не спрашиваем
		pg = page{Path: path, Title: parts[1] + " — FACEIT ELO overlay — CS2 Form", Description: texts[lang].homeDesc, NoIndex: true}
	case parts[0] == "top" && len(parts) <= 2:
		pg = topPage(lang, parts)
	case len(parts) == 2 && parts[0] == "guides":
		pg = guidePage(lang, parts[1])
	default:
		pg = notFound(lang, path)
	}
	pg.Lang = lang
	if pg.status == 0 {
		pg.status = http.StatusOK
	}
	p.write(w, pg)
}

// splitLang: "/ru/player/x" → ("ru", "/player/x"); "/player/x" → ("en", "/player/x").
// Две приставки подряд ("/ru/de/...") — ("", path): такой страницы нет.
func splitLang(path string) (lang, rest string) {
	first, after, _ := strings.Cut(strings.TrimPrefix(path, "/"), "/")
	if !isLang(first) || first == defaultLang {
		return defaultLang, path
	}
	rest = "/" + after
	if second, _, _ := strings.Cut(after, "/"); isLang(second) {
		return "", path
	}
	return first, rest
}

func (p *Pages) write(w http.ResponseWriter, pg page) {
	var head bytes.Buffer
	var alts []alternate
	for _, l := range langs {
		alts = append(alts, alternate{hreflang[l], p.url(l, pg.Path)})
	}
	canonical := p.url(pg.Lang, pg.Path)
	if pg.ContentLang != "" { // статья: основная страница — на языке текста, на каком бы языке ни был интерфейс
		canonical = p.url(pg.ContentLang, pg.Path)
		alts = nil
		for _, a := range pg.ContentAlts {
			alts = append(alts, alternate{hreflang[a.Lang], p.url(a.Lang, a.Path)})
		}
	}
	if err := headTmpl.Execute(&head, map[string]any{
		"P":         pg,
		"URL":       p.url(pg.Lang, pg.Path),
		"Canonical": canonical,
		"Alts":      alts,
		"Default":   p.url(defaultLang, pg.Path),
		"OGLocale":  ogLocale[pg.Lang],
		"OG":        p.baseURL + "/og.png",
	}); err != nil {
		log.Println("pages: head:", err)
	}
	var body bytes.Buffer
	body.WriteString(`<div id="root">`)
	body.WriteString(string(pg.Body))
	body.WriteString(`</div>`)

	html := p.before + head.String() + strings.Replace(p.after, rootTag, body.String(), 1)
	html = strings.Replace(html, `<html lang="ru">`, `<html lang="`+hreflang[pg.Lang]+`">`, 1)

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache") // index.html всегда свежий: в нём ссылки на новые js/css
	if pg.status == http.StatusServiceUnavailable {
		w.Header().Set("Retry-After", "60")
	}
	w.WriteHeader(pg.status)
	w.Write([]byte(html))
}

// url — полный адрес страницы на нужном языке. Ник кодируем: пробелы и спецсимволы.
func (p *Pages) url(lang, path string) string {
	parts := strings.Split(path, "/")
	for i := range parts {
		parts[i] = url.PathEscape(parts[i])
	}
	path = strings.Join(parts, "/")
	if lang == defaultLang {
		return p.baseURL + path
	}
	if path == "/" {
		return p.baseURL + "/" + lang
	}
	return p.baseURL + "/" + lang + path
}

// headTmpl — теги для <head>. html/template сам экранирует ник и текст (защита от XSS:
// ник приходит из адреса, его может написать кто угодно).
var headTmpl = template.Must(template.New("head").Parse(`<title>{{.P.Title}}</title>
    <meta name="description" content="{{.P.Description}}" />
    {{if .P.NoIndex}}<meta name="robots" content="noindex" />
    {{else}}<link rel="canonical" href="{{.Canonical}}" />
    {{if .Alts}}{{range .Alts}}<link rel="alternate" hreflang="{{.Hreflang}}" href="{{.URL}}" />
    {{end}}{{if not .P.ContentLang}}<link rel="alternate" hreflang="x-default" href="{{.Default}}" />
    {{end}}{{end}}{{end}}<meta property="og:type" content="website" />
    <meta property="og:site_name" content="CS2 Form" />
    <meta property="og:title" content="{{.P.Title}}" />
    <meta property="og:description" content="{{.P.Description}}" />
    <meta property="og:url" content="{{.URL}}" />
    <meta property="og:image" content="{{.OG}}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="{{.OGLocale}}" />
    <meta name="twitter:card" content="summary_large_image" />
`))

// bodyTmpl — короткий текст страницы для поисковика. React потом заменит его настоящей страницей.
var bodyTmpl = template.Must(template.New("body").Parse(`<main style="max-width:72rem;margin:0 auto;padding:2.5rem 1rem">
<h1>{{.H1}}</h1>
{{range .Lines}}<p>{{.}}</p>
{{end}}</main>`))

func render(h1 string, lines ...string) template.HTML {
	var b bytes.Buffer
	if err := bodyTmpl.Execute(&b, map[string]any{"H1": h1, "Lines": lines}); err != nil {
		log.Println("pages: body:", err)
	}
	return template.HTML(b.String())
}

// player — страница игрока. Данные берём у FACEIT, как и /api/player, но только профиль и
// lifetime-статистику (без матчей): страницу открывают и поисковые роботы, лишние запросы ни к чему.
func (p *Pages) player(ctx context.Context, lang, nick string) page {
	t := texts[lang]
	pg := page{Path: "/player/" + nick}
	if nick == "" || len(nick) > 64 {
		return notFound(lang, pg.Path)
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	pl, err := p.faceit.GetPlayer(ctx, nick)
	if errors.Is(err, faceit.ErrNotFound) {
		return notFound(lang, pg.Path)
	}
	if err != nil {
		return unavailable(lang, pg.Path, nick)
	}
	raw, err := p.faceit.GetStats(ctx, pl.ID)
	if err != nil && !errors.Is(err, faceit.ErrNotFound) {
		return unavailable(lang, pg.Path, nick)
	}
	pg.Path = "/player/" + pl.Nickname // ник так, как он записан на FACEIT
	elo, level := pl.Games.CS2.Elo, pl.Games.CS2.Level

	if raw == nil { // в CS2 не играл — статистики нет
		pg.Title = fmt.Sprintf(t.playerTitleShort, pl.Nickname)
		pg.Description = fmt.Sprintf(t.playerDescShort, pl.Nickname, level, elo)
		pg.Body = render(pl.Nickname, pg.Description)
		return pg
	}
	ps := raw.Summary()
	role := t.roles[stats.MainRole(ps)]
	pg.Title = fmt.Sprintf(t.playerTitle, pl.Nickname, level, role)
	pg.Description = fmt.Sprintf(t.playerDesc, pl.Nickname, level, elo, role, ps.KD, ps.ADR, ps.WinRate, ps.Matches)
	pg.Body = render(pl.Nickname,
		fmt.Sprintf(t.playerLine1, level, elo, role),
		fmt.Sprintf(t.playerLine2, ps.Matches, ps.WinRate, ps.KD, ps.ADR, ps.Headshots),
	)
	return pg
}

// compare — /compare/aeng1-vs-911. Только профили (ELO и уровень), без статистики: так быстрее.
func (p *Pages) compare(ctx context.Context, lang, pair string) page {
	t := texts[lang]
	a, b, ok := strings.Cut(pair, "-vs-")
	if !ok || a == "" || b == "" || len(a) > 64 || len(b) > 64 {
		return notFound(lang, "/compare/"+pair)
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()

	pa, errA := p.faceit.GetPlayer(ctx, a)
	pb, errB := p.faceit.GetPlayer(ctx, b)
	if errors.Is(errA, faceit.ErrNotFound) || errors.Is(errB, faceit.ErrNotFound) {
		return notFound(lang, "/compare/"+pair)
	}
	pg := page{Path: "/compare/" + pair}
	if errA != nil || errB != nil {
		pg.Title = fmt.Sprintf(t.compareTitle, a, b)
		pg.Description = fmt.Sprintf(t.compareDescShort, a, b)
		pg.Body = render(fmt.Sprintf(t.compareH1, a, b), pg.Description)
		pg.status = http.StatusServiceUnavailable
		return pg
	}
	pg.Path = "/compare/" + pa.Nickname + "-vs-" + pb.Nickname
	pg.Title = fmt.Sprintf(t.compareTitle, pa.Nickname, pb.Nickname)
	pg.Description = fmt.Sprintf(t.compareDesc,
		pa.Nickname, pa.Games.CS2.Level, pa.Games.CS2.Elo, pb.Nickname, pb.Games.CS2.Level, pb.Games.CS2.Elo)
	pg.Body = render(fmt.Sprintf(t.compareH1, pa.Nickname, pb.Nickname), pg.Description)
	return pg
}

// wrapped — /wrapped/<ник>: итоги года. Сами итоги считает React (через /api/.../wrapped),
// здесь только заголовок для превью ссылки — один запрос к FACEIT, чтобы проверить ник.
func (p *Pages) wrapped(ctx context.Context, lang, nick string) page {
	t := texts[lang]
	if nick == "" || len(nick) > 64 {
		return notFound(lang, "/wrapped/"+nick)
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	pl, err := p.faceit.GetPlayer(ctx, nick)
	if errors.Is(err, faceit.ErrNotFound) {
		return notFound(lang, "/wrapped/"+nick)
	}
	if err == nil {
		nick = pl.Nickname
	}
	year := time.Now().Year()
	pg := page{Path: "/wrapped/" + nick,
		Title:       fmt.Sprintf(t.wrappedTitle, year, nick),
		Description: fmt.Sprintf(t.wrappedDesc, nick, year)}
	pg.Body = render(pg.Title, pg.Description)
	return pg
}

// topPage — /top и /top/<регион>. Сам список рисует React (данные из /api/top).
func topPage(lang string, parts []string) page {
	t := texts[lang]
	region := "eu"
	if len(parts) == 2 {
		region = parts[1]
	}
	name, ok := t.regions[region]
	if !ok {
		return notFound(lang, "/top/"+region)
	}
	pg := page{Path: "/top/" + region, Title: fmt.Sprintf(t.topTitle, name), Description: fmt.Sprintf(t.topDesc, name)}
	pg.Body = render(pg.Title, pg.Description)
	return pg
}

func home(lang string) page {
	t := texts[lang]
	return page{Path: "/", Title: t.homeTitle, Description: t.homeDesc, Body: render(t.homeH1, t.homeDesc)}
}

func notFound(lang, path string) page {
	t := texts[lang]
	return page{Lang: lang, Path: path, Title: t.notFoundTitle, Description: t.homeDesc, NoIndex: true,
		status: http.StatusNotFound}
}

// unavailable — FACEIT не ответил. 503: поисковик зайдёт позже и не выкинет страницу из поиска.
func unavailable(lang, path, nick string) page {
	t := texts[lang]
	return page{Path: path, Title: fmt.Sprintf(t.playerTitleShort, nick), Description: t.homeDesc,
		status: http.StatusServiceUnavailable}
}
