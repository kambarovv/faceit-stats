import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Avatar, Card, ResultBadge } from '../components/ui'
import NickField from '../components/NickField'
import { MATCH_WORDS, MATCH_WORDS_IN, mapName, plural } from '../format'
import { enPlural, locale, pick, pl, useLang, useT } from '../lang'
import { go, playerHref, wrappedHref } from '../route'
import { WRAPPED_TITLES, drawWrappedCard } from '../wrappedCard'

const KILL_WORDS = ['убийство', 'убийства', 'убийств']
const WIN_WORDS = ['победа', 'победы', 'побед']
const LOSS_WORDS = ['поражение', 'поражения', 'поражений']

const T = {
  ru: {
    askTitle: 'Итоги года в CS2',
    ask: 'Введи ник — покажем итоги года',
    nickAria: 'Ник на FACEIT',
    nickPlaceholder: 'Ник на FACEIT',
    show: 'Показать',
    loading: 'Собираем твой год…',
    loadingHint: 'Считаем матчи, карты и тиммейтов — это займёт пару секунд',
    notFound: 'Игрок не найден. Проверь ник.',
    retry: 'Попробовать снова',
    noMatches: year => `В ${year} году матчей CS2 на FACEIT не было`,
    noMatchesHint: 'Зато в профиле есть статистика за всё время.',
    openProfile: 'Открыть профиль',
    story: 'Итоги года',
    brand: year => `CS2 Form · Итоги ${year}`,
    prev: 'Предыдущий слайд',
    next: 'Следующий слайд',
    slideOf: (i, n) => `Слайд ${i} из ${n}`,
    // 1. Начало
    introYour: year => `твой ${year} в CS2`,
    levelElo: (level, elo) => `Уровень ${level} · ${elo} ELO`,
    tapHint: 'Нажимай на карточку или стрелки, чтобы листать',
    // 2. Матчи
    matchesLabel: 'Матчей за год',
    winsLine: (wins, wr) => `${wins} ${plural(wins, WIN_WORDS)} — ${wr}%`,
    killsLine: (text, n) => `${text} ${plural(n, KILL_WORDS)} за год`,
    truncated: 'Больше 1000 матчей — итоги по последней тысяче',
    // 3. Стрельба
    formLabel: 'Твоя стрельба',
    kdHint: 'убийств на смерть',
    adrHint: 'урона за раунд',
    hsHint: 'убийств в голову',
    formVerdict: kd => (kd >= 1.4 ? 'Соперники этот год запомнят.'
      : kd >= 1 ? 'Убийств больше, чем смертей — год в плюсе.'
        : 'Есть куда расти — значит, следующий год будет интереснее.'),
    // 4. Месяцы
    bestMonthLabel: 'Лучший месяц',
    bestMonthLine: (wr, n) => `${wr}% побед в ${n} ${plural(n, MATCH_WORDS_IN)}`,
    busiest: (month, n) => `Самый активный месяц — ${month}: ${n} ${plural(n, MATCH_WORDS)}`,
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    // 5. Карты
    topMapLabel: 'Любимая карта',
    mapLine: (n, wr) => `${n} ${plural(n, MATCH_WORDS)} · ${wr}% побед`,
    bestMapLabel: 'Лучший винрейт',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% побед в ${n} ${plural(n, MATCH_WORDS_IN)}`,
    // 6. Матч года
    matchLabel: 'Матч года',
    matchTitle: (kills, map) => `${kills} ${plural(kills, KILL_WORDS)} на ${map}`,
    score: 'Счёт',
    kda: 'У / С / П',
    // 7. Серии
    streaksLabel: 'Серии',
    winStreak: n => `${n} ${plural(n, WIN_WORDS)} подряд`,
    winVerdict: n => (n >= 10 ? 'Это было неудержимо.' : n >= 5 ? 'Отличный разгон.' : 'Каждая победа на счету.'),
    lossStreak: n => `Самая долгая чёрная полоса — ${n} ${plural(n, LOSS_WORDS)} подряд.`,
    lossNote: 'Бывает у всех. Главное — что было после.',
    // 8. Привычки
    habitsLabel: 'Привычки',
    dayLine: 'Чаще всего —',
    timeLine: 'Любимое время —',
    days: ['по воскресеньям', 'по понедельникам', 'по вторникам', 'по средам', 'по четвергам', 'по пятницам', 'по субботам'],
    times: { morning: 'утром', day: 'днём', evening: 'вечером', night: 'ночью' },
    // 9. Тиммейт
    mateLabel: 'Тиммейт года',
    mateLine: (n, wr) => `${n} ${plural(n, MATCH_WORDS)} вместе, ${wr}% побед`,
    // 10. Звание
    titleLabel: 'Звание года',
    // 11. Итог
    summaryLabel: 'Твой год в цифрах',
    cells: {
      matches: 'Матчей', winRate: 'Побед', kd: 'K/D', adr: 'ADR', kills: 'Убийств',
      headshots: 'В голову', bestMatch: 'Матч года', streak: 'Побед подряд',
    },
    download: 'Скачать картинку',
    copy: 'Скопировать ссылку',
    copied: 'Ссылка скопирована',
    copyFailed: 'Не удалось скопировать — скопируй адрес из строки браузера',
    imageSaved: 'Картинка скачана',
    friend: 'Посмотреть итоги друга',
    friendPlaceholder: 'Ник друга',
  },
  en: {
    askTitle: 'Your CS2 year',
    ask: "Enter a nickname — we'll show the year in review",
    nickAria: 'FACEIT nickname',
    nickPlaceholder: 'FACEIT nickname',
    show: 'Show',
    loading: 'Putting your year together…',
    loadingHint: 'Counting matches, maps and teammates — this takes a couple of seconds',
    notFound: 'Player not found. Check the nickname.',
    retry: 'Try again',
    noMatches: year => `No CS2 matches on FACEIT in ${year}`,
    noMatchesHint: 'The profile still has all-time stats.',
    openProfile: 'Open profile',
    story: 'Year in review',
    brand: year => `CS2 Form · ${year} Wrapped`,
    prev: 'Previous slide',
    next: 'Next slide',
    slideOf: (i, n) => `Slide ${i} of ${n}`,
    introYour: year => `your ${year} in CS2`,
    levelElo: (level, elo) => `Level ${level} · ${elo} ELO`,
    tapHint: 'Tap the card or use the arrows to continue',
    matchesLabel: 'Matches this year',
    winsLine: (wins, wr) => `${wins} ${enPlural(wins, 'win', 'wins')} — ${wr}%`,
    killsLine: (text, n) => `${text} ${enPlural(n, 'kill', 'kills')} this year`,
    truncated: 'Over 1000 matches — this recap covers the last thousand',
    formLabel: 'Your aim',
    kdHint: 'kills per death',
    adrHint: 'damage per round',
    hsHint: 'headshot kills',
    formVerdict: kd => (kd >= 1.4 ? 'Your opponents will remember this year.'
      : kd >= 1 ? 'More kills than deaths — a year in the green.'
        : "Room to grow — next year will be more interesting."),
    bestMonthLabel: 'Best month',
    bestMonthLine: (wr, n) => `${wr}% wins in ${n} ${enPlural(n, 'match', 'matches')}`,
    busiest: (month, n) => `Busiest month — ${month}: ${n} ${enPlural(n, 'match', 'matches')}`,
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    topMapLabel: 'Favourite map',
    mapLine: (n, wr) => `${n} ${enPlural(n, 'match', 'matches')} · ${wr}% wins`,
    bestMapLabel: 'Best win rate',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% wins in ${n} ${enPlural(n, 'match', 'matches')}`,
    matchLabel: 'Match of the year',
    matchTitle: (kills, map) => `${kills} ${enPlural(kills, 'kill', 'kills')} on ${map}`,
    score: 'Score',
    kda: 'K / D / A',
    streaksLabel: 'Streaks',
    winStreak: n => `${n} ${enPlural(n, 'win', 'wins')} in a row`,
    winVerdict: n => (n >= 10 ? 'That was unstoppable.' : n >= 5 ? 'A great run.' : 'Every win counts.'),
    lossStreak: n => `Longest rough patch — ${n} ${enPlural(n, 'loss', 'losses')} in a row.`,
    lossNote: 'Happens to everyone. What matters is what came next.',
    habitsLabel: 'Habits',
    dayLine: 'Most often —',
    timeLine: 'Favourite time —',
    days: ['on Sundays', 'on Mondays', 'on Tuesdays', 'on Wednesdays', 'on Thursdays', 'on Fridays', 'on Saturdays'],
    times: { morning: 'mornings', day: 'afternoons', evening: 'evenings', night: 'nights' },
    mateLabel: 'Teammate of the year',
    mateLine: (n, wr) => `${n} ${enPlural(n, 'match', 'matches')} together, ${wr}% wins`,
    titleLabel: 'Title of the year',
    summaryLabel: 'Your year in numbers',
    cells: {
      matches: 'Matches', winRate: 'Win rate', kd: 'K/D', adr: 'ADR', kills: 'Kills',
      headshots: 'Headshots', bestMatch: 'Match of the year', streak: 'Win streak',
    },
    download: 'Download image',
    copy: 'Copy link',
    copied: 'Link copied',
    copyFailed: "Couldn't copy — copy the address from the browser bar",
    imageSaved: 'Image downloaded',
    friend: "See a friend's recap",
    friendPlaceholder: "Friend's nickname",
  },
  uz: {
    askTitle: "CS2'dagi yiling",
    ask: "Nikni kirit — yil yakunlarini ko'rsatamiz",
    nickAria: "FACEIT'dagi nik",
    nickPlaceholder: "FACEIT'dagi nik",
    show: "Ko'rsatish",
    loading: "Yilingni yig'yapmiz…",
    loadingHint: "Matchlar, kartalar va jamoadoshlarni hisoblayapmiz — bu bir-ikki soniya oladi",
    notFound: "O'yinchi topilmadi. Nikni tekshir.",
    retry: "Qayta urinish",
    noMatches: year => `${year} yilda FACEIT'da CS2 matchlari bo'lmagan`,
    noMatchesHint: "Lekin profilda butun vaqt statistikasi bor.",
    openProfile: "Profilni ochish",
    story: "Yil yakunlari",
    brand: year => `CS2 Form · ${year} yakunlari`,
    prev: "Oldingi slayd",
    next: "Keyingi slayd",
    slideOf: (i, n) => `Slayd ${i} / ${n}`,
    introYour: year => `CS2'dagi ${year} yiling`,
    levelElo: (level, elo) => `${level}-daraja · ${elo} ELO`,
    tapHint: "Varaqlash uchun kartochkani yoki strelkalarni bos",
    matchesLabel: "Yil davomidagi matchlar",
    winsLine: (wins, wr) => `${wins} ta g'alaba — ${wr}%`,
    killsLine: (text, n) => `Yil davomida ${text} ta ${pl('uz', n, { other: "o'ldirish" })}`,
    truncated: "1000 dan ortiq match — yakunlar oxirgi mingtasi bo'yicha",
    formLabel: "Sening nishoning",
    kdHint: "bir o'limga o'ldirish",
    adrHint: "raunddagi zarar",
    hsHint: "boshga o'ldirishlar",
    formVerdict: kd => (kd >= 1.4 ? "Raqiblar bu yilni eslab qoladi."
      : kd >= 1 ? "O'ldirishlar o'limlardan ko'p — yil plyusda."
        : "O'sish uchun joy bor — demak, keyingi yil qiziqroq bo'ladi."),
    bestMonthLabel: "Eng yaxshi oy",
    bestMonthLine: (wr, n) => `${n} ta matchda ${wr}% g'alaba`,
    busiest: (month, n) => `Eng faol oy — ${month}: ${n} ta match`,
    months: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"],
    topMapLabel: "Sevimli karta",
    mapLine: (n, wr) => `${n} ta match · ${wr}% g'alaba`,
    bestMapLabel: "Eng yaxshi g'alaba foizi",
    bestMapLine: (map, wr, n) => `${map}: ${n} ta matchda ${wr}% g'alaba`,
    matchLabel: "Yil matchi",
    matchTitle: (kills, map) => `${map} kartasida ${kills} ta o'ldirish`,
    score: "Hisob",
    kda: "K / D / A",
    streaksLabel: "Seriyalar",
    winStreak: n => `Ketma-ket ${n} ta g'alaba`,
    winVerdict: n => (n >= 10 ? "Seni to'xtatib bo'lmasdi." : n >= 5 ? "Zo'r seriya." : "Har bir g'alaba hisobda."),
    lossStreak: n => `Eng uzun qora chiziq — ketma-ket ${n} ta mag'lubiyat.`,
    lossNote: "Bu hammada bo'ladi. Muhimi — keyin nima bo'lgani.",
    habitsLabel: "Odatlar",
    dayLine: "Ko'pincha —",
    timeLine: "Sevimli vaqt —",
    days: ["yakshanbalari", "dushanbalari", "seshanbalari", "chorshanbalari", "payshanbalari", "jumalari", "shanbalari"],
    times: { morning: "ertalab", day: "kunduzi", evening: "kechqurun", night: "tunda" },
    mateLabel: "Yil jamoadoshi",
    mateLine: (n, wr) => `Birga ${n} ta match, ${wr}% g'alaba`,
    titleLabel: "Yil unvoni",
    summaryLabel: "Yiling raqamlarda",
    cells: {
      matches: "Matchlar", winRate: "G'alabalar", kd: "K/D", adr: "ADR", kills: "O'ldirishlar",
      headshots: "Boshga", bestMatch: "Yil matchi", streak: "Ketma-ket g'alaba",
    },
    download: "Rasmni yuklab olish",
    copy: "Havolani nusxalash",
    copied: "Havola nusxalandi",
    copyFailed: "Nusxalab bo'lmadi — manzilni brauzer satridan nusxala",
    imageSaved: "Rasm yuklab olindi",
    friend: "Do'stning yakunlarini ko'rish",
    friendPlaceholder: "Do'stning niki",
  },
  uk: {
    askTitle: "Підсумки року в CS2",
    ask: "Введи нік — покажемо підсумки року",
    nickAria: "Нік на FACEIT",
    nickPlaceholder: "Нік на FACEIT",
    show: "Показати",
    loading: "Збираємо твій рік…",
    loadingHint: "Рахуємо матчі, карти й тімейтів — це займе кілька секунд",
    notFound: "Гравця не знайдено. Перевір нік.",
    retry: "Спробувати ще раз",
    noMatches: year => `У ${year} році матчів CS2 на FACEIT не було`,
    noMatchesHint: "Зате в профілі є статистика за весь час.",
    openProfile: "Відкрити профіль",
    story: "Підсумки року",
    brand: year => `CS2 Form · Підсумки ${year}`,
    prev: "Попередній слайд",
    next: "Наступний слайд",
    slideOf: (i, n) => `Слайд ${i} з ${n}`,
    introYour: year => `твій ${year} у CS2`,
    levelElo: (level, elo) => `Рівень ${level} · ${elo} ELO`,
    tapHint: "Натискай на картку або стрілки, щоб гортати",
    matchesLabel: "Матчів за рік",
    winsLine: (wins, wr) => `${wins} ${pl('uk', wins, { one: 'перемога', few: 'перемоги', many: 'перемог', other: 'перемоги' })} — ${wr}%`,
    killsLine: (text, n) => `${text} ${pl('uk', n, { one: 'вбивство', few: 'вбивства', many: 'вбивств', other: 'вбивства' })} за рік`,
    truncated: "Понад 1000 матчів — підсумки за останню тисячу",
    formLabel: "Твоя стрільба",
    kdHint: "вбивств на смерть",
    adrHint: "шкоди за раунд",
    hsHint: "вбивств у голову",
    formVerdict: kd => (kd >= 1.4 ? "Суперники цей рік запам'ятають."
      : kd >= 1 ? "Вбивств більше, ніж смертей — рік у плюсі."
        : "Є куди рости — отже, наступний рік буде цікавішим."),
    bestMonthLabel: "Найкращий місяць",
    bestMonthLine: (wr, n) => `${wr}% перемог у ${n} ${pl('uk', n, { one: 'матчі', few: 'матчах', many: 'матчах', other: 'матчу' })}`,
    busiest: (month, n) => `Найактивніший місяць — ${month}: ${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })}`,
    months: ["Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень", "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"],
    topMapLabel: "Улюблена карта",
    mapLine: (n, wr) => `${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })} · ${wr}% перемог`,
    bestMapLabel: "Найкращий вінрейт",
    bestMapLine: (map, wr, n) => `${map}: ${wr}% перемог у ${n} ${pl('uk', n, { one: 'матчі', few: 'матчах', many: 'матчах', other: 'матчу' })}`,
    matchLabel: "Матч року",
    matchTitle: (kills, map) => `${kills} ${pl('uk', kills, { one: 'вбивство', few: 'вбивства', many: 'вбивств', other: 'вбивства' })} на ${map}`,
    score: "Рахунок",
    kda: "В / С / Д",
    streaksLabel: "Серії",
    winStreak: n => `${n} ${pl('uk', n, { one: 'перемога', few: 'перемоги', many: 'перемог', other: 'перемоги' })} поспіль`,
    winVerdict: n => (n >= 10 ? "Це було нестримно." : n >= 5 ? "Чудовий розгін." : "Кожна перемога на рахунку."),
    lossStreak: n => `Найдовша чорна смуга — ${n} ${pl('uk', n, { one: 'поразка', few: 'поразки', many: 'поразок', other: 'поразки' })} поспіль.`,
    lossNote: "Буває в усіх. Головне — що було після.",
    habitsLabel: "Звички",
    dayLine: "Найчастіше —",
    timeLine: "Улюблений час —",
    days: ["у неділі", "у понеділки", "у вівторки", "у середи", "у четверги", "у п'ятниці", "у суботи"],
    times: { morning: "вранці", day: "вдень", evening: "увечері", night: "вночі" },
    mateLabel: "Тімейт року",
    mateLine: (n, wr) => `${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })} разом, ${wr}% перемог`,
    titleLabel: "Звання року",
    summaryLabel: "Твій рік у цифрах",
    cells: {
      matches: "Матчів", winRate: "Перемог", kd: "K/D", adr: "ADR", kills: "Вбивств",
      headshots: "У голову", bestMatch: "Матч року", streak: "Перемог поспіль",
    },
    download: "Завантажити картинку",
    copy: "Скопіювати посилання",
    copied: "Посилання скопійовано",
    copyFailed: "Не вдалося скопіювати — скопіюй адресу з рядка браузера",
    imageSaved: "Картинку завантажено",
    friend: "Подивитися підсумки друга",
    friendPlaceholder: "Нік друга",
  },
  pt: {
    askTitle: 'Seu ano no CS2',
    ask: 'Digite um nick — a gente mostra a retrospectiva do ano',
    nickAria: 'Nick na FACEIT',
    nickPlaceholder: 'Nick na FACEIT',
    show: 'Mostrar',
    loading: 'Montando o seu ano…',
    loadingHint: 'Contando partidas, mapas e parceiros de time — leva só alguns segundos',
    notFound: 'Jogador não encontrado. Confira o nick.',
    retry: 'Tentar de novo',
    noMatches: year => `Nenhuma partida de CS2 na FACEIT em ${year}`,
    noMatchesHint: 'Mas o perfil ainda tem as estatísticas de todo o período.',
    openProfile: 'Abrir perfil',
    story: 'Retrospectiva do ano',
    brand: year => `CS2 Form · Retrospectiva ${year}`,
    prev: 'Slide anterior',
    next: 'Próximo slide',
    slideOf: (i, n) => `Slide ${i} de ${n}`,
    introYour: year => `seu ${year} no CS2`,
    levelElo: (level, elo) => `Nível ${level} · ${elo} ELO`,
    tapHint: 'Toque no card ou use as setas para continuar',
    matchesLabel: 'Partidas no ano',
    winsLine: (wins, wr) => `${wins} ${pl('pt', wins, { one: 'vitória', other: 'vitórias' })} — ${wr}%`,
    killsLine: (text, n) => `${text} ${pl('pt', n, { one: 'abate', other: 'abates' })} no ano`,
    truncated: 'Mais de 1000 partidas — esta retrospectiva cobre as últimas mil',
    formLabel: 'Sua mira',
    kdHint: 'abates por morte',
    adrHint: 'dano por round',
    hsHint: 'abates na cabeça',
    formVerdict: kd => (kd >= 1.4 ? 'Seus adversários vão lembrar deste ano.'
      : kd >= 1 ? 'Mais abates que mortes — um ano no positivo.'
        : 'Tem espaço para crescer — o próximo ano vai ser mais interessante.'),
    bestMonthLabel: 'Melhor mês',
    bestMonthLine: (wr, n) => `${wr}% de vitórias em ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    busiest: (month, n) => `Mês mais ativo — ${month}: ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    months: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
    topMapLabel: 'Mapa favorito',
    mapLine: (n, wr) => `${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })} · ${wr}% de vitórias`,
    bestMapLabel: 'Melhor win rate',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% de vitórias em ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    matchLabel: 'Partida do ano',
    matchTitle: (kills, map) => `${kills} ${pl('pt', kills, { one: 'abate', other: 'abates' })} em ${map}`,
    score: 'Placar',
    kda: 'K / D / A',
    streaksLabel: 'Sequências',
    winStreak: n => `${n} ${pl('pt', n, { one: 'vitória seguida', other: 'vitórias seguidas' })}`,
    winVerdict: n => (n >= 10 ? 'Foi imparável.' : n >= 5 ? 'Que sequência!' : 'Cada vitória conta.'),
    lossStreak: n => `Pior fase — ${n} ${pl('pt', n, { one: 'derrota seguida', other: 'derrotas seguidas' })}.`,
    lossNote: 'Acontece com todo mundo. O que importa é o que veio depois.',
    habitsLabel: 'Hábitos',
    dayLine: 'Você joga mais —',
    timeLine: 'Horário favorito —',
    days: ['aos domingos', 'às segundas', 'às terças', 'às quartas', 'às quintas', 'às sextas', 'aos sábados'],
    times: { morning: 'de manhã', day: 'à tarde', evening: 'à noite', night: 'de madrugada' },
    mateLabel: 'Parceiro do ano',
    mateLine: (n, wr) => `${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })} juntos, ${wr}% de vitórias`,
    titleLabel: 'Título do ano',
    summaryLabel: 'Seu ano em números',
    cells: {
      matches: 'Partidas', winRate: 'Vitórias', kd: 'K/D', adr: 'ADR', kills: 'Abates',
      headshots: 'Headshots', bestMatch: 'Partida do ano', streak: 'Vitórias seguidas',
    },
    download: 'Baixar imagem',
    copy: 'Copiar link',
    copied: 'Link copiado',
    copyFailed: 'Não deu para copiar — copie o endereço na barra do navegador',
    imageSaved: 'Imagem baixada',
    friend: 'Ver a retrospectiva de um amigo',
    friendPlaceholder: 'Nick do amigo',
  },
  es: {
    askTitle: 'Tu año en CS2',
    ask: 'Escribe un nick — te mostramos el resumen del año',
    nickAria: 'Nick de FACEIT',
    nickPlaceholder: 'Nick de FACEIT',
    show: 'Mostrar',
    loading: 'Preparando tu año…',
    loadingHint: 'Contando partidas, mapas y compañeros — tardará un par de segundos',
    notFound: 'Jugador no encontrado. Revisa el nick.',
    retry: 'Reintentar',
    noMatches: year => `No hubo partidas de CS2 en FACEIT en ${year}`,
    noMatchesHint: 'Pero el perfil sigue teniendo las estadísticas de todo el historial.',
    openProfile: 'Abrir perfil',
    story: 'Resumen del año',
    brand: year => `CS2 Form · Resumen ${year}`,
    prev: 'Diapositiva anterior',
    next: 'Siguiente diapositiva',
    slideOf: (i, n) => `Diapositiva ${i} de ${n}`,
    introYour: year => `tu ${year} en CS2`,
    levelElo: (level, elo) => `Nivel ${level} · ${elo} ELO`,
    tapHint: 'Toca la tarjeta o usa las flechas para avanzar',
    matchesLabel: 'Partidas este año',
    winsLine: (wins, wr) => `${wins} ${pl('es', wins, { one: 'victoria', other: 'victorias' })} — ${wr}%`,
    killsLine: (text, n) => `${text} ${pl('es', n, { one: 'baja', other: 'bajas' })} este año`,
    truncated: 'Más de 1000 partidas — el resumen cubre las últimas mil',
    formLabel: 'Tu puntería',
    kdHint: 'bajas por muerte',
    adrHint: 'daño por ronda',
    hsHint: 'bajas a la cabeza',
    formVerdict: kd => (kd >= 1.4 ? 'Tus rivales recordarán este año.'
      : kd >= 1 ? 'Más bajas que muertes — un año en positivo.'
        : 'Hay margen para mejorar — el año que viene será más interesante.'),
    bestMonthLabel: 'Mejor mes',
    bestMonthLine: (wr, n) => `${wr}% de victorias en ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    busiest: (month, n) => `Mes más activo — ${month}: ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    topMapLabel: 'Mapa favorito',
    mapLine: (n, wr) => `${n} ${pl('es', n, { one: 'partida', other: 'partidas' })} · ${wr}% de victorias`,
    bestMapLabel: 'Mejor winrate',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% de victorias en ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    matchLabel: 'Partida del año',
    matchTitle: (kills, map) => `${kills} ${pl('es', kills, { one: 'baja', other: 'bajas' })} en ${map}`,
    score: 'Marcador',
    kda: 'K / D / A',
    streaksLabel: 'Rachas',
    winStreak: n => `${n} ${pl('es', n, { one: 'victoria seguida', other: 'victorias seguidas' })}`,
    winVerdict: n => (n >= 10 ? 'Fuiste imparable.' : n >= 5 ? 'Una gran racha.' : 'Cada victoria cuenta.'),
    lossStreak: n => `Tu peor racha — ${n} ${pl('es', n, { one: 'derrota seguida', other: 'derrotas seguidas' })}.`,
    lossNote: 'Le pasa a todo el mundo. Lo que importa es lo que vino después.',
    habitsLabel: 'Hábitos',
    dayLine: 'Juegas más —',
    timeLine: 'Hora favorita —',
    days: ['los domingos', 'los lunes', 'los martes', 'los miércoles', 'los jueves', 'los viernes', 'los sábados'],
    times: { morning: 'por la mañana', day: 'por la tarde', evening: 'por la noche', night: 'de madrugada' },
    mateLabel: 'Compañero del año',
    mateLine: (n, wr) => `${n} ${pl('es', n, { one: 'partida', other: 'partidas' })} juntos, ${wr}% de victorias`,
    titleLabel: 'Título del año',
    summaryLabel: 'Tu año en números',
    cells: {
      matches: 'Partidas', winRate: 'Victorias', kd: 'K/D', adr: 'ADR', kills: 'Bajas',
      headshots: 'Headshots', bestMatch: 'Partida del año', streak: 'Racha de victorias',
    },
    download: 'Descargar imagen',
    copy: 'Copiar enlace',
    copied: 'Enlace copiado',
    copyFailed: 'No se pudo copiar — copia la dirección desde la barra del navegador',
    imageSaved: 'Imagen descargada',
    friend: 'Ver el resumen de un amigo',
    friendPlaceholder: 'Nick de tu amigo',
  },
  de: {
    askTitle: 'Dein CS2-Jahr',
    ask: 'Gib einen Nickname ein — wir zeigen dir den Jahresrückblick',
    nickAria: 'FACEIT-Nickname',
    nickPlaceholder: 'FACEIT-Nickname',
    show: 'Anzeigen',
    loading: 'Wir stellen dein Jahr zusammen…',
    loadingHint: 'Wir zählen Matches, Maps und Teammates — das dauert ein paar Sekunden',
    notFound: 'Spieler nicht gefunden. Prüf den Nickname.',
    retry: 'Nochmal versuchen',
    noMatches: year => `Keine CS2-Matches auf FACEIT im Jahr ${year}`,
    noMatchesHint: 'Im Profil findest du trotzdem die Stats der gesamten Zeit.',
    openProfile: 'Profil öffnen',
    story: 'Jahresrückblick',
    brand: year => `CS2 Form · Rückblick ${year}`,
    prev: 'Vorherige Folie',
    next: 'Nächste Folie',
    slideOf: (i, n) => `Folie ${i} von ${n}`,
    introYour: year => `dein ${year} in CS2`,
    levelElo: (level, elo) => `Level ${level} · ${elo} ELO`,
    tapHint: 'Tipp auf die Karte oder nutz die Pfeile zum Weiterblättern',
    matchesLabel: 'Matches in diesem Jahr',
    winsLine: (wins, wr) => `${wins} ${pl('de', wins, { one: 'Sieg', other: 'Siege' })} — ${wr}%`,
    killsLine: (text, n) => `${text} ${pl('de', n, { one: 'Kill', other: 'Kills' })} in diesem Jahr`,
    truncated: 'Über 1000 Matches — der Rückblick umfasst die letzten tausend',
    formLabel: 'Dein Aim',
    kdHint: 'Kills pro Tod',
    adrHint: 'Schaden pro Runde',
    hsHint: 'Kills per Headshot',
    formVerdict: kd => (kd >= 1.4 ? 'Deine Gegner werden sich an dieses Jahr erinnern.'
      : kd >= 1 ? 'Mehr Kills als Tode — ein Jahr im Plus.'
        : 'Luft nach oben — das nächste Jahr wird spannender.'),
    bestMonthLabel: 'Bester Monat',
    bestMonthLine: (wr, n) => `${wr}% Siege in ${n} ${pl('de', n, { one: 'Match', other: 'Matches' })}`,
    busiest: (month, n) => `Aktivster Monat — ${month}: ${n} ${pl('de', n, { one: 'Match', other: 'Matches' })}`,
    months: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    topMapLabel: 'Lieblingsmap',
    mapLine: (n, wr) => `${n} ${pl('de', n, { one: 'Match', other: 'Matches' })} · ${wr}% Siege`,
    bestMapLabel: 'Beste Winrate',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% Siege in ${n} ${pl('de', n, { one: 'Match', other: 'Matches' })}`,
    matchLabel: 'Match des Jahres',
    matchTitle: (kills, map) => `${kills} ${pl('de', kills, { one: 'Kill', other: 'Kills' })} auf ${map}`,
    score: 'Ergebnis',
    kda: 'K / D / A',
    streaksLabel: 'Serien',
    winStreak: n => `${n} ${pl('de', n, { one: 'Sieg', other: 'Siege' })} in Folge`,
    winVerdict: n => (n >= 10 ? 'Du warst nicht aufzuhalten.' : n >= 5 ? 'Starker Lauf.' : 'Jeder Sieg zählt.'),
    lossStreak: n => `Längste Pechsträhne — ${n} ${pl('de', n, { one: 'Niederlage', other: 'Niederlagen' })} in Folge.`,
    lossNote: 'Passiert jedem. Wichtig ist, was danach kam.',
    habitsLabel: 'Gewohnheiten',
    dayLine: 'Am häufigsten —',
    timeLine: 'Lieblingszeit —',
    days: ['sonntags', 'montags', 'dienstags', 'mittwochs', 'donnerstags', 'freitags', 'samstags'],
    times: { morning: 'morgens', day: 'nachmittags', evening: 'abends', night: 'nachts' },
    mateLabel: 'Teammate des Jahres',
    mateLine: (n, wr) => `${n} ${pl('de', n, { one: 'Match', other: 'Matches' })} zusammen, ${wr}% Siege`,
    titleLabel: 'Titel des Jahres',
    summaryLabel: 'Dein Jahr in Zahlen',
    cells: {
      matches: 'Matches', winRate: 'Siege', kd: 'K/D', adr: 'ADR', kills: 'Kills',
      headshots: 'Headshots', bestMatch: 'Match des Jahres', streak: 'Siege in Folge',
    },
    download: 'Bild herunterladen',
    copy: 'Link kopieren',
    copied: 'Link kopiert',
    copyFailed: 'Kopieren hat nicht geklappt — kopier die Adresse aus der Adresszeile',
    imageSaved: 'Bild heruntergeladen',
    friend: 'Rückblick eines Freundes ansehen',
    friendPlaceholder: 'Nickname deines Freundes',
  },
  pl: {
    askTitle: 'Twój rok w CS2',
    ask: 'Wpisz nick — pokażemy podsumowanie roku',
    nickAria: 'Nick na FACEIT',
    nickPlaceholder: 'Nick na FACEIT',
    show: 'Pokaż',
    loading: 'Składamy twój rok…',
    loadingHint: 'Liczymy mecze, mapy i kolegów z drużyny — to potrwa kilka sekund',
    notFound: 'Nie znaleziono gracza. Sprawdź nick.',
    retry: 'Spróbuj ponownie',
    noMatches: year => `W ${year} roku nie było meczów CS2 na FACEIT`,
    noMatchesHint: 'Ale w profilu są statystyki za cały czas.',
    openProfile: 'Otwórz profil',
    story: 'Podsumowanie roku',
    brand: year => `CS2 Form · Podsumowanie ${year}`,
    prev: 'Poprzedni slajd',
    next: 'Następny slajd',
    slideOf: (i, n) => `Slajd ${i} z ${n}`,
    introYour: year => `twój ${year} w CS2`,
    levelElo: (level, elo) => `Poziom ${level} · ${elo} ELO`,
    tapHint: 'Klikaj kartę albo strzałki, żeby przewijać',
    matchesLabel: 'Meczów w roku',
    winsLine: (wins, wr) => `${wins} ${pl('pl', wins, { one: 'wygrana', few: 'wygrane', many: 'wygranych', other: 'wygranej' })} — ${wr}%`,
    killsLine: (text, n) => `${text} ${pl('pl', n, { one: 'zabójstwo', few: 'zabójstwa', many: 'zabójstw', other: 'zabójstwa' })} w tym roku`,
    truncated: 'Ponad 1000 meczów — podsumowanie z ostatniego tysiąca',
    formLabel: 'Twoje strzelanie',
    kdHint: 'zabójstw na śmierć',
    adrHint: 'obrażeń na rundę',
    hsHint: 'zabójstw w głowę',
    formVerdict: kd => (kd >= 1.4 ? 'Rywale zapamiętają ten rok.'
      : kd >= 1 ? 'Więcej zabójstw niż śmierci — rok na plusie.'
        : 'Jest gdzie rosnąć — więc następny rok będzie ciekawszy.'),
    bestMonthLabel: 'Najlepszy miesiąc',
    bestMonthLine: (wr, n) => `${wr}% wygranych w ${n} ${pl('pl', n, { one: 'meczu', few: 'meczach', many: 'meczach', other: 'meczu' })}`,
    busiest: (month, n) => `Najaktywniejszy miesiąc — ${month}: ${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })}`,
    months: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'],
    topMapLabel: 'Ulubiona mapa',
    mapLine: (n, wr) => `${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })} · ${wr}% wygranych`,
    bestMapLabel: 'Najlepszy winrate',
    bestMapLine: (map, wr, n) => `${map}: ${wr}% wygranych w ${n} ${pl('pl', n, { one: 'meczu', few: 'meczach', many: 'meczach', other: 'meczu' })}`,
    matchLabel: 'Mecz roku',
    matchTitle: (kills, map) => `${kills} ${pl('pl', kills, { one: 'zabójstwo', few: 'zabójstwa', many: 'zabójstw', other: 'zabójstwa' })} na ${map}`,
    score: 'Wynik',
    kda: 'K / D / A',
    streaksLabel: 'Serie',
    winStreak: n => `${n} ${pl('pl', n, { one: 'wygrana', few: 'wygrane', many: 'wygranych', other: 'wygranej' })} z rzędu`,
    winVerdict: n => (n >= 10 ? 'Nie dało się cię zatrzymać.' : n >= 5 ? 'Świetny rozpęd.' : 'Każda wygrana się liczy.'),
    lossStreak: n => `Najdłuższa czarna seria — ${n} ${pl('pl', n, { one: 'porażka', few: 'porażki', many: 'porażek', other: 'porażki' })} z rzędu.`,
    lossNote: 'Zdarza się każdemu. Liczy się to, co było potem.',
    habitsLabel: 'Nawyki',
    dayLine: 'Najczęściej —',
    timeLine: 'Ulubiona pora —',
    days: ['w niedziele', 'w poniedziałki', 'we wtorki', 'w środy', 'w czwartki', 'w piątki', 'w soboty'],
    times: { morning: 'rano', day: 'po południu', evening: 'wieczorem', night: 'w nocy' },
    mateLabel: 'Teammate roku',
    mateLine: (n, wr) => `${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })} razem, ${wr}% wygranych`,
    titleLabel: 'Tytuł roku',
    summaryLabel: 'Twój rok w liczbach',
    cells: {
      matches: 'Mecze', winRate: 'Wygrane', kd: 'K/D', adr: 'ADR', kills: 'Zabójstwa',
      headshots: 'W głowę', bestMatch: 'Mecz roku', streak: 'Wygrane z rzędu',
    },
    download: 'Pobierz obrazek',
    copy: 'Kopiuj link',
    copied: 'Link skopiowany',
    copyFailed: 'Nie udało się skopiować — skopiuj adres z paska przeglądarki',
    imageSaved: 'Obrazek pobrany',
    friend: 'Zobacz podsumowanie znajomego',
    friendPlaceholder: 'Nick znajomego',
  },
  tr: {
    askTitle: "CS2'de yılın",
    ask: "Bir nick gir — yılın özetini gösterelim",
    nickAria: "FACEIT nick'i",
    nickPlaceholder: "FACEIT nick'i",
    show: "Göster",
    loading: "Yılını hazırlıyoruz…",
    loadingHint: "Maçları, haritaları ve takım arkadaşlarını sayıyoruz — birkaç saniye sürer",
    notFound: "Oyuncu bulunamadı. Nick'i kontrol et.",
    retry: "Tekrar dene",
    noMatches: year => `${year} yılında FACEIT'te CS2 maçı yok`,
    noMatchesHint: "Ama profilde tüm zamanların istatistikleri var.",
    openProfile: "Profili aç",
    story: "Yılın özeti",
    brand: year => `CS2 Form · ${year} Özeti`,
    prev: "Önceki slayt",
    next: "Sonraki slayt",
    slideOf: (i, n) => `Slayt ${i} / ${n}`,
    introYour: year => `CS2'de ${year} yılın`,
    levelElo: (level, elo) => `Seviye ${level} · ${elo} ELO`,
    tapHint: "İlerlemek için karta dokun ya da okları kullan",
    matchesLabel: "Bu yılki maçlar",
    winsLine: (wins, wr) => `${wins} galibiyet — %${wr}`,
    killsLine: (text, n) => `Bu yıl ${text} ${pl('tr', n, { other: 'kill' })}`,
    truncated: "1000'den fazla maç — özet son bin maça göre",
    formLabel: "Aim'in",
    kdHint: "ölüm başına kill",
    adrHint: "round başına hasar",
    hsHint: "kafadan kill",
    formVerdict: kd => (kd >= 1.4 ? "Rakiplerin bu yılı unutmayacak."
      : kd >= 1 ? "Kill'ler ölümlerden fazla — yıl artıda."
        : "Gelişecek yer var — demek ki gelecek yıl daha ilginç olacak."),
    bestMonthLabel: "En iyi ay",
    bestMonthLine: (wr, n) => `${n} maçta %${wr} galibiyet`,
    busiest: (month, n) => `En aktif ay — ${month}: ${n} maç`,
    months: ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"],
    topMapLabel: "Favori harita",
    mapLine: (n, wr) => `${n} maç · %${wr} galibiyet`,
    bestMapLabel: "En iyi winrate",
    bestMapLine: (map, wr, n) => `${map}: ${n} maçta %${wr} galibiyet`,
    matchLabel: "Yılın maçı",
    matchTitle: (kills, map) => `${map} haritasında ${kills} kill`,
    score: "Skor",
    kda: "K / D / A",
    streaksLabel: "Seriler",
    winStreak: n => `Üst üste ${n} galibiyet`,
    winVerdict: n => (n >= 10 ? "Seni durdurmak imkânsızdı." : n >= 5 ? "Harika bir seri." : "Her galibiyet önemli."),
    lossStreak: n => `En uzun kötü seri — üst üste ${n} mağlubiyet.`,
    lossNote: "Herkesin başına gelir. Önemli olan sonrasında ne olduğu.",
    habitsLabel: "Alışkanlıklar",
    dayLine: "En çok —",
    timeLine: "Favori zaman —",
    days: ["pazar günleri", "pazartesi günleri", "salı günleri", "çarşamba günleri", "perşembe günleri", "cuma günleri", "cumartesi günleri"],
    times: { morning: "sabahları", day: "öğleden sonraları", evening: "akşamları", night: "geceleri" },
    mateLabel: "Yılın takım arkadaşı",
    mateLine: (n, wr) => `Birlikte ${n} maç, %${wr} galibiyet`,
    titleLabel: "Yılın unvanı",
    summaryLabel: "Sayılarla yılın",
    cells: {
      matches: "Maç", winRate: "Galibiyet", kd: "K/D", adr: "ADR", kills: "Kill",
      headshots: "Headshot", bestMatch: "Yılın maçı", streak: "Üst üste galibiyet",
    },
    download: "Görseli indir",
    copy: "Linki kopyala",
    copied: "Link kopyalandı",
    copyFailed: "Kopyalanamadı — adresi tarayıcının adres çubuğundan kopyala",
    imageSaved: "Görsel indirildi",
    friend: "Bir arkadaşının özetine bak",
    friendPlaceholder: "Arkadaşının nick'i",
  },
}

// Свечение за карточкой: на каждом слайде два пятна (бирюзовое и фиолетовое) в новом месте.
// Координаты — в процентах от карточки. Слайдов больше, чем точек, — идём по кругу.
const GLOWS = [
  [[80, 10], [10, 95]],
  [[20, 15], [90, 85]],
  [[85, 80], [15, 10]],
  [[50, 0], [50, 105]],
  [[10, 60], [95, 25]],
  [[70, 95], [25, 5]],
]

// Анимация появления слайда. Только если человек не просил «меньше движения» в настройках системы.
const SLIDE_CSS = `
@media (prefers-reduced-motion: no-preference) {
  .wrapped-slide { animation: wrapped-in 0.45s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
}
@keyframes wrapped-in {
  from { opacity: 0; transform: translateY(14px) scale(0.985); }
  to { opacity: 1; transform: none; }
}`

// Главная: без ника — форма, с ником — история.
// App пересоздаёт страницу (key={nick}), поэтому при новом нике всё начинается с нуля.
export default function Wrapped({ nick }) {
  return nick ? <Story nick={nick} /> : <Ask />
}

function Ask() {
  const t = useT(T)
  return (
    <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
      <Sparkle />
      <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t.askTitle}</h1>
      <p className="text-soft">{t.ask}</p>
      <NickForm placeholder={t.nickPlaceholder} />
    </Card>
  )
}

// Поле ника + кнопка. Выбрали подсказку или нажали Enter — переходим к итогам этого игрока.
function NickForm({ placeholder }) {
  const t = useT(T)
  const [query, setQuery] = useState('')

  function open(name) {
    const clean = name.trim()
    if (clean) go(wrappedHref(clean))
  }

  return (
    <form onSubmit={e => { e.preventDefault(); open(query) }} className="flex w-full flex-wrap gap-3">
      <NickField type="search" value={query} onChange={setQuery} onPick={open}
        aria-label={t.nickAria} placeholder={placeholder} wrapperClassName="min-w-0 flex-1 basis-48"
        className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm outline-none placeholder:text-[#8A93A6] focus:border-accent/50" />
      <button type="submit"
        className="h-11 flex-none rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
        {t.show}
      </button>
    </form>
  )
}

// Загрузка итогов. res: null — грузим, { data } — пришли, { error } — ошибка.
function Story({ nick }) {
  const t = useT(T)
  const [res, setRes] = useState(null)
  const [attempt, setAttempt] = useState(0) // «Попробовать снова» увеличивает число — эффект запускается заново

  useEffect(() => {
    let ignore = false // станет true, если страница закрылась раньше, чем пришёл ответ
    // Часовой пояс — в минутах к востоку от UTC (Москва → 180). getTimezoneOffset() отдаёт с обратным знаком.
    const tz = -new Date().getTimezoneOffset()
    getJSON(`/api/player/${encodeURIComponent(nick)}/wrapped?tz=${tz}`)
      .then(data => { if (!ignore) setRes({ data }) })
      .catch(error => { if (!ignore) setRes({ error }) })
    return () => { ignore = true }
  }, [nick, attempt])

  function retry() {
    setRes(null)
    setAttempt(a => a + 1)
  }

  if (!res) return <Loading />

  if (res.error) {
    const notFound = res.error.status === 404
    return (
      <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
        <p className="font-display text-xl font-bold">{notFound ? t.notFound : res.error.message}</p>
        {notFound
          ? <NickForm placeholder={t.nickPlaceholder} />
          : <button type="button" onClick={retry}
              className="h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">{t.retry}</button>}
      </Card>
    )
  }

  const w = res.data
  if (!w.matches) {
    return (
      <Card className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-6 py-12 text-center sm:px-10">
        <Avatar src={w.avatar} size={88} />
        <p className="font-display text-2xl font-extrabold tracking-tight">{t.noMatches(w.year)}</p>
        <p className="text-soft">{t.noMatchesHint}</p>
        <a href={playerHref(w.nickname)}
          className="inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-semibold text-[#06110E]">
          {t.openProfile}
        </a>
      </Card>
    )
  }
  return <Slides w={w} />
}

function Loading() {
  const t = useT(T)
  return (
    <section role="status"
      className="relative flex min-h-[70vh] flex-col items-center justify-center gap-6 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] px-6 text-center backdrop-blur-xl">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full motion-safe:animate-pulse"
        style={{ background: 'radial-gradient(circle, rgba(61,245,208,0.16) 0%, transparent 65%)' }} />
      {/* Кольцо крутится, только если в системе не включено «меньше движения» */}
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true" className="relative motion-safe:animate-spin">
        <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--color-accent)" strokeWidth="6"
          strokeLinecap="round" strokeDasharray="163" strokeDashoffset="115" />
      </svg>
      <p className="relative font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{t.loading}</p>
      <p className="relative max-w-sm text-sm text-muted">{t.loadingHint}</p>
    </section>
  )
}

// --- Мелкие кусочки слайдов ---

// Маленькая подпись над главным текстом слайда.
function Label({ children }) {
  return <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">{children}</p>
}

// Огромное число. clamp: на телефоне шрифт меньше, на компьютере — до 8rem.
function Big({ children, className = '' }) {
  return (
    <p className={`font-display text-[clamp(4rem,20vw,8rem)] font-extrabold leading-none tracking-tight tabular-nums ${className}`}>
      {children}
    </p>
  )
}

// Крупное слово (название месяца, карты, звания) — чуть меньше числа, длинные слова переносятся.
function Word({ children, className = '' }) {
  return (
    <p className={`break-words font-display text-[clamp(2.5rem,11vw,5.5rem)] font-extrabold leading-[1.05] tracking-tight ${className}`}>
      {children}
    </p>
  )
}

// Плитка с цифрой: K/D, ADR и так далее.
// compact — для длинных значений («95 / 38 / 16»): шрифт меньше, чтобы не вылезать из плитки.
function Tile({ label, value, hint, compact = false }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 sm:px-5">
      <span className="text-sm text-muted">{label}</span>
      <span className={`break-words font-display font-extrabold tabular-nums ${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`}>{value}</span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  )
}

// --- Сама история ---

function Slides({ w }) {
  const t = useT(T)
  const { lang } = useLang()
  const titles = pick(WRAPPED_TITLES, lang)
  const [index, setIndex] = useState(0)
  const [shareMsg, setShareMsg] = useState('')

  const num = n => Math.round(n).toLocaleString(locale(lang)) // 12625 → «12 625» (с тонким пробелом)
  const pct = n => Math.round(n)
  const title = titles[w.title]

  // Список слайдов. Слайд без данных (null или 0) просто не попадает в список.
  const slides = [
    { key: 'intro', body: (
      <div className="flex flex-col items-center gap-6 text-center">
        <Avatar src={w.avatar} size={128} glow />
        <h1 className="font-display text-[clamp(2.25rem,9vw,4.5rem)] font-extrabold leading-[1.05] tracking-tight">
          <span className="break-all text-accent">{w.nickname}</span>,<br />{t.introYour(w.year)}
        </h1>
        <p className="text-lg text-soft">{t.levelElo(w.level, w.elo)}</p>
        <p className="text-sm text-muted">{t.tapHint}</p>
      </div>
    ) },
    { key: 'matches', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.matchesLabel}</Label>
        <Big>{num(w.matches)}</Big>
        <p className="font-display text-2xl font-bold sm:text-3xl">
          <span className="text-accent">{t.winsLine(w.wins, pct(w.win_rate))}</span>
        </p>
        <p className="text-lg text-soft">{t.killsLine(num(w.kills), w.kills)}</p>
        {w.truncated && <p className="text-sm text-muted">{t.truncated}</p>}
      </div>
    ) },
    { key: 'form', body: (
      <div className="flex flex-col gap-6">
        <Label>{t.formLabel}</Label>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
          <Tile label="K/D" value={w.kd.toFixed(2)} hint={t.kdHint} />
          <Tile label="ADR" value={w.adr.toFixed(1)} hint={t.adrHint} />
          <Tile label="HS%" value={`${pct(w.headshots)}%`} hint={t.hsHint} />
        </div>
        <p className="font-display text-xl font-bold sm:text-2xl">{t.formVerdict(w.kd)}</p>
      </div>
    ) },
    (w.best_month || w.busiest_month) && { key: 'months', body: (
      <div className="flex flex-col gap-5">
        {w.best_month && (
          <>
            <Label>{t.bestMonthLabel}</Label>
            <Word>{t.months[w.best_month.month - 1]}</Word>
            <p className="font-display text-2xl font-bold text-accent sm:text-3xl">
              {t.bestMonthLine(pct(w.best_month.win_rate), w.best_month.matches)}
            </p>
          </>
        )}
        {w.busiest_month && (
          <p className="text-lg text-soft">
            {t.busiest(t.months[w.busiest_month.month - 1], w.busiest_month.matches)}
          </p>
        )}
      </div>
    ) },
    (w.top_map || w.best_map) && { key: 'maps', body: (
      <div className="flex flex-col gap-5">
        {w.top_map && (
          <>
            <Label>{t.topMapLabel}</Label>
            <Word>{mapName(w.top_map.map)}</Word>
            <p className="text-lg text-soft">
              {t.mapLine(w.top_map.matches, pct(w.top_map.win_rate))} · K/D {w.top_map.kd.toFixed(2)}
            </p>
          </>
        )}
        {/* Лучшая карта — только если это не та же самая, что любимая */}
        {w.best_map && w.best_map.map !== w.top_map?.map && (
          <div className="mt-2 flex flex-col gap-1 rounded-2xl border border-rival/30 bg-rival/[0.06] px-5 py-4">
            <span className="text-sm font-semibold text-rival">{t.bestMapLabel}</span>
            <span className="font-display text-xl font-bold">
              {t.bestMapLine(mapName(w.best_map.map), pct(w.best_map.win_rate), w.best_map.matches)}
            </span>
          </div>
        )}
      </div>
    ) },
    w.best_match && { key: 'match', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.matchLabel}</Label>
        <Word>{t.matchTitle(w.best_match.kills, mapName(w.best_match.map))}</Word>
        <div className="flex flex-wrap items-center gap-3 text-soft">
          <ResultBadge win={w.best_match.result} />
          <span>{t.score} {w.best_match.score}</span>
          <span className="text-muted">·</span>
          <span>{new Date(w.best_match.played_at).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label={t.kda} compact value={`${w.best_match.kills} / ${w.best_match.deaths} / ${w.best_match.assists}`} />
          <Tile label="K/D" value={w.best_match.kd.toFixed(2)} />
          <Tile label="ADR" value={w.best_match.adr.toFixed(1)} />
          <Tile label="HS%" value={`${pct(w.best_match.headshots)}%`} />
        </div>
      </div>
    ) },
    (w.win_streak > 0 || w.loss_streak > 0) && { key: 'streaks', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.streaksLabel}</Label>
        {w.win_streak > 0 && (
          <>
            <Big className="text-accent">{w.win_streak}</Big>
            <p className="font-display text-2xl font-bold sm:text-3xl">{t.winStreak(w.win_streak)}</p>
            <p className="text-lg text-soft">{t.winVerdict(w.win_streak)}</p>
          </>
        )}
        {/* Серию поражений показываем спокойно: красная только цифра, и рядом всегда текст */}
        {w.loss_streak > 0 && (
          <p className="mt-2 border-t border-white/10 pt-5 text-soft">
            {t.lossStreak(w.loss_streak)} <span className="text-muted">{t.lossNote}</span>
          </p>
        )}
      </div>
    ) },
    { key: 'habits', body: (
      <div className="flex flex-col gap-5">
        <Label>{t.habitsLabel}</Label>
        <p className="text-lg text-soft">{t.dayLine}</p>
        <Word className="-mt-3">{t.days[w.fav_day]}</Word>
        {t.times[w.fav_time] && (
          <>
            <p className="mt-2 text-lg text-soft">{t.timeLine}</p>
            <Word className="-mt-3 text-rival">{t.times[w.fav_time]}</Word>
          </>
        )}
      </div>
    ) },
    w.mate && { key: 'mate', body: (
      <div className="flex flex-col items-center gap-5 text-center">
        <Label>{t.mateLabel}</Label>
        <Avatar src={w.mate.avatar} size={120} ring="rival" />
        <a href={playerHref(w.mate.nickname)}
          className="break-all font-display text-[clamp(2.25rem,9vw,4.5rem)] font-extrabold leading-none tracking-tight underline-offset-8 hover:text-rival hover:underline">
          {w.mate.nickname}
        </a>
        <p className="text-lg text-soft">{t.mateLine(w.mate.matches, pct(w.mate.win_rate))}</p>
      </div>
    ) },
    title && { key: 'title', body: (
      <div className="flex flex-col items-center gap-5 text-center">
        <Label>{t.titleLabel}</Label>
        <Medal />
        <p className="break-words font-display text-[clamp(2.75rem,13vw,7rem)] font-extrabold leading-none tracking-tight text-accent">
          {title[0]}
        </p>
        <p className="text-xl text-soft">{title[1]}</p>
      </div>
    ) },
    { key: 'summary', body: (
      <Summary w={w} title={title} num={num} pct={pct} onMsg={setShareMsg} msg={shareMsg} />
    ) },
  ].filter(Boolean)

  const total = slides.length
  const last = total - 1
  const prev = () => setIndex(i => Math.max(0, i - 1))
  const next = () => setIndex(i => Math.min(last, i + 1))

  // Стрелки ← и → на клавиатуре. Пока человек печатает в поле ника — не мешаем.
  useEffect(() => {
    function onKey(e) {
      if (e.target.closest?.('input, textarea')) return
      if (e.key === 'ArrowRight') setIndex(i => Math.min(last, i + 1))
      if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [last])

  // Нажатие на карточку: левая половина — назад, правая — вперёд.
  // Нажатия на ссылки, кнопки и поле ника не трогаем.
  function onCardClick(e) {
    if (e.target.closest('a, button, input, form, ul')) return
    const box = e.currentTarget.getBoundingClientRect()
    if (e.clientX - box.left < box.width / 2) prev()
    else next()
  }

  const slide = slides[index]
  const [accentAt, rivalAt] = GLOWS[index % GLOWS.length]

  return (
    <section aria-roledescription="carousel" aria-label={t.story} onClick={onCardClick}
      className="relative flex min-h-[70vh] cursor-pointer select-none flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] backdrop-blur-xl">
      <style>{SLIDE_CSS}</style>

      {/* Два пятна света; на каждом слайде переезжают на новое место (без анимации при «меньше движения») */}
      <Glow at={accentAt} color="rgba(61,245,208,0.17)" />
      <Glow at={rivalAt} color="rgba(169,155,255,0.13)" />

      {/* Полоски прогресса, как в сторис */}
      <div aria-hidden="true" className="relative flex gap-1.5 px-5 pt-5 sm:px-8 sm:pt-7">
        {slides.map((s, i) => (
          <span key={s.key} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <span className={`block h-full rounded-full bg-accent motion-safe:transition-[width] motion-safe:duration-500 ${
              i <= index ? 'w-full' : 'w-0'}`} />
          </span>
        ))}
      </div>
      <p className="relative px-5 pt-3 text-xs font-semibold uppercase tracking-wider text-muted sm:px-8">
        {t.brand(w.year)}
      </p>

      {/* Сам слайд. key — новый слайд создаётся заново, и анимация появления проигрывается снова */}
      <div key={slide.key} role="group" aria-roledescription="slide" aria-label={t.slideOf(index + 1, total)}
        aria-live="polite"
        className="wrapped-slide relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-10 sm:px-12">
        {slide.body}
      </div>

      <div className="relative flex items-center justify-between gap-3 px-5 pb-5 sm:px-8 sm:pb-7">
        <NavButton label={t.prev} onClick={prev} disabled={index === 0} back />
        <span className="text-sm tabular-nums text-muted" aria-hidden="true">{index + 1} / {total}</span>
        <NavButton label={t.next} onClick={next} disabled={index === last} />
      </div>
    </section>
  )
}

function Glow({ at, color }) {
  return (
    <div aria-hidden="true"
      className="pointer-events-none absolute h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full motion-safe:transition-all motion-safe:duration-700 motion-safe:ease-out"
      style={{ left: `${at[0]}%`, top: `${at[1]}%`, background: `radial-gradient(circle, ${color} 0%, transparent 65%)` }} />
  )
}

function NavButton({ label, onClick, disabled, back = false }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white hover:border-accent/50 hover:text-accent disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-white">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {back ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
      </svg>
    </button>
  )
}

// Последний слайд: все главные цифры, картинка, ссылка и итоги друга.
function Summary({ w, title, num, pct, msg, onMsg }) {
  const t = useT(T)
  const { lang } = useLang()

  const cells = [
    [t.cells.matches, num(w.matches)],
    [t.cells.winRate, `${pct(w.win_rate)}%`],
    [t.cells.kd, w.kd.toFixed(2)],
    [t.cells.adr, w.adr.toFixed(1)],
    [t.cells.kills, num(w.kills)],
    [t.cells.headshots, `${pct(w.headshots)}%`],
    w.best_match && [t.cells.bestMatch, `${w.best_match.kills} · ${mapName(w.best_match.map)}`],
    w.win_streak > 0 && [t.cells.streak, w.win_streak],
  ].filter(Boolean)

  function flash(text) {
    onMsg(text)
    setTimeout(() => onMsg(''), 2500)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      flash(t.copied)
    } catch {
      flash(t.copyFailed)
    }
  }

  // Картинка: на телефоне — меню «Поделиться», на компьютере — скачиваем файл (как в Profile.jsx).
  async function shareImage() {
    const blob = await drawWrappedCard(w, lang)
    const file = new File([blob], `${w.nickname}-${w.year}-cs2form.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${w.nickname} — CS2 Form ${w.year}`, url: window.location.href })
      } catch {
        // человек закрыл меню «Поделиться» — это не ошибка
      }
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = file.name
    a.click()
    URL.revokeObjectURL(a.href)
    flash(t.imageSaved)
  }

  const btn = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold'
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <Label>{t.summaryLabel}</Label>
          <p className="break-all font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{w.nickname}</p>
        </div>
        {title && (
          <span className="rounded-full border border-accent/35 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent">
            {title[0]}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cells.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <dt className="truncate text-xs text-muted">{label}</dt>
            <dd className="truncate font-display text-2xl font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={shareImage} className={`${btn} bg-accent text-[#06110E]`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          {t.download}
        </button>
        <button type="button" onClick={copyLink} className={`${btn} border border-white/10 bg-white/[0.04] text-soft hover:text-white`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
          {t.copy}
        </button>
        <a href={playerHref(w.nickname)} className={`${btn} border border-white/10 bg-white/[0.04] text-soft hover:text-white`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
          </svg>
          {t.openProfile}
        </a>
        {msg && <span role="status" className="text-sm text-accent">{msg}</span>}
      </div>

      <div className="flex flex-col gap-2 border-t border-white/10 pt-5">
        <span className="text-sm text-muted">{t.friend}</span>
        <NickForm placeholder={t.friendPlaceholder} />
      </div>
    </div>
  )
}

// Значок звания года — медаль.
function Medal() {
  return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3h8l-2.5 6h-3z" />
      <circle cx="12" cy="15" r="6" />
      <path d="M12 12l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" />
    </svg>
  )
}

// Искорка над формой «Введи ник».
function Sparkle() {
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
    </svg>
  )
}
