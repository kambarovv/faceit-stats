import { useEffect, useState } from 'react'
import { useAuth } from '../useAuth'
import { Card, Segmented } from '../components/ui'
import { ROLES } from '../roles'
import { useT, useLang, locale } from '../lang'
import NickField from '../components/NickField'
import { compareHref, pageHref, playerHref } from '../route'

// recentKey — рейтинг за последние матчи. У энтри, снайпера и клатчера его нет:
// в данных матчей FACEIT этих показателей нет, поэтому они всегда «за всё время».
// Названия и подписи карточек — в T.boards (по ключу), здесь только логика.
// Карточку «Лучший снайпер» показываем, только если у лидера от 15% убийств с AWP — иначе снайперов в компании нет.
const MIN_SNIPER = 15

const BOARDS = [
  { key: 'kd', recentKey: 'kd_recent', fmt: v => v.toFixed(2) },
  { key: 'entry_success', fmt: v => `${Math.round(v)}%` },
  { key: 'sniper_rate', fmt: v => `${Math.round(v)}%` },
  { key: 'clutch_1v1', fmt: v => `${Math.round(v)}%` },
  { key: 'utility_damage', fmt: v => v.toFixed(1) },
  // Рост ELO не зависит от переключателя: всегда последние 7 дней из нашей истории.
  { key: 'elo_week', fmt: signed, growth: true },
  // Инвентарь — тоже без переключателя: последняя проверка на сайте (из нашей базы).
  { key: 'inventory', fmt: v => `$${v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2)}`, inventory: true },
]

const T = {
  ru: {
    boards: {
      kd: { title: 'Лучший райфлер', metric: 'K/D' },
      entry_success: { title: 'Лучший энтри', metric: 'Выигранные первые дуэли' },
      sniper_rate: { title: 'Лучший снайпер', metric: 'Доля убийств с AWP' },
      clutch_1v1: { title: 'Лучший клатчер', metric: 'Выигранные клатчи 1 на 1' },
      utility_damage: { title: 'Лучший саппорт', metric: 'Урон гранатами за раунд' },
      elo_week: { title: 'Больше всех вырос', metric: 'Изменение ELO' },
      inventory: { title: 'Самый дорогой инвентарь', metric: 'Стоимость инвентаря CS2' },
    },
    inventoryLast: 'по последней проверке',
    noInventory: 'Ни у кого из друзей ещё не открывали инвентарь — открой его в профиле, раздел «Инвентарь».',
    periods: { recent: 'Последние матчи', all: 'Всё время' },
    errors: {
      'friends limit reached (20)': 'Максимум 20 друзей',
    },
    notFound: 'Игрок не найден. Проверь ник.',
    title: 'Друзья',
    noNick: "Тебя нет в рейтинге: укажи свой ник FACEIT в",
    noNickLink: "настройках",
    subtitle: 'Кто лучший в вашей компании — по ролям',
    lobbyNote: 'Друзья играют на разных уровнях, а FACEIT подбирает соперников по ELO. Поэтому K/D, первые дуэли и клатчи сравниваем с учётом уровня соперников: мелкое «≈» — значение в лобби самого сильного из вас, места — по нему.',
    friendNick: 'Ник друга на FACEIT',
    adding: 'Добавляю…',
    add: 'Добавить',
    loading: 'Загружаю статистику друзей…',
    empty: 'Пока никого нет. Добавь друга по нику на FACEIT.',
    periodLabel: 'Период рейтинга',
    byRole: 'Рейтинг по ролям',
    periodRecent: 'последние матчи (до 20)',
    periodAll: 'за всё время',
    since: day => `с ${day}`,
    week: 'за 7 дней',
    noHistory: 'Истории ELO пока нет — она копится раз в час.',
    noMatches: 'нет матчей',
    allPlayers: 'Все игроки',
    player: 'Игрок',
    level: 'Уровень',
    role: 'Роль',
    kdRecent: 'последние матчи',
    kdAll: 'всё время',
    actions: 'Действия',
    you: 'вы',
    compareLabel: nick => `Сравнить себя с ${nick}`,
    compareTitle: 'Сравнить со мной',
    removeLabel: nick => `Удалить ${nick} из друзей`,
    overtakesTitle: 'Обгоны за неделю',
    theyPassed: (nick, their, mine) => `${nick} теперь выше тебя по ELO: ${their} против твоих ${mine}`,
    youPassed: (nick, mine, their) => `Ты теперь выше ${nick} по ELO: ${mine} против ${their}`,
  },
  en: {
    boards: {
      kd: { title: 'Top Rifler', metric: 'K/D' },
      entry_success: { title: 'Top Entry', metric: 'Opening duels won' },
      sniper_rate: { title: 'Top Sniper', metric: 'AWP kill share' },
      clutch_1v1: { title: 'Top Clutcher', metric: '1v1 clutches won' },
      utility_damage: { title: 'Top Support', metric: 'Utility damage per round' },
      elo_week: { title: 'Biggest climber', metric: 'ELO change' },
      inventory: { title: 'Most valuable inventory', metric: 'CS2 inventory value' },
    },
    inventoryLast: 'last check',
    noInventory: 'Nobody here has had their inventory checked yet — open it on a profile, in the Inventory section.',
    periods: { recent: 'Recent matches', all: 'All time' },
    errors: {
      'friends limit reached (20)': 'You can have up to 20 friends',
    },
    notFound: 'Player not found. Check the nickname.',
    title: 'Friends',
    noNick: "You're not in the ranking yet: add your FACEIT nickname in",
    noNickLink: "settings",
    subtitle: 'Who’s the best in your squad — by role',
    lobbyNote: 'Friends play at different levels, and FACEIT matches you with opponents of similar ELO. So K/D, opening duels and clutches are compared adjusted for opponent strength: the small "≈" is the value in the strongest friend’s lobby, and places follow it.',
    friendNick: 'Friend’s FACEIT nickname',
    adding: 'Adding…',
    add: 'Add',
    loading: 'Loading friends’ stats…',
    empty: 'No one here yet. Add a friend by their FACEIT nickname.',
    periodLabel: 'Leaderboard period',
    byRole: 'Leaderboard by role',
    periodRecent: 'recent matches (up to 20)',
    periodAll: 'all time',
    since: day => `since ${day}`,
    week: 'last 7 days',
    noHistory: 'No ELO history yet — it’s recorded every hour.',
    noMatches: 'no matches',
    allPlayers: 'All players',
    player: 'Player',
    level: 'Level',
    role: 'Role',
    kdRecent: 'recent matches',
    kdAll: 'all time',
    actions: 'Actions',
    you: 'you',
    compareLabel: nick => `Compare yourself with ${nick}`,
    compareTitle: 'Compare with me',
    removeLabel: nick => `Remove ${nick} from friends`,
    overtakesTitle: 'Overtakes this week',
    theyPassed: (nick, their, mine) => `${nick} passed you in ELO: ${their} vs your ${mine}`,
    youPassed: (nick, mine, their) => `You passed ${nick} in ELO: ${mine} vs ${their}`,
  },
  uz: {
    boards: {
      kd: { title: 'Eng yaxshi rifler', metric: 'K/D' },
      entry_success: { title: 'Eng yaxshi entry', metric: 'Yutilgan birinchi duellar' },
      sniper_rate: { title: 'Eng yaxshi snayper', metric: 'AWP killar ulushi' },
      clutch_1v1: { title: 'Eng yaxshi clutcher', metric: 'Yutilgan 1v1 clutchlar' },
      utility_damage: { title: 'Eng yaxshi support', metric: 'Raund boshiga granata zarari' },
      elo_week: { title: "Eng ko'p o'sgan", metric: "ELO o'zgarishi" },
      inventory: { title: 'Eng qimmat inventar', metric: 'CS2 inventar qiymati' },
    },
    inventoryLast: "oxirgi tekshiruv bo'yicha",
    noInventory: "Do'stlarning hech birining inventari hali ochilmagan — profilda «Inventar» bo'limini och.",
    periods: { recent: "So'nggi o'yinlar", all: 'Barcha vaqt' },
    errors: {
      'friends limit reached (20)': "Ko'pi bilan 20 ta do'st",
    },
    notFound: "O'yinchi topilmadi. Nikni tekshir.",
    title: "Do'stlar",
    noNick: "Sen reytingda yo'qsan: FACEIT nikingni kiriting —",
    noNickLink: "sozlamalar",
    subtitle: "Kompaniyangizda kim eng zo'r — rollar bo'yicha",
    lobbyNote: "Do'stlar turli darajada o'ynaydi, FACEIT esa raqiblarni ELO bo'yicha tanlaydi. Shuning uchun K/D, birinchi duellar va clutchlar raqiblar darajasini hisobga olib solishtiriladi: kichik «≈» — eng kuchlingizning lobbisidagi qiymat, o'rinlar ham shu bo'yicha.",
    friendNick: "Do'stning FACEIT niki",
    adding: "Qo'shilmoqda…",
    add: "Qo'shish",
    loading: "Do'stlar statistikasi yuklanmoqda…",
    empty: "Hozircha hech kim yo'q. Do'stingni FACEIT niki bo'yicha qo'sh.",
    periodLabel: 'Reyting davri',
    byRole: "Rollar bo'yicha reyting",
    periodRecent: "so'nggi o'yinlar (20 tagacha)",
    periodAll: 'barcha vaqt uchun',
    since: day => `${day} dan beri`,
    week: '7 kun ichida',
    noHistory: "Hozircha ELO tarixi yo'q — u har soatda yig'iladi.",
    noMatches: "o'yinlar yo'q",
    allPlayers: "Barcha o'yinchilar",
    player: "O'yinchi",
    level: 'Daraja',
    role: 'Rol',
    kdRecent: "so'nggi o'yinlar",
    kdAll: 'barcha vaqt',
    actions: 'Amallar',
    you: 'sen',
    compareLabel: nick => `O'zingni ${nick} bilan solishtir`,
    compareTitle: 'Men bilan solishtirish',
    removeLabel: nick => `${nick} ni do'stlardan o'chirish`,
    overtakesTitle: "Hafta davomida quvib o'tishlar",
    theyPassed: (nick, their, mine) => `${nick} endi ELO bo'yicha sendan yuqori: ${their}, seniki ${mine}`,
    youPassed: (nick, mine, their) => `Sen endi ELO bo'yicha ${nick} dan yuqorisan: ${mine}, uniki ${their}`,
  },
  uk: {
    boards: {
      kd: { title: 'Найкращий райфлер', metric: 'K/D' },
      entry_success: { title: 'Найкращий ентрі', metric: 'Виграні перші дуелі' },
      sniper_rate: { title: 'Найкращий снайпер', metric: 'Частка вбивств з AWP' },
      clutch_1v1: { title: 'Найкращий клатчер', metric: 'Виграні клатчі 1 на 1' },
      utility_damage: { title: 'Найкращий саппорт', metric: 'Шкода гранатами за раунд' },
      elo_week: { title: 'Найбільше виріс', metric: 'Зміна ELO' },
      inventory: { title: 'Найдорожчий інвентар', metric: 'Вартість інвентарю CS2' },
    },
    inventoryLast: 'за останньою перевіркою',
    noInventory: 'Ні в кого з друзів ще не відкривали інвентар — відкрий його в профілі, розділ «Інвентар».',
    periods: { recent: 'Останні матчі', all: 'Весь час' },
    errors: {
      'friends limit reached (20)': 'Максимум 20 друзів',
    },
    notFound: 'Гравця не знайдено. Перевір нік.',
    title: 'Друзі',
    noNick: "Тебе немає в рейтингу: вкажи свій нік FACEIT у",
    noNickLink: "налаштуваннях",
    subtitle: 'Хто найкращий у вашій компанії — за ролями',
    lobbyNote: 'Друзі грають на різних рівнях, а FACEIT підбирає суперників за ELO. Тому K/D, перші дуелі й клатчі порівнюємо з урахуванням рівня суперників: дрібне «≈» — значення в лобі найсильнішого з вас, місця — за ним.',
    friendNick: 'Нік друга на FACEIT',
    adding: 'Додаю…',
    add: 'Додати',
    loading: 'Завантажую статистику друзів…',
    empty: 'Поки нікого немає. Додай друга за ніком на FACEIT.',
    periodLabel: 'Період рейтингу',
    byRole: 'Рейтинг за ролями',
    periodRecent: 'останні матчі (до 20)',
    periodAll: 'за весь час',
    since: day => `з ${day}`,
    week: 'за 7 днів',
    noHistory: 'Історії ELO поки немає — вона збирається щогодини.',
    noMatches: 'немає матчів',
    allPlayers: 'Усі гравці',
    player: 'Гравець',
    level: 'Рівень',
    role: 'Роль',
    kdRecent: 'останні матчі',
    kdAll: 'весь час',
    actions: 'Дії',
    you: 'ти',
    compareLabel: nick => `Порівняти себе з ${nick}`,
    compareTitle: 'Порівняти зі мною',
    removeLabel: nick => `Видалити ${nick} з друзів`,
    overtakesTitle: 'Обгони за тиждень',
    theyPassed: (nick, their, mine) => `${nick} тепер вище за тебе за ELO: ${their} проти твоїх ${mine}`,
    youPassed: (nick, mine, their) => `Ти тепер вище за ${nick} за ELO: ${mine} проти ${their}`,
  },
  pt: {
    boards: {
      kd: { title: 'Melhor rifler', metric: 'K/D' },
      entry_success: { title: 'Melhor entry', metric: 'Primeiros duelos vencidos' },
      sniper_rate: { title: 'Melhor sniper', metric: 'Parcela de kills de AWP' },
      clutch_1v1: { title: 'Melhor clutcher', metric: 'Clutches 1v1 vencidos' },
      utility_damage: { title: 'Melhor suporte', metric: 'Dano de utilitária por round' },
      elo_week: { title: 'Quem mais subiu', metric: 'Variação de ELO' },
      inventory: { title: 'Inventário mais valioso', metric: 'Valor do inventário de CS2' },
    },
    inventoryLast: 'última verificação',
    noInventory: 'Ninguém aqui teve o inventário verificado ainda — abra-o num perfil, na seção Inventário.',
    periods: { recent: 'Partidas recentes', all: 'Todo o tempo' },
    errors: {
      'friends limit reached (20)': 'Você pode ter no máximo 20 amigos',
    },
    notFound: 'Jogador não encontrado. Confira o nick.',
    title: 'Amigos',
    noNick: "Você ainda não está no ranking: adicione seu nick da FACEIT nas",
    noNickLink: "configurações",
    subtitle: 'Quem é o melhor da sua galera — por função',
    lobbyNote: 'Seus amigos jogam em níveis diferentes, e a FACEIT escolhe adversários pelo ELO. Por isso, K/D, primeiros duelos e clutches são comparados levando em conta o nível dos adversários: o pequeno "≈" é o valor no lobby do mais forte de vocês, e as posições seguem ele.',
    friendNick: 'Nick do amigo na FACEIT',
    adding: 'Adicionando…',
    add: 'Adicionar',
    loading: 'Carregando as estatísticas dos amigos…',
    empty: 'Ninguém aqui ainda. Adicione um amigo pelo nick da FACEIT.',
    periodLabel: 'Período do ranking',
    byRole: 'Ranking por função',
    periodRecent: 'partidas recentes (até 20)',
    periodAll: 'todo o tempo',
    since: day => `desde ${day}`,
    week: 'últimos 7 dias',
    noHistory: 'Ainda não há histórico de ELO — ele é registrado a cada hora.',
    noMatches: 'sem partidas',
    allPlayers: 'Todos os jogadores',
    player: 'Jogador',
    level: 'Nível',
    role: 'Função',
    kdRecent: 'partidas recentes',
    kdAll: 'todo o tempo',
    actions: 'Ações',
    you: 'você',
    compareLabel: nick => `Comparar você com ${nick}`,
    compareTitle: 'Comparar comigo',
    removeLabel: nick => `Remover ${nick} dos amigos`,
    overtakesTitle: 'Ultrapassagens da semana',
    theyPassed: (nick, their, mine) => `${nick} passou você no ELO: ${their} contra seus ${mine}`,
    youPassed: (nick, mine, their) => `Você passou ${nick} no ELO: ${mine} contra ${their}`,
  },
  es: {
    boards: {
      kd: { title: 'Mejor rifler', metric: 'K/D' },
      entry_success: { title: 'Mejor entry', metric: 'Primeros duelos ganados' },
      sniper_rate: { title: 'Mejor francotirador', metric: 'Porcentaje de kills con AWP' },
      clutch_1v1: { title: 'Mejor clutcher', metric: 'Clutches 1v1 ganados' },
      utility_damage: { title: 'Mejor support', metric: 'Daño de utilidad por ronda' },
      elo_week: { title: 'El que más subió', metric: 'Cambio de ELO' },
      inventory: { title: 'Inventario más valioso', metric: 'Valor del inventario de CS2' },
    },
    inventoryLast: 'última revisión',
    noInventory: 'Aún no se ha revisado el inventario de ningún amigo: ábrelo en un perfil, en la sección Inventario.',
    periods: { recent: 'Partidas recientes', all: 'Todo el tiempo' },
    errors: {
      'friends limit reached (20)': 'Puedes tener como máximo 20 amigos',
    },
    notFound: 'Jugador no encontrado. Revisa el nick.',
    title: 'Amigos',
    noNick: "Aún no estás en el ranking: añade tu nick de FACEIT en",
    noNickLink: "ajustes",
    subtitle: 'Quién es el mejor de tu grupo — por rol',
    lobbyNote: 'Tus amigos juegan en niveles distintos, y FACEIT busca rivales según el ELO. Por eso el K/D, los primeros duelos y los clutches se comparan teniendo en cuenta el nivel de los rivales: el pequeño «≈» es el valor en el lobby del más fuerte de vosotros, y los puestos se basan en él.',
    friendNick: 'Nick de FACEIT de tu amigo',
    adding: 'Añadiendo…',
    add: 'Añadir',
    loading: 'Cargando las estadísticas de tus amigos…',
    empty: 'Aún no hay nadie. Añade a un amigo por su nick de FACEIT.',
    periodLabel: 'Periodo del ranking',
    byRole: 'Ranking por rol',
    periodRecent: 'partidas recientes (hasta 20)',
    periodAll: 'todo el tiempo',
    since: day => `desde el ${day}`,
    week: 'últimos 7 días',
    noHistory: 'Aún no hay historial de ELO — se registra cada hora.',
    noMatches: 'sin partidas',
    allPlayers: 'Todos los jugadores',
    player: 'Jugador',
    level: 'Nivel',
    role: 'Rol',
    kdRecent: 'partidas recientes',
    kdAll: 'todo el tiempo',
    actions: 'Acciones',
    you: 'tú',
    compareLabel: nick => `Compararte con ${nick}`,
    compareTitle: 'Comparar conmigo',
    removeLabel: nick => `Quitar a ${nick} de amigos`,
    overtakesTitle: 'Adelantamientos de la semana',
    theyPassed: (nick, their, mine) => `${nick} te ha superado en ELO: ${their} contra tus ${mine}`,
    youPassed: (nick, mine, their) => `Has superado a ${nick} en ELO: ${mine} contra ${their}`,
  },
  de: {
    boards: {
      kd: { title: 'Bester Rifler', metric: 'K/D' },
      entry_success: { title: 'Bester Entry', metric: 'Gewonnene Opening-Duelle' },
      sniper_rate: { title: 'Bester Sniper', metric: 'Anteil AWP-Kills' },
      clutch_1v1: { title: 'Bester Clutcher', metric: 'Gewonnene 1v1-Clutches' },
      utility_damage: { title: 'Bester Support', metric: 'Granatenschaden pro Runde' },
      elo_week: { title: 'Größter Aufsteiger', metric: 'ELO-Änderung' },
      inventory: { title: 'Wertvollstes Inventar', metric: 'Wert des CS2-Inventars' },
    },
    inventoryLast: 'letzte Prüfung',
    noInventory: 'Bei noch keinem Freund wurde das Inventar geöffnet — öffne es im Profil im Bereich Inventar.',
    periods: { recent: 'Letzte Spiele', all: 'Gesamt' },
    errors: {
      'friends limit reached (20)': 'Du kannst höchstens 20 Freunde haben',
    },
    notFound: 'Spieler nicht gefunden. Prüf den Nickname.',
    title: 'Freunde',
    noNick: "Du bist noch nicht in der Rangliste: trag deinen FACEIT-Nickname ein in den",
    noNickLink: "Einstellungen",
    subtitle: 'Wer ist der Beste in eurer Gruppe — nach Rolle',
    lobbyNote: 'Deine Freunde spielen auf verschiedenen Levels, und FACEIT sucht Gegner nach ELO aus. Deshalb werden K/D, Opening-Duelle und Clutches unter Berücksichtigung der Gegnerstärke verglichen: das kleine „≈“ ist der Wert in der Lobby des Stärksten von euch, die Plätze richten sich danach.',
    friendNick: 'FACEIT-Nickname deines Freundes',
    adding: 'Füge hinzu…',
    add: 'Hinzufügen',
    loading: 'Lade die Stats deiner Freunde…',
    empty: 'Noch niemand da. Füge einen Freund über seinen FACEIT-Nickname hinzu.',
    periodLabel: 'Zeitraum der Rangliste',
    byRole: 'Rangliste nach Rolle',
    periodRecent: 'letzte Spiele (bis zu 20)',
    periodAll: 'gesamt',
    since: day => `seit ${day}`,
    week: 'letzte 7 Tage',
    noHistory: 'Noch kein ELO-Verlauf — er wird stündlich aufgezeichnet.',
    noMatches: 'keine Spiele',
    allPlayers: 'Alle Spieler',
    player: 'Spieler',
    level: 'Level',
    role: 'Rolle',
    kdRecent: 'letzte Spiele',
    kdAll: 'gesamt',
    actions: 'Aktionen',
    you: 'du',
    compareLabel: nick => `Dich mit ${nick} vergleichen`,
    compareTitle: 'Mit mir vergleichen',
    removeLabel: nick => `${nick} aus Freunden entfernen`,
    overtakesTitle: 'Überholungen diese Woche',
    theyPassed: (nick, their, mine) => `${nick} hat dich beim ELO überholt: ${their} gegen deine ${mine}`,
    youPassed: (nick, mine, their) => `Du hast ${nick} beim ELO überholt: ${mine} gegen ${their}`,
  },
  pl: {
    boards: {
      kd: { title: 'Najlepszy rifler', metric: 'K/D' },
      entry_success: { title: 'Najlepszy entry', metric: 'Wygrane pierwsze pojedynki' },
      sniper_rate: { title: 'Najlepszy snajper', metric: 'Udział killi z AWP' },
      clutch_1v1: { title: 'Najlepszy clutcher', metric: 'Wygrane clutche 1v1' },
      utility_damage: { title: 'Najlepszy support', metric: 'Obrażenia z granatów na rundę' },
      elo_week: { title: 'Największy wzrost', metric: 'Zmiana ELO' },
      inventory: { title: 'Najdroższy ekwipunek', metric: 'Wartość ekwipunku CS2' },
    },
    inventoryLast: 'ostatnie sprawdzenie',
    noInventory: 'Nikt tu jeszcze nie miał sprawdzonego ekwipunku — otwórz go w profilu, w sekcji Ekwipunek.',
    periods: { recent: 'Ostatnie mecze', all: 'Ogółem' },
    errors: {
      'friends limit reached (20)': 'Możesz mieć maksymalnie 20 znajomych',
    },
    notFound: 'Nie znaleziono gracza. Sprawdź nick.',
    title: 'Znajomi',
    noNick: "Nie ma cię jeszcze w rankingu: dodaj swój nick FACEIT w",
    noNickLink: "ustawieniach",
    subtitle: 'Kto jest najlepszy w waszej ekipie — według ról',
    lobbyNote: 'Znajomi grają na różnych poziomach, a FACEIT dobiera rywali według ELO. Dlatego K/D, pierwsze pojedynki i clutche porównujemy z uwzględnieniem poziomu rywali: małe „≈” to wartość w lobby najsilniejszego z was, a miejsca są według niej.',
    friendNick: 'Nick znajomego na FACEIT',
    adding: 'Dodaję…',
    add: 'Dodaj',
    loading: 'Wczytuję statystyki znajomych…',
    empty: 'Nikogo tu jeszcze nie ma. Dodaj znajomego po nicku z FACEIT.',
    periodLabel: 'Okres rankingu',
    byRole: 'Ranking według ról',
    periodRecent: 'ostatnie mecze (do 20)',
    periodAll: 'ogółem',
    since: day => `od ${day}`,
    week: 'ostatnie 7 dni',
    noHistory: 'Nie ma jeszcze historii ELO — zapisujemy ją co godzinę.',
    noMatches: 'brak meczów',
    allPlayers: 'Wszyscy gracze',
    player: 'Gracz',
    level: 'Poziom',
    role: 'Rola',
    kdRecent: 'ostatnie mecze',
    kdAll: 'ogółem',
    actions: 'Akcje',
    you: 'ty',
    compareLabel: nick => `Porównaj się z ${nick}`,
    compareTitle: 'Porównaj ze mną',
    removeLabel: nick => `Usuń ${nick} ze znajomych`,
    overtakesTitle: 'Wyprzedzenia w tym tygodniu',
    theyPassed: (nick, their, mine) => `${nick} wyprzedził cię w ELO: ${their} do twoich ${mine}`,
    youPassed: (nick, mine, their) => `Wyprzedziłeś ${nick} w ELO: ${mine} do ${their}`,
  },
  tr: {
    boards: {
      kd: { title: 'En iyi rifler', metric: 'K/D' },
      entry_success: { title: 'En iyi entry', metric: 'Kazanılan ilk düellolar' },
      sniper_rate: { title: 'En iyi sniper', metric: 'AWP kill oranı' },
      clutch_1v1: { title: 'En iyi clutcher', metric: 'Kazanılan 1v1 clutch' },
      utility_damage: { title: 'En iyi support', metric: 'Raund başına utility hasarı' },
      elo_week: { title: 'En çok yükselen', metric: 'ELO değişimi' },
      inventory: { title: 'En değerli envanter', metric: 'CS2 envanter değeri' },
    },
    inventoryLast: 'son kontrole göre',
    noInventory: 'Henüz hiçbir arkadaşının envanterine bakılmadı — profilde Envanter bölümünden aç.',
    periods: { recent: 'Son maçlar', all: 'Tüm zamanlar' },
    errors: {
      'friends limit reached (20)': 'En fazla 20 arkadaşın olabilir',
    },
    notFound: 'Oyuncu bulunamadı. Nicki kontrol et.',
    title: 'Arkadaşlar',
    noNick: "Henüz sıralamada değilsin: FACEIT nickini ekle —",
    noNickLink: "ayarlar",
    subtitle: 'Ekibinizde en iyisi kim — role göre',
    lobbyNote: `Arkadaşların farklı seviyelerde oynuyor, FACEIT de rakipleri ELO'ya göre seçiyor. Bu yüzden K/D, ilk düellolar ve clutch'lar rakip seviyesi hesaba katılarak karşılaştırılır: küçük "≈", aranızdaki en güçlü oyuncunun lobisindeki değerdir, sıralama da buna göredir.`,
    friendNick: 'Arkadaşının FACEIT nicki',
    adding: 'Ekleniyor…',
    add: 'Ekle',
    loading: 'Arkadaşların istatistikleri yükleniyor…',
    empty: 'Henüz kimse yok. Bir arkadaşını FACEIT nickiyle ekle.',
    periodLabel: 'Sıralama dönemi',
    byRole: 'Role göre sıralama',
    periodRecent: 'son maçlar (en fazla 20)',
    periodAll: 'tüm zamanlar',
    since: day => `${day} tarihinden beri`,
    week: 'son 7 gün',
    noHistory: 'Henüz ELO geçmişi yok — her saat kaydediliyor.',
    noMatches: 'maç yok',
    allPlayers: 'Tüm oyuncular',
    player: 'Oyuncu',
    level: 'Seviye',
    role: 'Rol',
    kdRecent: 'son maçlar',
    kdAll: 'tüm zamanlar',
    actions: 'İşlemler',
    you: 'sen',
    compareLabel: nick => `Kendini ${nick} ile karşılaştır`,
    compareTitle: 'Benimle karşılaştır',
    removeLabel: nick => `${nick} adlı oyuncuyu arkadaşlardan çıkar`,
    overtakesTitle: 'Bu haftaki sollamalar',
    theyPassed: (nick, their, mine) => `${nick} ELO'da seni geçti: ${their}, seninki ${mine}`,
    youPassed: (nick, mine, their) => `ELO'da ${nick} oyuncusunu geçtin: ${mine}, onunki ${their}`,
  },
}

// +25, −18, 0 — знак пишем всегда, чтобы рост и падение различались не только цветом.
function signed(v) {
  if (v > 0) return `+${v}`
  if (v < 0) return `−${Math.abs(v)}`
  return '0'
}

function formatDay(iso, lang) {
  return new Date(iso).toLocaleDateString(locale(lang), { day: 'numeric', month: 'short' })
}

// Кто кого обогнал по ELO за неделю. ELO неделю назад = текущий ELO − рост за 7 дней
// (рост берём из рейтинга rankings.elo_week). У кого роста нет (нет истории) — пропускаем.
// Возвращает до 3 обгонов: сначала твои, потом друзей; в каждой группе — по разнице ELO сейчас.
function findOvertakes(players, growth, myNick) {
  const weekByNick = new Map(growth.map(e => [e.nickname.toLowerCase(), e.value]))
  const me = players.find(p => p.nickname.toLowerCase() === myNick)
  const myWeek = me && weekByNick.get(myNick)
  if (myWeek === undefined) return []
  const myPast = me.elo - myWeek

  const mine = [] // ты обогнал
  const theirs = [] // обогнали тебя
  for (const p of players) {
    const key = p.nickname.toLowerCase()
    if (key === myNick || !weekByNick.has(key)) continue
    const past = p.elo - weekByNick.get(key)
    if (past < myPast && p.elo > me.elo) theirs.push({ nickname: p.nickname, elo: p.elo, gap: p.elo - me.elo })
    if (past > myPast && p.elo < me.elo) mine.push({ nickname: p.nickname, elo: p.elo, gap: me.elo - p.elo })
  }
  const byGap = (a, b) => b.gap - a.gap
  return [
    ...mine.sort(byGap).map(o => ({ ...o, mine: true })),
    ...theirs.sort(byGap).map(o => ({ ...o, mine: false })),
  ].slice(0, 3).map(o => ({ ...o, myElo: me.elo }))
}

export default function Friends() {
  const { me, authed } = useAuth()
  const t = useT(T)
  const roles = useT(ROLES)
  const { lang } = useLang()
  const periods = [
    { value: 'recent', label: t.periods.recent },
    { value: 'all', label: t.periods.all },
  ]
  const [data, setData] = useState(null)
  const [nick, setNick] = useState('')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('recent')

  // Увеличиваем, когда нужно перезагрузить рейтинг (после добавления/удаления друга).
  const [reloadKey, setReloadKey] = useState(0)
  const reload = () => setReloadKey(k => k + 1)

  // Состояние меняем только в .then/.catch — когда пришёл ответ сервера.
  // authed стабилен (useCallback в auth.jsx), поэтому эффект не крутится по кругу.
  useEffect(() => {
    let ignore = false
    authed('/api/friends/leaderboard')
      .then(d => { if (!ignore) setData(d) })
      .catch(err => { if (!ignore) setError(err.message) })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [authed, reloadKey])

  async function addFriend(e) {
    e.preventDefault()
    if (!nick.trim()) return
    setError('')
    setAdding(true)
    try {
      await authed(`/api/friends/${encodeURIComponent(nick.trim())}`, { method: 'POST' })
      setNick('')
      reload()
    } catch (err) {
      setError(err.message.includes('not found') ? t.notFound : t.errors[err.message] ?? err.message)
    } finally {
      setAdding(false)
    }
  }

  async function removeFriend(nickname) {
    setError('')
    try {
      await authed(`/api/friends/${encodeURIComponent(nickname)}`, { method: 'DELETE' })
      reload()
    } catch (err) {
      setError(err.message)
    }
  }

  const myNick = me?.faceit_nickname?.toLowerCase()
  const players = data?.players ?? []
  // Переключатель показываем, только если хотя бы у одного игрока есть форма.
  const hasRecent = players.some(p => p.recent)
  const showRecent = hasRecent && period === 'recent'
  const overtakes = data ? findOvertakes(players, data.rankings?.elo_week ?? [], myNick) : []
  // Карточки, которым нечего сказать, не показываем: рост ELO, когда ни у кого он не изменился
  // (история только начинается), инвентарь, который никто не открывал, и «снайпера», если AWP почти никто не берёт.
  const boards = BOARDS.filter(board => {
    const ranked = data?.rankings?.[board.key] ?? []
    if (board.growth) return ranked.some(e => e.value !== 0)
    if (board.inventory) return ranked.length > 0
    if (board.key === 'sniper_rate') return (ranked[0]?.value ?? 0) >= MIN_SNIPER
    return true
  })

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
          <p className="text-muted">{t.subtitle}</p>
          <p className="text-xs text-muted">{t.lobbyNote}</p>
        </div>
        <form onSubmit={addFriend} className="flex flex-wrap gap-2.5">
          <NickField value={nick} onChange={setNick} wrapperClassName="min-w-60 flex-1"
            aria-label={t.friendNick} placeholder={t.friendNick}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
          <button type="submit" disabled={adding}
            className="h-12 rounded-xl bg-accent px-5 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {adding ? t.adding : t.add}
          </button>
        </form>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}

      {me && !me.faceit_nickname && players.length > 0 && (
        <p className="text-sm text-soft">
          {t.noNick} <a href={pageHref('settings', lang)} className="font-semibold text-accent hover:underline">{t.noNickLink}</a>.
        </p>
      )}

      {loading && !data && <p className="text-muted">{t.loading}</p>}

      {data && players.length === 0 && (
        <Card className="px-6 py-8 text-center text-muted">
          {t.empty}
        </Card>
      )}

      {players.length > 0 && (
        <>
          {/* Сначала новость простыми словами: кто кого обогнал. Нет обгонов — карточки нет. */}
          {overtakes.length > 0 && (
            <Card className="flex flex-col gap-2 px-6 py-5">
              <h2 className="font-display text-lg font-bold">{t.overtakesTitle}</h2>
              <ul className="flex flex-col gap-1.5">
                {overtakes.map(o => (
                  <li key={o.nickname} className={o.mine ? 'font-semibold text-accent' : 'text-soft'}>
                    {o.mine ? t.youPassed(o.nickname, o.myElo, o.elo) : t.theyPassed(o.nickname, o.elo, o.myElo)}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Сначала общая таблица — гонка по ELO, ради неё заходят каждый день. Потом — лучшие по ролям. */}
          <Card className="flex flex-col gap-4 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold">{t.allPlayers}</h2>
              {/* Переключатель меняет только столбец K/D — поэтому он здесь, а не над всей страницей. */}
              {hasRecent && (
                <Segmented label={t.periodLabel} options={periods} value={period} onChange={setPeriod} />
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm md:min-w-[640px]">
                <thead>
                  <tr className="text-left text-muted">
                    <th scope="col" className="px-2 py-3 font-medium">{t.player}</th>
                    <th scope="col" className="hidden px-2 py-3 font-medium md:table-cell">{t.level}</th>
                    <th scope="col" className="px-2 py-3 font-medium">ELO</th>
                    <th scope="col" className="hidden px-2 py-3 font-medium md:table-cell">{t.role}</th>
                    <th scope="col" className="hidden px-2 py-3 font-medium md:table-cell">
                      K/D <span className="font-normal">· {showRecent ? t.kdRecent : t.kdAll}</span>
                    </th>
                    <th scope="col" className="px-2 py-3"><span className="sr-only">{t.actions}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {players.map(p => {
                    const isMe = p.nickname.toLowerCase() === myNick
                    return (
                      <tr key={p.player_id} className="border-t border-white/5">
                        <td className="w-full max-w-0 px-2 py-0.5 md:w-auto md:max-w-none">
                          <span className="flex min-w-0 items-center gap-2.5">
                            <a href={playerHref(p.nickname)} className="flex min-h-11 min-w-0 flex-col justify-center font-semibold hover:text-accent">
                              <span className="truncate">{p.nickname}</span>
                              <span className="truncate text-xs font-normal text-muted md:hidden">
                                {roles[p.role] ?? p.role} · K/D {showRecent ? (p.recent ? p.recent.kd.toFixed(2) : '—') : p.stats.kd.toFixed(2)}
                              </span>
                            </a>
                            {isMe && <span className="flex-none rounded-md bg-white/5 px-2 py-0.5 text-xs text-soft">{t.you}</span>}
                          </span>
                        </td>
                        <td className="hidden px-2 py-3.5 tabular-nums md:table-cell">{p.level}</td>
                        <td className="px-2 py-3.5 tabular-nums">{p.elo}</td>
                        <td className="hidden px-2 py-3.5 text-soft md:table-cell">{roles[p.role] ?? p.role}</td>
                        <td className="hidden px-2 py-3.5 tabular-nums md:table-cell">
                          {showRecent ? (p.recent ? p.recent.kd.toFixed(2) : '—') : p.stats.kd.toFixed(2)}
                        </td>
                        <td className="py-2 pl-1 sm:px-2">
                          <div className="flex justify-end gap-1.5 sm:gap-2">
                          {!isMe && me?.faceit_nickname && (
                            <a href={compareHref(me.faceit_nickname, p.nickname)}
                              aria-label={t.compareLabel(p.nickname)} title={t.compareTitle}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-accent">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                              </svg>
                            </a>
                          )}
                          {!isMe && (
                            <button type="button" onClick={() => removeFriend(p.nickname)}
                              aria-label={t.removeLabel(p.nickname)}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-white">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                                <path d="M6 6l12 12M18 6L6 18" />
                              </svg>
                            </button>
                          )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Карточки одного ряда делят общую сетку (subgrid): заголовки — в одной строке сетки, списки — в следующей.
              Поэтому списки начинаются на одной высоте, даже если подпись у одной карточки в две строки. */}
          <section aria-label={t.byRole} className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-x-4 gap-y-4">
            {boards.map(board => {
              const useRecent = hasRecent && board.recentKey
              const ranked = data.rankings[useRecent ? board.recentKey : board.key] ?? []
              // У кого нет недавних матчей, в рейтинг формы не попадает. Ставим их в конец с «—»,
              // чтобы во всех карточках было одинаковое число строк.
              const missing = useRecent
                ? players.filter(p => !ranked.some(e => e.nickname === p.nickname)).map(p => ({ nickname: p.nickname, value: null }))
                : []
              const entries = [...ranked, ...missing]
              const text = t.boards[board.key]
              let periodText = useRecent ? t.periodRecent : t.periodAll
              if (board.growth) {
                periodText = data.elo_week_from ? t.since(formatDay(data.elo_week_from, lang)) : t.week
              }
              if (board.inventory) periodText = t.inventoryLast
              return (
              <Card key={board.key} className="row-span-2 grid min-w-0 grid-rows-subgrid gap-y-4 p-6">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-lg font-bold">{text.title}</h2>
                  <span className="text-sm text-muted">
                    {text.metric} · {periodText}
                  </span>
                </div>
                {(board.growth || board.inventory) && entries.length === 0 ? (
                  <p className="text-sm text-muted">{board.inventory ? t.noInventory : t.noHistory}</p>
                ) : (
                <ol className="flex flex-col gap-2">
                  {entries.map((entry, i) => {
                    const first = i === 0 && entry.value !== null
                    return (
                      <li key={entry.nickname}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${first ? 'bg-accent/10' : ''}`}>
                        <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-md text-xs font-bold ${first ? 'bg-accent text-[#06110E]' : 'bg-white/5 text-soft'}`}>
                          {entry.value === null ? '—' : i + 1}
                        </span>
                        <a href={playerHref(entry.nickname)}
                          className={`min-w-0 flex-1 truncate hover:text-accent ${first ? 'font-bold' : 'font-medium'}`}>
                          {entry.nickname}
                        </a>
                        <span className={`font-display font-bold tabular-nums ${
                          board.growth && entry.value < 0 ? 'text-loss' : first ? 'text-accent' : 'text-soft'}`}>
                          {entry.value === null
                            ? <span className="text-sm font-medium text-muted">{t.noMatches}</span>
                            : board.fmt(entry.value)}
                          {/* Места — с учётом уровня соперников: мелко — значение в лобби самого сильного. */}
                          {entry.adj != null && board.fmt(entry.adj) !== board.fmt(entry.value) && (
                            <span className="block text-right text-[11px] font-medium text-muted">≈ {board.fmt(entry.adj)}</span>
                          )}
                        </span>
                      </li>
                    )
                  })}
                </ol>
                )}
              </Card>
              )
            })}
          </section>

        </>
      )}
    </div>
  )
}
