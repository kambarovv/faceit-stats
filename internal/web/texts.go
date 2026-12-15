package web

// Заголовки и описания страниц для поисковиков, на двух языках.
// Title — до ~60 символов (дальше Google обрезает), Description — 120–160.
// Роли — как в web/src/roles.js. Меняешь там — поменяй и здесь.

type seoTexts struct {
	homeTitle, homeDesc, homeH1, notFoundTitle                 string
	playerTitle, playerTitleShort, playerDesc, playerDescShort string
	playerLine1, playerLine2                                   string
	compareTitle, compareH1, compareDesc, compareDescShort     string
	guidesTitle, guidesDesc                                    string
	topTitle, topDesc                                          string
	wrappedTitle, wrappedDesc                                  string
	regions                                                    map[string]string
	roles                                                      map[string]string
}

var texts = map[string]seoTexts{
	"ru": {
		homeTitle:        "CS2 Form — статистика FACEIT CS2, роль и сравнение игроков",
		homeDesc:         "Бесплатная статистика FACEIT CS2 на русском: ELO, форма за последние матчи, роль (райфлер, снайпер, энтри, саппорт), карты, сравнение с друзьями.",
		homeH1:           "Статистика FACEIT CS2",
		notFoundTitle:    "Страница не найдена — CS2 Form",
		playerTitle:      "%s — статистика FACEIT CS2, уровень %d, %s",
		playerTitleShort: "%s — статистика FACEIT CS2",
		playerDesc:       "%s на FACEIT: уровень %d, %d ELO, роль — %s. K/D %.2f, ADR %.1f, винрейт %.0f%% за %d матчей. Форма, карты и сравнение.",
		playerDescShort:  "%s на FACEIT: уровень %d, %d ELO. Статистика CS2, форма за последние матчи и карты.",
		playerLine1:      "Уровень FACEIT %d, %d ELO. Роль: %s.",
		playerLine2:      "Матчей: %d, винрейт %.0f%%, K/D %.2f, ADR %.1f, хедшоты %.0f%%.",
		compareTitle:     "%s vs %s — сравнение статистики FACEIT CS2",
		compareH1:        "%s против %s",
		compareDesc:      "Кто сильнее на FACEIT: %s (уровень %d, %d ELO) против %s (уровень %d, %d ELO). K/D, ADR, винрейт, первые дуэли и карты.",
		compareDescShort: "Сравнение статистики FACEIT CS2: %s против %s. K/D, ADR, винрейт, первые дуэли и карты.",
		guidesTitle:      "Статьи о FACEIT и CS2 — CS2 Form",
		guidesDesc:       "Как определить свою роль в CS2, что значат K/D, ADR и HS% и как поднять ELO на FACEIT.",
		wrappedTitle:     "Итоги %d года в CS2 — %s",
		wrappedDesc:      "%s: итоги %d года на FACEIT — матчи, лучший месяц, матч года, карты, напарник года и звание года.",
		topTitle:         "ТОП-100 игроков FACEIT CS2 — %s",
		topDesc:          "Лучшие игроки FACEIT CS2 по ELO — %s. Рейтинг по странам: Узбекистан, Казахстан, Россия, Украина и другие.",
		regions:          map[string]string{"eu": "Европа", "na": "Северная Америка", "sa": "Южная Америка", "sea": "Юго-Восточная Азия", "oce": "Океания"},
		roles:            map[string]string{"rifler": "райфлер", "sniper": "снайпер", "entry": "энтри", "support": "саппорт"},
	},
	"en": {
		homeTitle:        "CS2 Form — FACEIT CS2 stats, role and player comparison",
		homeDesc:         "Free FACEIT CS2 stats: ELO, recent form, your role (rifler, sniper, entry, support), maps and comparison with friends.",
		homeH1:           "FACEIT CS2 stats",
		notFoundTitle:    "Page not found — CS2 Form",
		playerTitle:      "%s — FACEIT CS2 stats, level %d, %s",
		playerTitleShort: "%s — FACEIT CS2 stats",
		playerDesc:       "%s on FACEIT: level %d, %d ELO, role: %s. K/D %.2f, ADR %.1f, %.0f%% win rate over %d matches. Form, maps and comparison.",
		playerDescShort:  "%s on FACEIT: level %d, %d ELO. CS2 stats, recent form and maps.",
		playerLine1:      "FACEIT level %d, %d ELO. Role: %s.",
		playerLine2:      "Matches: %d, win rate %.0f%%, K/D %.2f, ADR %.1f, headshots %.0f%%.",
		compareTitle:     "%s vs %s — FACEIT CS2 stats comparison",
		compareH1:        "%s vs %s",
		compareDesc:      "Who is better on FACEIT: %s (level %d, %d ELO) vs %s (level %d, %d ELO). K/D, ADR, win rate, opening duels and maps.",
		compareDescShort: "FACEIT CS2 stats comparison: %s vs %s. K/D, ADR, win rate, opening duels and maps.",
		guidesTitle:      "FACEIT and CS2 guides — CS2 Form",
		guidesDesc:       "How to find your CS2 role, what K/D, ADR and HS% mean, and how to gain ELO on FACEIT. Guides are in Russian.",
		wrappedTitle:     "%[2]s's %[1]d in CS2 — Wrapped",
		wrappedDesc:      "%s's %d on FACEIT: matches, best month, match of the year, maps, teammate of the year and title of the year.",
		topTitle:         "FACEIT CS2 top 100 players — %s",
		topDesc:          "Best FACEIT CS2 players by ELO — %s. Filter by country.",
		regions:          map[string]string{"eu": "Europe", "na": "North America", "sa": "South America", "sea": "Southeast Asia", "oce": "Oceania"},
		roles:            map[string]string{"rifler": "rifler", "sniper": "sniper", "entry": "entry", "support": "support"},
	},
}

// staticPages — страницы без данных из FACEIT: /compare, /info, ...
// NoIndex — страницы, которым нечего делать в поиске (нужен вход) или спрятанные (пик карт).
var staticPages = map[string]map[string]page{
	"ru": {
		"compare":  {Title: "Сравнить статистику FACEIT с другом — CS2 Form", Description: "Сравни статистику двух игроков FACEIT CS2: K/D, ADR, винрейт, первые дуэли, клатчи и карты. Узнай, кто из вас сильнее и в чём."},
		"info":     {Title: "Справка: роли, K/D, ADR и уровни FACEIT — CS2 Form", Description: "Что значат показатели FACEIT CS2: K/D, ADR, хедшоты, винрейт, уровни и ELO. Как сайт определяет роль: райфлер, снайпер, энтри, саппорт."},
		"picker":   {Title: "Пик карт FACEIT по матчу: что банить и что брать — CS2 Form", Description: "Вставь ссылку на комнату FACEIT — увидишь винрейт обеих команд на каждой карте и готовый совет, какие карты брать и какие банить.", NoIndex: true},
		"pros":     {Title: "Про-игроки CS2 на FACEIT: аккаунты и ELO — CS2 Form", Description: "FACEIT-аккаунты игроков топовых команд CS2: Vitality, Spirit, NAVI, MOUZ, FaZe, G2 и других. ELO, уровень и сравнение с собой."},
		"wrapped":  {Title: "Итоги года в CS2 на FACEIT — CS2 Form", Description: "Твой год в CS2 на FACEIT: сколько матчей, лучший месяц, матч года, карты, напарник года и звание года. Введи ник — и делись картинкой."},
		"privacy":  {Title: "Конфиденциальность — CS2 Form", Description: "Какие данные хранит CS2 Form, зачем и как их удалить."},
		"friends":  {Title: "Друзья — CS2 Form", Description: texts["ru"].homeDesc, NoIndex: true},
		"settings": {Title: "Настройки — CS2 Form", Description: texts["ru"].homeDesc, NoIndex: true},
	},
	"en": {
		"compare":  {Title: "Compare FACEIT stats with a friend — CS2 Form", Description: "Compare two FACEIT CS2 players: K/D, ADR, win rate, opening duels, clutches and maps. Find out who is better and at what."},
		"info":     {Title: "Guide: roles, K/D, ADR and FACEIT levels — CS2 Form", Description: "What FACEIT CS2 stats mean: K/D, ADR, headshots, win rate, levels and ELO. How the site detects your role: rifler, sniper, entry, support."},
		"picker":   {Title: "FACEIT map picker: what to ban and pick — CS2 Form", Description: "Paste a FACEIT match room link to see both teams' win rate on every map and get a clear pick and ban suggestion.", NoIndex: true},
		"pros":     {Title: "CS2 pro players on FACEIT: accounts and ELO — CS2 Form", Description: "FACEIT accounts of top CS2 team players: Vitality, Spirit, NAVI, MOUZ, FaZe, G2 and more. ELO, level and comparison with you."},
		"wrapped":  {Title: "CS2 Wrapped: your year on FACEIT — CS2 Form", Description: "Your year in CS2 on FACEIT: matches, best month, match of the year, maps, teammate of the year and title of the year. Enter a nickname and share the card."},
		"privacy":  {Title: "Privacy — CS2 Form", Description: "What data CS2 Form stores, why, and how to delete it."},
		"friends":  {Title: "Friends — CS2 Form", Description: texts["en"].homeDesc, NoIndex: true},
		"settings": {Title: "Settings — CS2 Form", Description: texts["en"].homeDesc, NoIndex: true},
	},
}
