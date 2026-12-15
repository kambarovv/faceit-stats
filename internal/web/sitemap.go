package web

import (
	"encoding/xml"
	"log"
	"net/http"
	"time"
)

// maxSitemapPlayers — сколько игроков класть в sitemap.xml. У каждого две версии (ru и en),
// а в одном файле разрешено до 50 000 адресов.
const maxSitemapPlayers = 20000

type sitemapURL struct {
	Loc     string `xml:"loc"`
	LastMod string `xml:"lastmod,omitempty"`
}

type urlSet struct {
	XMLName xml.Name     `xml:"urlset"`
	Xmlns   string       `xml:"xmlns,attr"`
	URLs    []sitemapURL `xml:"url"`
}

// GET /sitemap.xml — список страниц для Google и Яндекса: главная, справка, статьи
// и профили игроков, которых уже открывали на сайте.
func (p *Pages) Sitemap(w http.ResponseWriter, r *http.Request) {
	set := urlSet{Xmlns: "http://www.sitemaps.org/schemas/sitemap/0.9"}
	add := func(path, lastmod string) {
		set.URLs = append(set.URLs, sitemapURL{Loc: p.url("ru", path), LastMod: lastmod})
		set.URLs = append(set.URLs, sitemapURL{Loc: p.url("en", path), LastMod: lastmod})
	}
	for _, path := range []string{"/", "/compare", "/wrapped", "/pros", "/info", "/privacy",
		"/top/eu", "/top/na", "/top/sa", "/top/sea", "/top/oce"} {
		add(path, "")
	}
	for _, g := range guideList() { // статьи — только русские
		set.URLs = append(set.URLs, sitemapURL{Loc: p.url("ru", "/guides/"+g.Slug)})
	}
	set.URLs = append(set.URLs, sitemapURL{Loc: p.url("ru", "/guides")})

	players, err := p.store.KnownPlayers(r.Context(), maxSitemapPlayers)
	if err != nil {
		log.Println("sitemap:", err) // без игроков — всё равно отдаём остальные страницы
	}
	for _, pl := range players {
		add("/player/"+pl.Nickname, pl.Updated.UTC().Format(time.DateOnly))
	}

	w.Header().Set("Content-Type", "application/xml; charset=utf-8")
	w.Write([]byte(xml.Header))
	enc := xml.NewEncoder(w)
	enc.Indent("", " ")
	if err := enc.Encode(set); err != nil {
		log.Println("sitemap: write:", err)
	}
}

// GET /robots.txt — что можно обходить поисковикам. API и личные страницы — нет.
func (p *Pages) Robots(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Write([]byte("User-agent: *\n" +
		"Disallow: /api/\n" +
		"Disallow: /settings\n" +
		"Disallow: /en/settings\n" +
		"Disallow: /friends\n" +
		"Disallow: /en/friends\n" +
		"\nSitemap: " + p.baseURL + "/sitemap.xml\n"))
}
