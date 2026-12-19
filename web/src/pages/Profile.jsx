import { Fragment, useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Avatar, Card, EloChart, FormStreak, LevelRing, ResultBadge, Segmented, StatCard, StyleBar } from '../components/ui'
import MapStats from '../components/MapStats'
import MatchDetails from '../components/MatchDetails'
import Teammates from '../components/Teammates'
import Inventory from '../components/Inventory'
import Badges from '../components/Badges'
import PlayerCard from '../components/PlayerCard'
import NickField from '../components/NickField'
import { MATCH_WORDS, mapName, plural } from '../format'
import { enPlural, locale, pl, useLang, useT } from '../lang'
import { ROLES } from '../roles'
import { compareHref, go, pageHref, playerHref, wrappedHref } from '../route'
import { drawPlayerCard } from '../shareCard'
import ProLike from '../components/ProLike'
import EloGoal from '../components/EloGoal'
import OverlayLink from '../components/OverlayLink'
import Activity from '../components/Activity'
import { HomeBody, HomeHero } from '../components/Home'
import { useAuth } from '../useAuth'

// Год для кнопки «Итоги года» — берём один раз при загрузке модуля.
const YEAR = new Date().getFullYear()

const T = {
  ru: {
    recent: n => `Последние ${n} ${plural(n, MATCH_WORDS)}`,
    allTime: 'Всё время',
    allTimeCard: 'За всё время',
    trackLimit: 'сейчас отслеживается слишком много игроков, попробуй позже',
    linkCopied: 'Ссылка скопирована',
    copyFailed: 'Не удалось скопировать — скопируй адрес из строки браузера',
    imageSaved: 'Картинка скачана',
    searchAria: 'Найти игрока по нику',
    nickPlaceholder: 'Ник на FACEIT',
    loading: 'Загрузка…',
    find: 'Найти',
    notFound: 'Игрок не найден. Проверь ник.',
    faceitSr: '(открыть профиль на FACEIT в новой вкладке)',
    compareWith: nick => `Сравнить с ${nick}`,
    compareOther: 'Сравнить с другим игроком',
    compare: 'Сравнить',
    link: 'Ссылка',
    image: 'Картинка',
    wrapped: year => `Итоги ${year}`,
    matchesOnFaceit: n => `${n} ${plural(n, MATCH_WORDS)} на FACEIT`,
    periodLabel: 'Период статистики',
    allTimeNote: 'Всё время — включая матчи CS:GO',
    lastMatch: date => `Последний матч — ${date}`,
    staleTitle: 'Форма устарела.',
    staleText: (date, days) => `Последний матч сыгран ${date} — ${days} ${plural(days, ['день', 'дня', 'дней'])} назад.`,
    staleNote: 'Эти цифры показывают, как игрок играл тогда, а не сейчас.',
    winRate: 'Винрейт',
    headshots: 'Хедшоты',
    eloHistory: 'История ELO',
    tracked: 'ELO отслеживается',
    loginToTrack: 'Войди, чтобы следить за ELO',
    saving: 'Сохраняю…',
    track: 'Следить за ELO',
    failed: err => `Не удалось: ${err}`,
    chartTracked: 'ELO записывается раз в час. График появится, когда ELO изменится — после следующих матчей.',
    chartAuthed: 'Нажми «Следить за ELO» — сайт будет записывать ELO игрока каждый час и рисовать график.',
    chartGuest: 'Войди в аккаунт и нажми «Следить за ELO» — сайт будет записывать ELO игрока каждый час.',
    playStyle: 'Стиль игры',
    sectionsLabel: 'Разделы профиля',
    fewMatches: "Мало матчей для роли",
    sections: { overview: 'Обзор', progress: 'Прогресс', style: 'Стиль', maps: 'Карты', matches: 'Матчи', mates: 'С кем играет', inventory: 'Инвентарь' },
    awpKills: 'Убийства с AWP',
    entry: 'Первым в бой',
    entryValue: n => `${n}% раундов`,
    entrySuccess: 'Выигрывает первую дуэль',
    flashes: 'Флешки срабатывают',
    clutch: 'Клатчи 1 на 1',
    recentMatches: 'Последние матчи',
    matchesError: 'Не удалось загрузить матчи. Попробуй позже.',
    noMatches: 'Матчей CS2 пока нет.',
    map: 'Карта',
    result: 'Результат',
    score: 'Счёт',
    date: 'Дата',
    details: 'Подробности',
    detailsAria: map => `Подробности матча на ${map}`,
  },
  en: {
    recent: n => `Last ${n} ${enPlural(n, 'match', 'matches')}`,
    allTime: 'All time',
    allTimeCard: 'All time',
    trackLimit: 'too many players are being tracked right now, try again later',
    linkCopied: 'Link copied',
    copyFailed: "Couldn't copy — copy the address from the browser bar",
    imageSaved: 'Image downloaded',
    searchAria: 'Find a player by nickname',
    nickPlaceholder: 'FACEIT nickname',
    loading: 'Loading…',
    find: 'Search',
    notFound: 'Player not found. Check the nickname.',
    faceitSr: '(open FACEIT profile in a new tab)',
    compareWith: nick => `Compare with ${nick}`,
    compareOther: 'Compare with another player',
    compare: 'Compare',
    link: 'Link',
    image: 'Image',
    wrapped: year => `${year} Wrapped`,
    matchesOnFaceit: n => `${n} ${enPlural(n, 'match', 'matches')} on FACEIT`,
    periodLabel: 'Stats period',
    allTimeNote: 'All time — including CS:GO matches',
    lastMatch: date => `Last match — ${date}`,
    staleTitle: 'Form is outdated.',
    staleText: (date, days) => `Last match played on ${date} — ${days} ${enPlural(days, 'day', 'days')} ago.`,
    staleNote: 'These numbers show how the player played back then, not now.',
    winRate: 'Win rate',
    headshots: 'Headshots',
    eloHistory: 'ELO history',
    tracked: 'ELO is tracked',
    loginToTrack: 'Sign in to track ELO',
    saving: 'Saving…',
    track: 'Track ELO',
    failed: err => `Failed: ${err}`,
    chartTracked: 'ELO is recorded every hour. The chart will appear once ELO changes — after the next matches.',
    chartAuthed: 'Click “Track ELO” — the site will record this player’s ELO every hour and draw a chart.',
    chartGuest: 'Sign in and click “Track ELO” — the site will record this player’s ELO every hour.',
    playStyle: 'Play style',
    sectionsLabel: 'Profile sections',
    fewMatches: "Too few matches for a role",
    sections: { overview: 'Overview', progress: 'Progress', style: 'Style', maps: 'Maps', matches: 'Matches', mates: 'Plays with', inventory: 'Inventory' },
    awpKills: 'AWP kills',
    entry: 'Opens the round',
    entryValue: n => `${n}% of rounds`,
    entrySuccess: 'Wins the opening duel',
    flashes: 'Successful flashes',
    clutch: '1v1 clutches',
    recentMatches: 'Recent matches',
    matchesError: "Couldn't load matches. Try again later.",
    noMatches: 'No CS2 matches yet.',
    map: 'Map',
    result: 'Result',
    score: 'Score',
    date: 'Date',
    details: 'Details',
    detailsAria: map => `Match details on ${map}`,
  },
  uz: {
    recent: n => `So'nggi ${n} o'yin`,
    allTime: 'Barcha vaqt',
    allTimeCard: 'Barcha vaqt uchun',
    trackLimit: "hozir juda ko'p o'yinchi kuzatilmoqda, keyinroq urinib ko'r",
    linkCopied: 'Havola nusxalandi',
    copyFailed: "Nusxalab bo'lmadi — manzilni brauzer satridan nusxala",
    imageSaved: 'Rasm yuklab olindi',
    searchAria: "O'yinchini nik bo'yicha topish",
    nickPlaceholder: 'FACEIT nik',
    loading: 'Yuklanmoqda…',
    find: 'Topish',
    notFound: "O'yinchi topilmadi. Nikni tekshir.",
    faceitSr: '(FACEIT profilini yangi oynada ochish)',
    compareWith: nick => `${nick} bilan solishtirish`,
    compareOther: "Boshqa o'yinchi bilan solishtirish",
    compare: 'Solishtirish',
    link: 'Havola',
    image: 'Rasm',
    wrapped: year => `${year} yakunlari`,
    matchesOnFaceit: n => `FACEIT'da ${n} ta o'yin`,
    periodLabel: 'Statistika davri',
    allTimeNote: "Barcha vaqt — CS:GO o'yinlari bilan birga",
    lastMatch: date => `Oxirgi o'yin — ${date}`,
    staleTitle: 'Forma eskirgan.',
    staleText: (date, days) => `Oxirgi o'yin ${date} kuni o'ynalgan — ${days} kun oldin.`,
    staleNote: "Bu raqamlar o'yinchi hozir emas, o'shanda qanday o'ynaganini ko'rsatadi.",
    winRate: 'Winrate',
    headshots: 'Headshotlar',
    eloHistory: 'ELO tarixi',
    tracked: 'ELO kuzatilmoqda',
    loginToTrack: 'ELO ni kuzatish uchun kir',
    saving: 'Saqlanmoqda…',
    track: "ELO'ni kuzatish",
    failed: err => `Bo'lmadi: ${err}`,
    chartTracked: "ELO har soatda yoziladi. Grafik ELO o'zgarganda — keyingi o'yinlardan so'ng paydo bo'ladi.",
    chartAuthed: "«ELO ni kuzatish» tugmasini bos — sayt o'yinchining ELO sini har soatda yozib, grafik chizadi.",
    chartGuest: "Akkauntga kir va «ELO ni kuzatish» tugmasini bos — sayt o'yinchining ELO sini har soatda yozib boradi.",
    playStyle: "O'yin uslubi",
    sectionsLabel: "Profil bo'limlari",
    fewMatches: "Rol uchun o'yinlar kam",
    sections: { overview: 'Umumiy', progress: 'Rivojlanish', style: 'Uslub', maps: 'Xaritalar', matches: "O'yinlar", mates: 'Kim bilan o\'ynaydi', inventory: 'Inventar' },
    awpKills: 'AWP bilan killar',
    entry: 'Jangni birinchi boshlaydi',
    entryValue: n => `raundlarning ${n}%`,
    entrySuccess: 'Birinchi duelni yutadi',
    flashes: 'Fleshlar ishlaydi',
    clutch: '1v1 clutchlar',
    recentMatches: "So'nggi o'yinlar",
    matchesError: "O'yinlarni yuklab bo'lmadi. Keyinroq urinib ko'r.",
    noMatches: "Hozircha CS2 o'yinlari yo'q.",
    map: 'Xarita',
    result: 'Natija',
    score: 'Hisob',
    date: 'Sana',
    details: 'Batafsil',
    detailsAria: map => `${map} xaritasidagi o'yin tafsilotlari`,
  },
  uk: {
    recent: n => `Останні ${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })}`,
    allTime: 'Весь час',
    allTimeCard: 'За весь час',
    trackLimit: 'зараз відстежується забагато гравців, спробуй пізніше',
    linkCopied: 'Посилання скопійовано',
    copyFailed: 'Не вдалося скопіювати — скопіюй адресу з рядка браузера',
    imageSaved: 'Картинку завантажено',
    searchAria: 'Знайти гравця за ніком',
    nickPlaceholder: 'Нік на FACEIT',
    loading: 'Завантаження…',
    find: 'Знайти',
    notFound: 'Гравця не знайдено. Перевір нік.',
    faceitSr: '(відкрити профіль на FACEIT у новій вкладці)',
    compareWith: nick => `Порівняти з ${nick}`,
    compareOther: 'Порівняти з іншим гравцем',
    compare: 'Порівняти',
    link: 'Посилання',
    image: 'Картинка',
    wrapped: year => `Підсумки ${year}`,
    matchesOnFaceit: n => `${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })} на FACEIT`,
    periodLabel: 'Період статистики',
    allTimeNote: 'Весь час — разом із матчами CS:GO',
    lastMatch: date => `Останній матч — ${date}`,
    staleTitle: 'Форма застаріла.',
    staleText: (date, days) => `Останній матч зіграно ${date} — ${days} ${pl('uk', days, { one: 'день', few: 'дні', many: 'днів', other: 'дня' })} тому.`,
    staleNote: 'Ці цифри показують, як гравець грав тоді, а не зараз.',
    winRate: 'Вінрейт',
    headshots: 'Хедшоти',
    eloHistory: 'Історія ELO',
    tracked: 'ELO відстежується',
    loginToTrack: 'Увійди, щоб стежити за ELO',
    saving: 'Зберігаю…',
    track: 'Стежити за ELO',
    failed: err => `Не вдалося: ${err}`,
    chartTracked: 'ELO записується щогодини. Графік з’явиться, коли ELO зміниться — після наступних матчів.',
    chartAuthed: 'Натисни «Стежити за ELO» — сайт записуватиме ELO гравця щогодини й малюватиме графік.',
    chartGuest: 'Увійди в акаунт і натисни «Стежити за ELO» — сайт записуватиме ELO гравця щогодини.',
    playStyle: 'Стиль гри',
    sectionsLabel: 'Розділи профілю',
    fewMatches: "Замало матчів для ролі",
    sections: { overview: 'Огляд', progress: 'Прогрес', style: 'Стиль', maps: 'Карти', matches: 'Матчі', mates: 'З ким грає', inventory: 'Інвентар' },
    awpKills: 'Вбивства з AWP',
    entry: 'Першим у бій',
    entryValue: n => `${n}% раундів`,
    entrySuccess: 'Виграє першу дуель',
    flashes: 'Флешки спрацьовують',
    clutch: 'Клатчі 1 на 1',
    recentMatches: 'Останні матчі',
    matchesError: 'Не вдалося завантажити матчі. Спробуй пізніше.',
    noMatches: 'Матчів CS2 поки немає.',
    map: 'Карта',
    result: 'Результат',
    score: 'Рахунок',
    date: 'Дата',
    details: 'Деталі',
    detailsAria: map => `Деталі матчу на ${map}`,
  },
  pt: {
    recent: n => `Últimas ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    allTime: 'Todo o tempo',
    allTimeCard: 'Todo o tempo',
    trackLimit: 'tem jogadores demais sendo acompanhados agora, tente de novo mais tarde',
    linkCopied: 'Link copiado',
    copyFailed: 'Não deu para copiar — copie o endereço da barra do navegador',
    imageSaved: 'Imagem baixada',
    searchAria: 'Buscar jogador pelo nick',
    nickPlaceholder: 'Nick na FACEIT',
    loading: 'Carregando…',
    find: 'Buscar',
    notFound: 'Jogador não encontrado. Confira o nick.',
    faceitSr: '(abrir perfil da FACEIT em nova aba)',
    compareWith: nick => `Comparar com ${nick}`,
    compareOther: 'Comparar com outro jogador',
    compare: 'Comparar',
    link: 'Link',
    image: 'Imagem',
    wrapped: year => `Retrospectiva ${year}`,
    matchesOnFaceit: n => `${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })} na FACEIT`,
    periodLabel: 'Período das estatísticas',
    allTimeNote: 'Todo o tempo — incluindo partidas de CS:GO',
    lastMatch: date => `Última partida — ${date}`,
    staleTitle: 'Forma desatualizada.',
    staleText: (date, days) => `Última partida jogada em ${date} — há ${days} ${pl('pt', days, { one: 'dia', other: 'dias' })}.`,
    staleNote: 'Esses números mostram como o jogador jogava naquela época, não agora.',
    winRate: 'Win rate',
    headshots: 'Headshots',
    eloHistory: 'Histórico de ELO',
    tracked: 'ELO acompanhado',
    loginToTrack: 'Entre para acompanhar o ELO',
    saving: 'Salvando…',
    track: 'Acompanhar ELO',
    failed: err => `Falhou: ${err}`,
    chartTracked: 'O ELO é registrado a cada hora. O gráfico aparece quando o ELO mudar — depois das próximas partidas.',
    chartAuthed: 'Clique em “Acompanhar ELO” — o site vai registrar o ELO desse jogador a cada hora e desenhar um gráfico.',
    chartGuest: 'Entre na conta e clique em “Acompanhar ELO” — o site vai registrar o ELO desse jogador a cada hora.',
    playStyle: 'Estilo de jogo',
    sectionsLabel: 'Seções do perfil',
    fewMatches: "Poucas partidas para definir a função",
    sections: { overview: 'Visão geral', progress: 'Progresso', style: 'Estilo', maps: 'Mapas', matches: 'Partidas', mates: 'Joga com', inventory: 'Inventário' },
    awpKills: 'Kills de AWP',
    entry: 'Abre o round',
    entryValue: n => `${n}% dos rounds`,
    entrySuccess: 'Vence o primeiro duelo',
    flashes: 'Flashes eficazes',
    clutch: 'Clutches 1v1',
    recentMatches: 'Partidas recentes',
    matchesError: 'Não foi possível carregar as partidas. Tente mais tarde.',
    noMatches: 'Ainda não há partidas de CS2.',
    map: 'Mapa',
    result: 'Resultado',
    score: 'Placar',
    date: 'Data',
    details: 'Detalhes',
    detailsAria: map => `Detalhes da partida em ${map}`,
  },
  es: {
    recent: n => `Últimas ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    allTime: 'Todo el tiempo',
    allTimeCard: 'Todo el tiempo',
    trackLimit: 'ahora mismo se siguen demasiados jugadores, inténtalo más tarde',
    linkCopied: 'Enlace copiado',
    copyFailed: 'No se pudo copiar — copia la dirección de la barra del navegador',
    imageSaved: 'Imagen descargada',
    searchAria: 'Buscar jugador por nick',
    nickPlaceholder: 'Nick de FACEIT',
    loading: 'Cargando…',
    find: 'Buscar',
    notFound: 'Jugador no encontrado. Revisa el nick.',
    faceitSr: '(abrir perfil de FACEIT en una pestaña nueva)',
    compareWith: nick => `Comparar con ${nick}`,
    compareOther: 'Comparar con otro jugador',
    compare: 'Comparar',
    link: 'Enlace',
    image: 'Imagen',
    wrapped: year => `Resumen ${year}`,
    matchesOnFaceit: n => `${n} ${pl('es', n, { one: 'partida', other: 'partidas' })} en FACEIT`,
    periodLabel: 'Periodo de estadísticas',
    allTimeNote: 'Todo el tiempo — incluye partidas de CS:GO',
    lastMatch: date => `Última partida — ${date}`,
    staleTitle: 'La forma está desactualizada.',
    staleText: (date, days) => `Última partida jugada el ${date} — hace ${days} ${pl('es', days, { one: 'día', other: 'días' })}.`,
    staleNote: 'Estos números muestran cómo jugaba entonces, no ahora.',
    winRate: 'Winrate',
    headshots: 'Headshots',
    eloHistory: 'Historial de ELO',
    tracked: 'ELO en seguimiento',
    loginToTrack: 'Inicia sesión para seguir el ELO',
    saving: 'Guardando…',
    track: 'Seguir ELO',
    failed: err => `Error: ${err}`,
    chartTracked: 'El ELO se registra cada hora. La gráfica aparecerá cuando cambie el ELO — tras las próximas partidas.',
    chartAuthed: 'Pulsa «Seguir ELO» — la web registrará el ELO del jugador cada hora y dibujará una gráfica.',
    chartGuest: 'Inicia sesión y pulsa «Seguir ELO» — la web registrará el ELO del jugador cada hora.',
    playStyle: 'Estilo de juego',
    sectionsLabel: 'Secciones del perfil',
    fewMatches: "Pocas partidas para un rol",
    sections: { overview: 'Resumen', progress: 'Progreso', style: 'Estilo', maps: 'Mapas', matches: 'Partidas', mates: 'Juega con', inventory: 'Inventario' },
    awpKills: 'Kills con AWP',
    entry: 'Abre la ronda',
    entryValue: n => `${n}% de las rondas`,
    entrySuccess: 'Gana el primer duelo',
    flashes: 'Flashes efectivas',
    clutch: 'Clutches 1v1',
    recentMatches: 'Partidas recientes',
    matchesError: 'No se pudieron cargar las partidas. Inténtalo más tarde.',
    noMatches: 'Aún no hay partidas de CS2.',
    map: 'Mapa',
    result: 'Resultado',
    score: 'Marcador',
    date: 'Fecha',
    details: 'Detalles',
    detailsAria: map => `Detalles de la partida en ${map}`,
  },
  de: {
    recent: n => `Letzte ${n} ${pl('de', n, { one: 'Spiel', other: 'Spiele' })}`,
    allTime: 'Gesamt',
    allTimeCard: 'Gesamt',
    trackLimit: 'gerade werden zu viele Spieler verfolgt, versuch es später nochmal',
    linkCopied: 'Link kopiert',
    copyFailed: 'Kopieren hat nicht geklappt — kopier die Adresse aus der Browserleiste',
    imageSaved: 'Bild heruntergeladen',
    searchAria: 'Spieler per Nickname suchen',
    nickPlaceholder: 'Nickname',
    loading: 'Lädt…',
    find: 'Suchen',
    notFound: 'Spieler nicht gefunden. Prüf den Nickname.',
    faceitSr: '(FACEIT-Profil in neuem Tab öffnen)',
    compareWith: nick => `Mit ${nick} vergleichen`,
    compareOther: 'Mit anderem Spieler vergleichen',
    compare: 'Vergleichen',
    link: 'Link',
    image: 'Bild',
    wrapped: year => `Jahresrückblick ${year}`,
    matchesOnFaceit: n => `${n} ${pl('de', n, { one: 'Spiel', other: 'Spiele' })} auf FACEIT`,
    periodLabel: 'Statistikzeitraum',
    allTimeNote: 'Gesamt — inklusive CS:GO-Spiele',
    lastMatch: date => `Letztes Spiel — ${date}`,
    staleTitle: 'Form ist veraltet.',
    staleText: (date, days) => `Letztes Spiel am ${date} — vor ${days} ${pl('de', days, { one: 'Tag', other: 'Tagen' })}.`,
    staleNote: 'Diese Zahlen zeigen, wie der Spieler damals gespielt hat, nicht jetzt.',
    winRate: 'Winrate',
    headshots: 'Headshots',
    eloHistory: 'ELO-Verlauf',
    tracked: 'ELO wird verfolgt',
    loginToTrack: 'Melde dich an, um ELO zu verfolgen',
    saving: 'Speichere…',
    track: 'ELO verfolgen',
    failed: err => `Fehlgeschlagen: ${err}`,
    chartTracked: 'ELO wird stündlich gespeichert. Das Diagramm erscheint, sobald sich das ELO ändert — nach den nächsten Spielen.',
    chartAuthed: 'Klick auf „ELO verfolgen“ — die Seite speichert das ELO des Spielers stündlich und zeichnet ein Diagramm.',
    chartGuest: 'Melde dich an und klick auf „ELO verfolgen“ — die Seite speichert das ELO des Spielers stündlich.',
    playStyle: 'Spielstil',
    sectionsLabel: 'Profilbereiche',
    fewMatches: "Zu wenige Matches für eine Rolle",
    sections: { overview: 'Übersicht', progress: 'Fortschritt', style: 'Stil', maps: 'Maps', matches: 'Matches', mates: 'Spielt mit', inventory: 'Inventar' },
    awpKills: 'AWP-Kills',
    entry: 'Eröffnet die Runde',
    entryValue: n => `${n}% der Runden`,
    entrySuccess: 'Gewinnt das Opening-Duell',
    flashes: 'Erfolgreiche Flashes',
    clutch: '1v1-Clutches',
    recentMatches: 'Letzte Spiele',
    matchesError: 'Spiele konnten nicht geladen werden. Versuch es später nochmal.',
    noMatches: 'Noch keine CS2-Spiele.',
    map: 'Map',
    result: 'Ergebnis',
    score: 'Spielstand',
    date: 'Datum',
    details: 'Details',
    detailsAria: map => `Spieldetails auf ${map}`,
  },
  pl: {
    recent: n => `Ostatnie ${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })}`,
    allTime: 'Ogółem',
    allTimeCard: 'Ogółem',
    trackLimit: 'teraz śledzimy zbyt wielu graczy, spróbuj później',
    linkCopied: 'Link skopiowany',
    copyFailed: 'Nie udało się skopiować — skopiuj adres z paska przeglądarki',
    imageSaved: 'Obrazek pobrany',
    searchAria: 'Znajdź gracza po nicku',
    nickPlaceholder: 'Nick na FACEIT',
    loading: 'Ładowanie…',
    find: 'Szukaj',
    notFound: 'Nie znaleziono gracza. Sprawdź nick.',
    faceitSr: '(otwórz profil FACEIT w nowej karcie)',
    compareWith: nick => `Porównaj z ${nick}`,
    compareOther: 'Porównaj z innym graczem',
    compare: 'Porównaj',
    link: 'Link',
    image: 'Obrazek',
    wrapped: year => `Podsumowanie ${year}`,
    matchesOnFaceit: n => `${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })} na FACEIT`,
    periodLabel: 'Okres statystyk',
    allTimeNote: 'Ogółem — razem z meczami CS:GO',
    lastMatch: date => `Ostatni mecz — ${date}`,
    staleTitle: 'Forma jest nieaktualna.',
    staleText: (date, days) => `Ostatni mecz rozegrany ${date} — ${days} ${pl('pl', days, { one: 'dzień', few: 'dni', many: 'dni', other: 'dnia' })} temu.`,
    staleNote: 'Te liczby pokazują, jak gracz grał wtedy, a nie teraz.',
    winRate: 'Winrate',
    headshots: 'Headshoty',
    eloHistory: 'Historia ELO',
    tracked: 'ELO jest śledzone',
    loginToTrack: 'Zaloguj się, żeby śledzić ELO',
    saving: 'Zapisuję…',
    track: 'Śledź ELO',
    failed: err => `Nie udało się: ${err}`,
    chartTracked: 'ELO zapisujemy co godzinę. Wykres pojawi się, gdy ELO się zmieni — po kolejnych meczach.',
    chartAuthed: 'Kliknij „Śledź ELO” — strona będzie co godzinę zapisywać ELO gracza i rysować wykres.',
    chartGuest: 'Zaloguj się i kliknij „Śledź ELO” — strona będzie co godzinę zapisywać ELO gracza.',
    playStyle: 'Styl gry',
    sectionsLabel: 'Sekcje profilu',
    fewMatches: "Za mało meczów, by określić rolę",
    sections: { overview: 'Przegląd', progress: 'Postępy', style: 'Styl', maps: 'Mapy', matches: 'Mecze', mates: 'Gra z', inventory: 'Ekwipunek' },
    awpKills: 'Kille z AWP',
    entry: 'Otwiera rundę',
    entryValue: n => `${n}% rund`,
    entrySuccess: 'Wygrywa pierwszy pojedynek',
    flashes: 'Skuteczne flashe',
    clutch: 'Clutche 1v1',
    recentMatches: 'Ostatnie mecze',
    matchesError: 'Nie udało się wczytać meczów. Spróbuj później.',
    noMatches: 'Nie ma jeszcze meczów CS2.',
    map: 'Mapa',
    result: 'Rezultat',
    score: 'Wynik',
    date: 'Data',
    details: 'Szczegóły',
    detailsAria: map => `Szczegóły meczu na ${map}`,
  },
  tr: {
    recent: n => `Son ${n} maç`,
    allTime: 'Tüm zamanlar',
    allTimeCard: 'Tüm zamanlar',
    trackLimit: 'şu anda çok fazla oyuncu takip ediliyor, sonra tekrar dene',
    linkCopied: 'Link kopyalandı',
    copyFailed: 'Kopyalanamadı — adresi tarayıcı çubuğundan kopyala',
    imageSaved: 'Görsel indirildi',
    searchAria: 'Oyuncuyu nickten bul',
    nickPlaceholder: 'FACEIT nicki',
    loading: 'Yükleniyor…',
    find: 'Ara',
    notFound: 'Oyuncu bulunamadı. Nicki kontrol et.',
    faceitSr: '(FACEIT profilini yeni sekmede aç)',
    compareWith: nick => `${nick} ile karşılaştır`,
    compareOther: 'Başka bir oyuncuyla karşılaştır',
    compare: 'Karşılaştır',
    link: 'Link',
    image: 'Görsel',
    wrapped: year => `${year} Özeti`,
    matchesOnFaceit: n => `FACEIT'te ${n} maç`,
    periodLabel: 'İstatistik dönemi',
    allTimeNote: 'Tüm zamanlar — CS:GO maçları dahil',
    lastMatch: date => `Son maç — ${date}`,
    staleTitle: 'Form güncel değil.',
    staleText: (date, days) => `Son maç ${date} tarihinde oynandı — ${days} gün önce.`,
    staleNote: 'Bu rakamlar oyuncunun şimdi değil, o zaman nasıl oynadığını gösteriyor.',
    winRate: 'Kazanma oranı',
    headshots: 'Headshot',
    eloHistory: 'ELO geçmişi',
    tracked: 'ELO takip ediliyor',
    loginToTrack: 'ELO takibi için giriş yap',
    saving: 'Kaydediliyor…',
    track: "ELO'yu takip et",
    failed: err => `Başarısız: ${err}`,
    chartTracked: 'ELO her saat kaydediliyor. Grafik, ELO değişince — sonraki maçlardan sonra görünecek.',
    chartAuthed: `“ELO takip et” butonuna bas — site oyuncunun ELO'sunu her saat kaydedip grafik çizecek.`,
    chartGuest: `Giriş yap ve “ELO takip et” butonuna bas — site oyuncunun ELO'sunu her saat kaydedecek.`,
    playStyle: 'Oyun tarzı',
    sectionsLabel: 'Profil bölümleri',
    fewMatches: "Rol için maç sayısı az",
    sections: { overview: 'Genel bakış', progress: 'Gelişim', style: 'Stil', maps: 'Haritalar', matches: 'Maçlar', mates: 'Birlikte oynadıkları', inventory: 'Envanter' },
    awpKills: 'AWP killeri',
    entry: 'Raundu açar',
    entryValue: n => `%${n} raund`,
    entrySuccess: 'İlk düelloyu kazanır',
    flashes: 'Başarılı flaşlar',
    clutch: '1v1 clutch',
    recentMatches: 'Son maçlar',
    matchesError: 'Maçlar yüklenemedi. Sonra tekrar dene.',
    noMatches: 'Henüz CS2 maçı yok.',
    map: 'Harita',
    result: 'Sonuç',
    score: 'Skor',
    date: 'Tarih',
    details: 'Detaylar',
    detailsAria: map => `${map} maç detayları`,
  },
}


// Округляем так же, как показываем: если на экране цифры равны, стрелку не рисуем.
function trend(recent, all, digits) {
  const r = Number(recent.toFixed(digits))
  const a = Number(all.toFixed(digits))
  if (r === a) return undefined
  return r > a ? 'up' : 'down'
}

// Форма старше этого — предупреждаем: игрок давно не играл, цифры уже не про текущую игру.
const STALE_DAYS = 30

// Меньше матчей — роль не показываем: по 2–3 играм её не определить.
const MIN_ROLE_MATCHES = 10

// Разделы профиля по порядку. Первый — открыт по умолчанию.
const SECTIONS = ['overview', 'progress', 'style', 'maps', 'matches', 'mates', 'inventory']

// Старые названия разделов (ссылки, которыми уже поделились) и похожие слова → нынешний раздел.
const SECTION_ALIASES = { elo: 'progress', card: 'style', pro: 'style', prolike: 'style', teammates: 'mates' }

function sectionFromURL() {
  const tab = new URLSearchParams(window.location.search).get('tab')
  const id = SECTION_ALIASES[tab] ?? tab
  return SECTIONS.includes(id) ? id : SECTIONS[0]
}
const DAY = 24 * 60 * 60 * 1000

// Сервер отдаёт ссылку на FACEIT с /ru/. Русскому сайту — русский FACEIT, остальным — английский.
function faceitLink(url, lang) {
  return lang === 'ru' ? url : url.replace('faceit.com/ru/', 'faceit.com/en/')
}

function formatDay(iso, lang) {
  return new Date(iso).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long' })
}

function formatDate(iso, lang) {
  return new Date(iso).toLocaleString(locale(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// nick — ник из адреса (#player/<ник>). Пустой — показываем только поиск.
export default function Profile({ nick }) {
  const t = useT(T)
  const roles = useT(ROLES)
  const { lang } = useLang()
  const { me, token, authed } = useAuth()
  const [query, setQuery] = useState('')
  const [player, setPlayer] = useState(null)
  const [history, setHistory] = useState([])
  const [matches, setMatches] = useState(null)
  const [matchesError, setMatchesError] = useState(false)
  const [period, setPeriod] = useState('recent')
  const [loading, setLoading] = useState(Boolean(nick))
  const [error, setError] = useState('')
  // Какой ник искать. Каждый поиск — новый объект, поэтому повторный поиск
  // того же ника тоже перезапускает загрузку. null — ещё ничего не искали.
  // Если ник пришёл в адресе — сразу ищем его.
  const [search, setSearch] = useState(() => (nick ? { nick } : null))
  // Время открытия страницы — для «N дней назад». Берём один раз: в отрисовке Date.now() нельзя.
  const [now] = useState(() => Date.now())
  // Кнопка «Следить за ELO»: null — пока не нажимали (берём player.tracked), иначе результат нажатия.
  const [tracking, setTracking] = useState({ state: null, error: '' })
  // Раскрытый матч и уже загруженные таблицы матчей: { [id]: данные | 'loading' | { error } }.
  const [openMatch, setOpenMatch] = useState(null)
  const [details, setDetails] = useState({})
  // Открытый раздел профиля. Берём из адреса (?tab=maps), чтобы ссылкой можно было поделиться сразу на раздел.
  const [section, setSection] = useState(sectionFromURL)
  // Подсказка после «Ссылка» / «Картинка»: '' — ничего не показываем.
  const [shareMsg, setShareMsg] = useState('')

  // Эффект «синхронизирует» страницу с выбранным ником: ник сменился — загружаем заново.
  // Состояние меняем только в .then/.catch — то есть когда пришёл ответ сервера.
  useEffect(() => {
    if (!search) return
    let ignore = false // станет true, если пользователь успел начать новый поиск
    const name = encodeURIComponent(search.nick)

    // Строго по очереди: запрос профиля записывает текущий ELO в базу,
    // и история должна уже его увидеть.
    getJSON(`/api/player/${name}`)
      .then(p => getJSON(`/api/player/${name}/history`).then(h => [p, h]))
      .then(([p, h]) => {
        if (ignore) return
        setPlayer(p)
        setHistory(h.history)
        // Матчи приходят вместе с профилем. null — FACEIT их не отдал, профиль всё равно показываем.
        setMatches(p.matches)
        setMatchesError(p.matches === null)
      })
      .catch(e => {
        if (ignore) return
        setError(e.message)
        setPlayer(null)
      })
      .finally(() => { if (!ignore) setLoading(false) })

    // Функция очистки: React вызовет её перед следующим запуском эффекта.
    return () => { ignore = true }
  }, [search])

  // Сменить раздел: адрес меняем без перехода (replaceState) — страница не перезагружается и не уходит в историю.
  function chooseSection(id) {
    setSection(id)
    const url = new URL(window.location.href)
    if (id === SECTIONS[0]) url.searchParams.delete('tab')
    else url.searchParams.set('tab', id)
    window.history.replaceState(null, '', url)
  }

  function onSubmit(e) {
    e.preventDefault()
    openPlayer(query.trim())
  }

  // Новый ник — меняем адрес (App пересоздаст страницу и загрузит игрока).
  // Тот же ник, что в адресе, — адрес не меняется, поэтому просто загружаем заново.
  function openPlayer(name) {
    if (!name) return
    if (name === nick) startSearch(name)
    else go(playerHref(name))
  }

  function startSearch(name) {
    setLoading(true)
    setError('')
    setMatches(null)
    setMatchesError(false)
    setTracking({ state: null, error: '' })
    setOpenMatch(null)
    setSearch({ nick: name })
  }

  const s = player?.stats

  // Кнопка «Сравнить»: вошёл и указал ник — сравниваем себя с этим игроком (сразу, без ввода).
  // Не вошёл — открываем сравнение, где первый игрок уже заполнен. На своём профиле кнопку не показываем.
  const myNick = me?.faceit_nickname || ''
  const isMe = player && myNick.toLowerCase() === player.nickname.toLowerCase()
  const compareLink = !player || isMe ? null
    : myNick ? compareHref(myNick, player.nickname) : compareHref(player.nickname, '')
  const recent = player?.recent
  // Если формы нет (recent = null), показываем «всё время» без переключателя.
  const showRecent = Boolean(recent) && period === 'recent'
  // Подпись берём из реального числа матчей: у новичка их может быть меньше 20.
  const periods = recent ? [
    { value: 'recent', label: t.recent(recent.matches) },
    { value: 'all', label: t.allTime },
  ] : []
  const cur = showRecent ? recent : s

  const tracked = tracking.state === 'on' || (tracking.state === null && player?.tracked)
  async function track() {
    setTracking({ state: 'saving', error: '' })
    try {
      await authed(`/api/track/${encodeURIComponent(player.nickname)}`, { method: 'POST' })
      setTracking({ state: 'on', error: '' })
    } catch (e) {
      setTracking({
        state: null,
        error: e.message === 'tracking limit reached'
          ? t.trackLimit
          : e.message,
      })
    }
  }

  function flash(text) {
    setShareMsg(text)
    setTimeout(() => setShareMsg(''), 2500)
  }

  const shareURL = player ? `${window.location.origin}${playerHref(player.nickname)}` : ''

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareURL)
      flash(t.linkCopied)
    } catch {
      flash(t.copyFailed)
    }
  }

  // Картинка-карточка: на телефоне открываем меню «Поделиться», на компьютере — скачиваем файл.
  async function shareImage() {
    const label = showRecent ? periods[0].label : t.allTimeCard
    const blob = await drawPlayerCard(player, cur, label, lang)
    const file = new File([blob], `${player.nickname}-cs2form.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${player.nickname} — CS2 Form`, url: shareURL })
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

  // Раскрыть/свернуть матч. Таблицу грузим только при первом раскрытии, потом берём из details.
  function toggleMatch(id) {
    if (openMatch === id) {
      setOpenMatch(null)
      return
    }
    setOpenMatch(id)
    if (details[id] && !details[id].error) return
    setDetails(d => ({ ...d, [id]: 'loading' }))
    getJSON(`/api/match/${encodeURIComponent(id)}`)
      .then(m => setDetails(d => ({ ...d, [id]: m })))
      .catch(e => setDetails(d => ({ ...d, [id]: { error: e.message } })))
  }

  // Сколько дней назад сыгран последний матч (null — матчей нет).
  const lastDays = recent?.last_played ? Math.floor((now - new Date(recent.last_played)) / DAY) : null
  const stale = lastDays !== null && lastDays > STALE_DAYS

  return (
    <div className="flex flex-col gap-7">
      {/* Главная (ника в адресе нет): сначала — что это за сайт. */}
      {!nick && <HomeHero />}
      <form onSubmit={onSubmit} className="flex gap-2 sm:gap-3">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A93A6" strokeWidth="2"
            strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <NickField type="search" value={query} onChange={setQuery} onPick={openPlayer}
            aria-label={t.searchAria} placeholder={t.nickPlaceholder}
            className="w-full bg-transparent text-sm outline-none placeholder:text-[#8A93A6]" />
        </label>
        <button type="submit" disabled={loading}
          className="h-11 flex-none whitespace-nowrap rounded-xl bg-accent px-4 text-sm font-semibold text-[#06110E] disabled:opacity-60 sm:px-5">
          {loading ? t.loading : t.find}
        </button>
      </form>

      {error && (
        <Card className="px-6 py-5 text-soft">
          {error.includes('not found') ? t.notFound : error}
        </Card>
      )}

      {!nick && !player && !loading && !error && <HomeBody />}

      {player && (
        <>
          <Card className="flex flex-col items-center gap-5 p-5 text-center sm:flex-row sm:flex-wrap sm:justify-between sm:gap-8 sm:p-9 sm:text-left">
            <div className="flex w-full min-w-0 flex-col items-center gap-4 sm:w-auto sm:flex-1 sm:basis-72 sm:flex-row sm:flex-wrap sm:gap-6">
              <Avatar src={player.avatar} size={88} glow />
              <div className="flex w-full min-w-0 flex-col items-center gap-2.5 sm:w-auto sm:flex-1 sm:basis-56 sm:items-start">
                <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                  <h1 className="min-w-0 break-all font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{player.nickname}</h1>
                  <span className="rounded-lg bg-white/5 px-2.5 py-1 text-sm font-semibold uppercase text-soft">
                    {player.country}
                  </span>
                </div>
                {/* Кнопки — отдельной строкой: так они не теснят блок с ELO справа.
                    -ml-2.5: текст первой кнопки встаёт ровно под ником (у кнопок свой отступ px-2.5). */}
                <div className="flex flex-wrap items-center justify-center gap-x-1 sm:-ml-2.5 sm:justify-start">
                  {player.faceit_url && (
                    <a href={faceitLink(player.faceit_url, lang)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-white">
                      FACEIT
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                      </svg>
                      <span className="sr-only">{t.faceitSr}</span>
                    </a>
                  )}
                  {compareLink && (
                    <a href={compareLink} aria-label={myNick ? t.compareWith(myNick) : t.compareOther}
                      title={myNick ? t.compareWith(myNick) : t.compare}
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-accent">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                      </svg>
                      {t.compare}
                    </a>
                  )}
                  <button type="button" onClick={copyLink} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
                    </svg>
                    {t.link}
                  </button>
                  <button type="button" onClick={shareImage} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-soft hover:text-white">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" />
                      <path d="M21 15l-5-5L5 21" />
                    </svg>
                    {t.image}
                  </button>
                  {/* Итоги года этого игрока — сезонная фишка, отдельная страница /wrapped/<ник>. */}
                  <a href={wrappedHref(player.nickname)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-accent hover:underline">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" />
                    </svg>
                    {t.wrapped(YEAR)}
                  </a>
                  {shareMsg && <span role="status" className="text-sm text-accent">{shareMsg}</span>}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                  {/* По паре матчей роль — случайность: до MIN_ROLE_MATCHES честно пишем, что рано. */}
                  {s.matches >= MIN_ROLE_MATCHES ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3.5 py-2 text-sm font-semibold text-accent">
                      {roles[player.role] ?? player.role}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-white/10 px-3.5 py-2 text-sm font-semibold text-muted">
                      {t.fewMatches}
                    </span>
                  )}
                  <span className="text-sm text-muted">{t.matchesOnFaceit(s.matches)}</span>
                  {matches?.length > 0 && <FormStreak results={matches.slice(0, 5).map(m => m.result)} />}
                </div>
              </div>
            </div>
            <div className="w-full min-w-0 border-t border-white/10 pt-5 text-left sm:w-auto sm:flex-none sm:border-0 sm:pt-0">
              <LevelRing level={player.level} elo={player.elo} aside={
                <div className="flex flex-col items-end sm:items-start">
                  <span className="text-sm text-muted">ELO</span>
                  <span className="font-display text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">{player.elo}</span>
                </div>
              } />
            </div>
          </Card>

          <Badges badges={player.badges} />

          {/* Разделы профиля: вместо длинной ленты — выбираешь, что смотреть. Выбор хранится в адресе (?tab=maps). */}
          <div role="tablist" aria-label={t.sectionsLabel}
            className="grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1 sm:grid-cols-4 md:flex md:overflow-x-auto">
            {SECTIONS.map(id => (
              <button key={id} type="button" role="tab" aria-selected={section === id}
                onClick={() => chooseSection(id)}
                className={`min-h-11 rounded-xl px-1.5 py-1 text-[13px] font-semibold leading-tight transition-colors sm:text-sm md:h-11 md:flex-none md:whitespace-nowrap md:px-4 md:py-0 ${
                  section === id ? 'bg-accent/15 text-accent' : 'text-muted hover:text-white'}`}>
                {t.sections[id]}
              </button>
            ))}
          </div>

          {section === 'overview' && (
            <>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {recent && (
                    <Segmented label={t.periodLabel} options={periods} value={period} onChange={setPeriod} />
                  )}
                  {!showRecent && <span className="text-sm text-muted">{t.allTimeNote}</span>}
                  {showRecent && lastDays !== null && !stale && (
                    <span className="text-sm text-muted">{t.lastMatch(formatDay(recent.last_played, lang))}</span>
                  )}
                </div>
                {showRecent && stale && (
                  <Card className="flex items-start gap-3 border-loss/30 px-5 py-4 text-sm">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-loss)" strokeWidth="2"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 flex-none">
                      <path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                    </svg>
                    <span className="text-soft">
                      <span className="font-semibold text-loss">{t.staleTitle}</span>{' '}
                      {t.staleText(formatDay(recent.last_played, lang), lastDays)}{' '}
                      {t.staleNote}
                    </span>
                  </Card>
                )}
                <div className="flex flex-wrap gap-4">
                  <StatCard label={t.winRate} value={`${Math.round(cur.win_rate)}%`}
                    trend={showRecent ? trend(recent.win_rate, s.win_rate, 0) : undefined} />
                  <StatCard label="K/D" value={cur.kd.toFixed(2)}
                    trend={showRecent ? trend(recent.kd, s.kd, 2) : undefined} />
                  <StatCard label="ADR" value={cur.adr.toFixed(1)}
                    trend={showRecent ? trend(recent.adr, s.adr, 1) : undefined} />
                  <StatCard label={t.headshots} value={`${Math.round(cur.headshots)}%`}
                    trend={showRecent ? trend(recent.headshots, s.headshots, 0) : undefined} neutral />
                </div>
              </div>

              <Card className="flex min-w-0 flex-col gap-5 p-5 sm:p-7">
                <h2 className="font-display text-xl font-bold">{t.playStyle}</h2>
                <StyleBar label={t.awpKills} value={`${Math.round(s.sniper_rate * 100)}%`} percent={s.sniper_rate * 100} />
                <StyleBar label={t.entry} value={t.entryValue(Math.round(s.entry_rate * 100))} percent={s.entry_rate * 100} />
                <StyleBar label={t.entrySuccess} value={`${Math.round(s.entry_success * 100)}%`} percent={s.entry_success * 100} />
                <StyleBar label={t.flashes} value={`${Math.round(s.flash_success * 100)}%`} percent={s.flash_success * 100} />
                <StyleBar label={t.clutch} value={`${Math.round(s.clutch_1v1 * 100)}%`} percent={s.clutch_1v1 * 100} />
              </Card>
            </>
          )}

          {section === 'progress' && (
            <div className="flex flex-col gap-4">
            <Card className="flex min-w-0 flex-col gap-5 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">{t.eloHistory}</h2>
                {tracked ? (
                  <span className="inline-flex h-11 items-center gap-2 text-sm font-semibold text-accent">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                    {t.tracked}
                  </span>
                ) : !token ? (
                  <a href={pageHref('friends')}
                    className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-soft hover:text-white">
                    {t.loginToTrack}
                  </a>
                ) : (
                  <button type="button" onClick={track} disabled={tracking.state === 'saving'}
                    className="h-11 rounded-xl border border-accent/40 px-4 text-sm font-semibold text-accent hover:bg-accent/10 disabled:opacity-60">
                    {tracking.state === 'saving' ? t.saving : t.track}
                  </button>
                )}
              </div>
              {tracking.error && <p className="text-sm text-loss">{t.failed(tracking.error)}</p>}
              {/* Пока точек меньше двух, график пустой — вместо большой рамки одна строка. */}
              {history.length >= 2
                ? <EloChart points={history} />
                : <p className="text-sm text-muted">{tracked ? t.chartTracked : token ? t.chartAuthed : t.chartGuest}</p>}
              <EloGoal key={player.nickname} nickname={player.nickname} elo={player.elo} history={history} isMe={isMe} />
            </Card>
            {/* Календарь активности и «сейчас и в прошлом» — грузятся, только когда раздел открыли. */}
            <Activity key={`act-${player.nickname}`} nickname={player.nickname} />
            {/* Виджет для OBS нужен только самому стримеру — в чужих профилях не показываем. */}
            {isMe && <Card className="p-5 sm:p-7"><OverlayLink nickname={player.nickname} /></Card>}
            </div>
          )}

          {section === 'style' && (
            <div className="flex flex-col gap-4">
              <PlayerCard player={player} />
              <ProLike nick={player.nickname} />
            </div>
          )}
          {section === 'maps' && <MapStats maps={player.maps} recentMaps={player.recent_maps} />}
          {/* Тиммейты и инвентарь грузятся отдельно, только когда раздел открыли. */}
          {section === 'mates' && <Teammates key={player.nickname} nickname={player.nickname} />}
          {section === 'inventory' && <Inventory key={`inv-${player.nickname}`} nickname={player.nickname} />}

          {section === 'matches' && (
            <Card className="flex flex-col gap-5 p-4 sm:p-7">
              <h2 className="font-display text-xl font-bold">{t.recentMatches}</h2>
              {matchesError && <p className="text-sm text-muted">{t.matchesError}</p>}
              {!matchesError && !matches && <p className="text-sm text-muted">{t.loading}</p>}
              {matches?.length === 0 && <p className="text-sm text-muted">{t.noMatches}</p>}
              {matches?.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm sm:min-w-[640px]">
                    <thead>
                      <tr className="text-left text-muted">
                        <th scope="col" className="px-2 py-3 font-medium">{t.map}</th>
                        <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">{t.result}</th>
                        <th scope="col" className="px-1.5 py-3 font-medium sm:px-2">{t.score}</th>
                        <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">K–D</th>
                        <th scope="col" className="px-1.5 py-3 font-medium sm:px-2">K/D</th>
                        <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">ADR</th>
                        <th scope="col" className="hidden px-2 py-3 font-medium sm:table-cell">{t.date}</th>
                        <th scope="col" className="px-2 py-3"><span className="sr-only">{t.details}</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map(m => (
                        <Fragment key={m.id}>
                        <tr className="border-t border-white/5">
                          <td className="px-1.5 py-3.5 sm:px-2">
                            <span className="font-semibold">{mapName(m.map)}</span>
                            <span className="block text-xs text-muted sm:hidden">{formatDate(m.played_at, lang)}</span>
                          </td>
                          <td className="hidden px-2 py-3.5 sm:table-cell"><ResultBadge win={m.result} /></td>
                          <td className="px-1.5 py-3.5 sm:px-2">
                            <span className="mb-1 block sm:hidden"><ResultBadge win={m.result} /></span>
                            <span className={`whitespace-nowrap tabular-nums ${m.result ? 'text-accent' : 'text-loss'}`}>{m.score}</span>
                          </td>
                          <td className="hidden px-2 py-3.5 tabular-nums sm:table-cell">{m.kills}–{m.deaths}</td>
                          <td className="px-1.5 py-3.5 tabular-nums sm:px-2">
                            {m.kd.toFixed(2)}
                            <span className="block text-xs text-muted sm:hidden">{m.kills}–{m.deaths} · ADR {m.adr.toFixed(0)}</span>
                          </td>
                          <td className="hidden px-2 py-3.5 tabular-nums sm:table-cell">{m.adr.toFixed(1)}</td>
                          <td className="hidden px-2 py-3.5 text-soft sm:table-cell">{formatDate(m.played_at, lang)}</td>
                          <td className="py-1.5 pl-1 text-right sm:px-2">
                            <button type="button" onClick={() => toggleMatch(m.id)} aria-expanded={openMatch === m.id}
                              aria-label={t.detailsAria(mapName(m.map))}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-white/5 hover:text-white">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                                className={`transition-transform ${openMatch === m.id ? 'rotate-180' : ''}`}>
                                <path d="M6 9l6 6 6-6" />
                              </svg>
                            </button>
                          </td>
                        </tr>
                        {openMatch === m.id && (
                          <tr>
                            <td colSpan={8} className="px-0 pb-4">
                              <MatchDetails data={details[m.id]} playerId={player.player_id} />
                            </td>
                          </tr>
                        )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  )
}
