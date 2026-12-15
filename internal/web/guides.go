package web

import (
	"bytes"
	"embed"
	"encoding/json"
	"html/template"
	"log"
	"net/http"
	"sort"
	"strings"
)

// Статьи лежат в guides/<slug>.html и встраиваются в программу при сборке (//go:embed, как миграции).
// В начале файла — комментарий с title, description, h1, lang (ru или en, по умолчанию ru)
// и pair (slug той же статьи на другом языке), дальше — HTML статьи (пишем его сами, поэтому выводим как есть).
// Статьи есть на русском и английском: русские видит русская версия сайта, остальные языки — английские.

//go:embed guides/*.html
var guideFiles embed.FS

type Guide struct {
	Slug        string        `json:"slug"`
	Title       string        `json:"title"`
	Description string        `json:"description"`
	H1          string        `json:"h1"`
	Lang        string        `json:"lang"`           // язык текста статьи: "ru" или "en"
	Pair        string        `json:"pair,omitempty"` // slug той же статьи на другом языке
	HTML        template.HTML `json:"html,omitempty"`
}

// guideLang — на каком языке показывать список статей: русский — русским, остальным — английский.
func guideLang(uiLang string) string {
	if uiLang == "ru" {
		return "ru"
	}
	return "en"
}

var guides = loadGuides()

func loadGuides() map[string]Guide {
	out := map[string]Guide{}
	entries, err := guideFiles.ReadDir("guides")
	if err != nil {
		log.Println("guides:", err)
		return out
	}
	for _, e := range entries {
		slug := strings.TrimSuffix(e.Name(), ".html")
		b, err := guideFiles.ReadFile("guides/" + e.Name())
		if err != nil {
			log.Println("guides:", err)
			continue
		}
		g, ok := parseGuide(slug, string(b))
		if !ok {
			log.Println("guides: нет заголовка в", e.Name())
			continue
		}
		out[slug] = g
	}
	return out
}

// parseGuide разбирает комментарий в начале статьи: <!-- title: ... \n description: ... \n h1: ... -->
func parseGuide(slug, src string) (Guide, bool) {
	src = strings.TrimSpace(src)
	header, body, ok := strings.Cut(strings.TrimPrefix(src, "<!--"), "-->")
	if !ok || !strings.HasPrefix(src, "<!--") {
		return Guide{}, false
	}
	g := Guide{Slug: slug, Lang: "ru", HTML: template.HTML(strings.TrimSpace(body))}
	for _, line := range strings.Split(header, "\n") {
		key, val, ok := strings.Cut(strings.TrimSpace(line), ":")
		if !ok {
			continue
		}
		switch strings.TrimSpace(key) {
		case "title":
			g.Title = strings.TrimSpace(val)
		case "description":
			g.Description = strings.TrimSpace(val)
		case "h1":
			g.H1 = strings.TrimSpace(val)
		case "lang":
			g.Lang = strings.TrimSpace(val)
		case "pair":
			g.Pair = strings.TrimSpace(val)
		}
	}
	return g, g.Title != "" && g.H1 != ""
}

// guideList — статьи на языке lang без текста, по алфавиту (порядок map в Go случайный).
func guideList(lang string) []Guide {
	list := make([]Guide, 0, len(guides))
	for _, g := range guides {
		if g.Lang != lang {
			continue
		}
		g.HTML = ""
		list = append(list, g)
	}
	sort.Slice(list, func(i, j int) bool { return list[i].Slug < list[j].Slug })
	return list
}

var articleTmpl = template.Must(template.New("article").Parse(`<main style="max-width:48rem;margin:0 auto;padding:2.5rem 1rem">
<article><h1>{{.H1}}</h1>
{{.HTML}}
</article></main>`))

var guidesIndexTmpl = template.Must(template.New("guides").Parse(`<main style="max-width:48rem;margin:0 auto;padding:2.5rem 1rem">
<h1>{{.H1}}</h1>
<ul>{{range .List}}<li><a href="{{$.Prefix}}/guides/{{.Slug}}">{{.H1}}</a> — {{.Description}}</li>
{{end}}</ul></main>`))

func guidePage(lang, slug string) page {
	g, ok := guides[slug]
	if !ok {
		return notFound(lang, "/guides/"+slug)
	}
	var b bytes.Buffer
	if err := articleTmpl.Execute(&b, g); err != nil {
		log.Println("guides:", err)
	}
	// Основной адрес статьи — на языке её текста. Есть пара на другом языке — связываем их через hreflang.
	pg := page{Path: "/guides/" + slug, Title: g.Title, Description: g.Description,
		Body: template.HTML(b.String()), ContentLang: g.Lang}
	if pair, ok := guides[g.Pair]; ok {
		pg.ContentAlts = []contentAlt{{g.Lang, "/guides/" + slug}, {pair.Lang, "/guides/" + pair.Slug}}
	}
	return pg
}

// guidesIndex — список статей. Интерфейс — на языке адреса, статьи — русские (для ru) или английские.
func guidesIndex(lang string) page {
	t := texts[lang]
	gl := guideLang(lang)
	h1 := map[string]string{"ru": "Статьи о FACEIT и CS2", "en": "FACEIT and CS2 guides"}[gl]
	prefix := ""
	if lang != defaultLang {
		prefix = "/" + lang
	}
	var b bytes.Buffer
	if err := guidesIndexTmpl.Execute(&b, map[string]any{"H1": h1, "List": guideList(gl), "Prefix": prefix}); err != nil {
		log.Println("guides:", err)
	}
	return page{Path: "/guides", Title: t.guidesTitle, Description: t.guidesDesc,
		Body: template.HTML(b.String()), ContentLang: gl,
		ContentAlts: []contentAlt{{"ru", "/guides"}, {"en", "/guides"}}}
}

// GET /api/guides?lang=de — список статей для языка сайта; GET /api/guides/{slug} — статья целиком.
func GuidesAPI(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, guideList(guideLang(r.URL.Query().Get("lang"))))
}

func GuideAPI(w http.ResponseWriter, r *http.Request) {
	g, ok := guides[r.PathValue("slug")]
	if !ok {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
		return
	}
	writeJSON(w, http.StatusOK, g)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}
