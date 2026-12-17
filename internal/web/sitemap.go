package web

import (
	"encoding/xml"
	"log"
	"net/http"
	"strings"
	"time"
)

// maxSitemapPlayers — сколько игроков класть в sitemap.xml. У каждого 9 версий (по языкам),
// а в одном файле разрешено до 50 000 адресов: 5000 × 9 = 45 000 плюс обычные страницы.
// Игроков станет больше — разбить sitemap на несколько файлов (sitemap index).
const maxSitemapPlayers = 5000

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
		for _, l := range langs {
			set.URLs = append(set.URLs, sitemapURL{Loc: p.url(l, path), LastMod: lastmod})
		}
	}
	for _, path := range []string{"/", "/compare", "/teams", "/wrapped", "/pros", "/info", "/privacy",
		"/top/eu", "/top/na", "/top/sa", "/top/sea", "/top/oce"} {
		add(path, "")
	}
	for _, gl := range []string{"ru", "en"} { // статьи — по основному адресу на языке текста
		for _, g := range guideList(gl) {
			set.URLs = append(set.URLs, sitemapURL{Loc: p.url(gl, "/guides/"+g.Slug)})
		}
		set.URLs = append(set.URLs, sitemapURL{Loc: p.url(gl, "/guides")})
	}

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
	var b strings.Builder
	b.WriteString("User-agent: *\nDisallow: /api/\n")
	for _, l := range langs { // личные страницы на всех языках: /settings, /ru/settings, ...
		prefix := ""
		if l != defaultLang {
			prefix = "/" + l
		}
		b.WriteString("Disallow: " + prefix + "/settings\nDisallow: " + prefix + "/friends\n")
	}
	b.WriteString("\nSitemap: " + p.baseURL + "/sitemap.xml\n")
	w.Write([]byte(b.String()))
}
