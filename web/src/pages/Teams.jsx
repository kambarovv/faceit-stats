import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import NickField from '../components/NickField'
import { Avatar, Card } from '../components/ui'
import { useLang, useT } from '../lang'
import { ROLES } from '../roles'
import { go, pageHref, playerHref, teamsHref } from '../route'
import { useAuth } from '../useAuth'

// Сравнение двух команд (до 5 игроков): средние цифры, роли, карты и шанс на победу.
// Своя команда запоминается в браузере — в следующий раз вводить только соперников.
const SIZE = 5
const MY_TEAM_KEY = 'cs2form-my-team'
// Перевес на карте (в процентах винрейта), с которого карту советуем брать или банить.
const EDGE_MIN = 5

const T = {
  ru: {
    title: 'Сравнение команд',
    subtitle: 'Собери свою пятёрку и сравни с соперниками: ELO, K/D, роли, карты и шанс на победу',
    modeLabel: 'Что сравниваем',
    modePlayers: '1 на 1',
    modeTeams: '5 на 5',
    yourTeam: 'Твоя команда',
    rivals: 'Соперники',
    slot: n => `Игрок ${n}`,
    nickPlaceholder: 'Ник на FACEIT',
    friends: 'Добавить из друзей:',
    clear: 'Очистить',
    submit: 'Сравнить команды',
    loading: 'Загрузка…',
    needPlayers: 'Введи хотя бы одного игрока в каждой команде',
    notFound: nick => `Игрок «${nick}» не найден на FACEIT — проверь ник`,
    failed: 'Не удалось загрузить данные FACEIT. Попробуй ещё раз через минуту',
    chance: 'Шанс на победу',
    favorite: (team, p) => `Фаворит — ${team}: ${p}%`,
    uneven: (a, b) => `Команды неравные (${a} на ${b}) — шансы примерные.`,
    even: 'Команды примерно равны: 50 на 50',
    chanceHint: 'Оценка по формуле Эло из «силы» игроков: ELO плюс то, насколько уверенно каждый играет в своём лобби. Это прогноз, а не гарантия.',
    teamA: 'Твоя команда',
    teamB: 'Соперники',
    rows: {
      avg_elo: 'Средний ELO',
      strength: 'Сила с учётом лобби',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Хедшоты',
      avg_win_rate: 'Винрейт',
    },
    rowsTitle: 'В среднем по команде',
    roles: 'Роли',
    missing: roles => `Нет: ${roles}`,
    allRoles: 'Все роли на месте',
    maps: 'Карты',
    mapsHint: 'Сумма матчей и побед всех игроков команды на карте. Перевес считаем, если у каждой команды от 20 матчей на карте.',
    pick: 'Берите',
    ban: 'Баньте',
    noEdge: 'Явного перевеса ни на одной карте нет',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Игроки',
    playerLine: (level, elo) => `Ур. ${level} · ${elo} ELO`,
  },
  en: {
    title: 'Team comparison',
    subtitle: 'Build your five and compare them with the opponents: ELO, K/D, roles, maps and win chance',
    modeLabel: 'What to compare',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Your team',
    rivals: 'Opponents',
    slot: n => `Player ${n}`,
    nickPlaceholder: 'FACEIT nickname',
    friends: 'Add from friends:',
    clear: 'Clear',
    submit: 'Compare teams',
    loading: 'Loading…',
    needPlayers: 'Enter at least one player in each team',
    notFound: nick => `Player "${nick}" was not found on FACEIT — check the nickname`,
    failed: 'Could not load FACEIT data. Try again in a minute',
    chance: 'Win chance',
    favorite: (team, p) => `Favorite — ${team}: ${p}%`,
    uneven: (a, b) => `Teams are uneven (${a} vs ${b}) — the odds are rough.`,
    even: 'The teams are about even: 50/50',
    chanceHint: 'Estimated with the Elo formula from each player\'s strength: ELO plus how confidently they play in their own lobby. A prediction, not a guarantee.',
    teamA: 'Your team',
    teamB: 'Opponents',
    rows: {
      avg_elo: 'Average ELO',
      strength: 'Strength (lobby-adjusted)',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Headshots',
      avg_win_rate: 'Win rate',
    },
    rowsTitle: 'Team average',
    roles: 'Roles',
    missing: roles => `Missing: ${roles}`,
    allRoles: 'Every role is covered',
    maps: 'Maps',
    mapsHint: 'All matches and wins of the team\'s players on the map, added up. The edge is shown when each team has 20+ matches on the map.',
    pick: 'Pick',
    ban: 'Ban',
    noEdge: 'No clear edge on any map',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Players',
    playerLine: (level, elo) => `Lvl ${level} · ${elo} ELO`,
  },
  uz: {
    title: 'Jamoalarni solishtirish',
    subtitle: "Beshligingni yig'ib, raqiblar bilan solishtir: ELO, K/D, rollar, xaritalar va g'alaba imkoniyati",
    modeLabel: 'Nimani solishtiramiz',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Sening jamoang',
    rivals: 'Raqiblar',
    slot: n => `${n}-o'yinchi`,
    nickPlaceholder: 'FACEIT nik',
    friends: "Do'stlardan qo'shish:",
    clear: 'Tozalash',
    submit: 'Jamoalarni solishtirish',
    loading: 'Yuklanmoqda…',
    needPlayers: "Har bir jamoaga kamida bitta o'yinchi kirit",
    notFound: nick => `«${nick}» o'yinchisi FACEIT'da topilmadi — nikni tekshir`,
    failed: "FACEIT ma'lumotlarini yuklab bo'lmadi. Bir daqiqadan keyin qayta urinib ko'r",
    chance: "G'alaba imkoniyati",
    favorite: (team, p) => `Favorit — ${team}: ${p}%`,
    uneven: (a, b) => `Jamoalar teng emas (${a} ga ${b}) — imkoniyatlar taxminiy.`,
    even: 'Jamoalar taxminan teng: 50/50',
    chanceHint: "Elo formulasi bo'yicha o'yinchilar «kuchi»dan baholangan: ELO va har biri o'z lobbisida qanchalik ishonchli o'ynashi. Bu prognoz, kafolat emas.",
    teamA: 'Sening jamoang',
    teamB: 'Raqiblar',
    rows: {
      avg_elo: "O'rtacha ELO",
      strength: 'Lobbi hisobidagi kuch',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Hedshotlar',
      avg_win_rate: "G'alabalar",
    },
    rowsTitle: "Jamoa bo'yicha o'rtacha",
    roles: 'Rollar',
    missing: roles => `Yo'q: ${roles}`,
    allRoles: 'Barcha rollar joyida',
    maps: 'Xaritalar',
    mapsHint: "Jamoa o'yinchilarining xaritadagi barcha matchlari va g'alabalari yig'indisi. Ustunlik har bir jamoada xaritada 20+ match bo'lsa ko'rsatiladi.",
    pick: 'Oling',
    ban: 'Ban qiling',
    noEdge: "Hech bir xaritada aniq ustunlik yo'q",
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: "O'yinchilar",
    playerLine: (level, elo) => `${level}-daraja · ${elo} ELO`,
  },
  uk: {
    title: 'Порівняння команд',
    subtitle: 'Збери свою п’ятірку й порівняй із суперниками: ELO, K/D, ролі, карти й шанс на перемогу',
    modeLabel: 'Що порівнюємо',
    modePlayers: '1 на 1',
    modeTeams: '5 на 5',
    yourTeam: 'Твоя команда',
    rivals: 'Суперники',
    slot: n => `Гравець ${n}`,
    nickPlaceholder: 'Нік на FACEIT',
    friends: 'Додати з друзів:',
    clear: 'Очистити',
    submit: 'Порівняти команди',
    loading: 'Завантаження…',
    needPlayers: 'Введи хоча б одного гравця в кожній команді',
    notFound: nick => `Гравця «${nick}» не знайдено на FACEIT — перевір нік`,
    failed: 'Не вдалося завантажити дані FACEIT. Спробуй ще раз за хвилину',
    chance: 'Шанс на перемогу',
    favorite: (team, p) => `Фаворит — ${team}: ${p}%`,
    uneven: (a, b) => `Команди нерівні (${a} на ${b}) — шанси приблизні.`,
    even: 'Команди приблизно рівні: 50 на 50',
    chanceHint: 'Оцінка за формулою Ело із «сили» гравців: ELO плюс те, наскільки впевнено кожен грає у своєму лобі. Це прогноз, а не гарантія.',
    teamA: 'Твоя команда',
    teamB: 'Суперники',
    rows: {
      avg_elo: 'Середній ELO',
      strength: 'Сила з урахуванням лобі',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Хедшоти',
      avg_win_rate: 'Вінрейт',
    },
    rowsTitle: 'У середньому по команді',
    roles: 'Ролі',
    missing: roles => `Немає: ${roles}`,
    allRoles: 'Усі ролі на місці',
    maps: 'Карти',
    mapsHint: 'Сума матчів і перемог усіх гравців команди на карті. Перевагу рахуємо, якщо в кожної команди від 20 матчів на карті.',
    pick: 'Беріть',
    ban: 'Баньте',
    noEdge: 'Явної переваги на жодній карті немає',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Гравці',
    playerLine: (level, elo) => `Рів. ${level} · ${elo} ELO`,
  },
  pt: {
    title: 'Comparar times',
    subtitle: 'Monte seu time de cinco e compare com os adversários: ELO, K/D, funções, mapas e chance de vitória',
    modeLabel: 'O que comparar',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Seu time',
    rivals: 'Adversários',
    slot: n => `Jogador ${n}`,
    nickPlaceholder: 'Nick no FACEIT',
    friends: 'Adicionar dos amigos:',
    clear: 'Limpar',
    submit: 'Comparar times',
    loading: 'Carregando…',
    needPlayers: 'Coloque pelo menos um jogador em cada time',
    notFound: nick => `Jogador “${nick}” não encontrado no FACEIT — confira o nick`,
    failed: 'Não deu pra carregar os dados do FACEIT. Tente de novo em um minuto',
    chance: 'Chance de vitória',
    favorite: (team, p) => `Favorito — ${team}: ${p}%`,
    uneven: (a, b) => `Times desiguais (${a} contra ${b}) — as chances são aproximadas.`,
    even: 'Os times estão equilibrados: 50/50',
    chanceHint: 'Estimativa pela fórmula Elo a partir da força de cada jogador: ELO mais o quanto ele joga com confiança no próprio lobby. É uma previsão, não uma garantia.',
    teamA: 'Seu time',
    teamB: 'Adversários',
    rows: {
      avg_elo: 'ELO médio',
      strength: 'Força (ajustada ao lobby)',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Headshots',
      avg_win_rate: 'Taxa de vitória',
    },
    rowsTitle: 'Média do time',
    roles: 'Funções',
    missing: roles => `Faltando: ${roles}`,
    allRoles: 'Todas as funções cobertas',
    maps: 'Mapas',
    mapsHint: 'Soma das partidas e vitórias de todos os jogadores do time no mapa. A vantagem aparece quando cada time tem 20+ partidas no mapa.',
    pick: 'Pick',
    ban: 'Ban',
    noEdge: 'Nenhuma vantagem clara em nenhum mapa',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Jogadores',
    playerLine: (level, elo) => `Nív. ${level} · ${elo} ELO`,
  },
  es: {
    title: 'Comparar equipos',
    subtitle: 'Arma tu equipo de cinco y compáralo con los rivales: ELO, K/D, roles, mapas y probabilidad de ganar',
    modeLabel: 'Qué comparar',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Tu equipo',
    rivals: 'Rivales',
    slot: n => `Jugador ${n}`,
    nickPlaceholder: 'Nick de FACEIT',
    friends: 'Añadir de amigos:',
    clear: 'Limpiar',
    submit: 'Comparar equipos',
    loading: 'Cargando…',
    needPlayers: 'Introduce al menos un jugador en cada equipo',
    notFound: nick => `No se encontró a «${nick}» en FACEIT — revisa el nick`,
    failed: 'No se pudieron cargar los datos de FACEIT. Inténtalo de nuevo en un minuto',
    chance: 'Probabilidad de ganar',
    favorite: (team, p) => `Favorito — ${team}: ${p}%`,
    uneven: (a, b) => `Equipos desiguales (${a} contra ${b}) — las probabilidades son aproximadas.`,
    even: 'Los equipos están igualados: 50/50',
    chanceHint: 'Estimación con la fórmula Elo a partir de la fuerza de cada jugador: ELO más la seguridad con la que juega en su propio lobby. Es una predicción, no una garantía.',
    teamA: 'Tu equipo',
    teamB: 'Rivales',
    rows: {
      avg_elo: 'ELO medio',
      strength: 'Fuerza (según el lobby)',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Headshots',
      avg_win_rate: '% de victorias',
    },
    rowsTitle: 'Media del equipo',
    roles: 'Roles',
    missing: roles => `Falta: ${roles}`,
    allRoles: 'Todos los roles cubiertos',
    maps: 'Mapas',
    mapsHint: 'Suma de partidas y victorias de todos los jugadores del equipo en el mapa. La ventaja se muestra cuando cada equipo tiene 20+ partidas en el mapa.',
    pick: 'Pick',
    ban: 'Ban',
    noEdge: 'No hay ventaja clara en ningún mapa',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Jugadores',
    playerLine: (level, elo) => `Nv. ${level} · ${elo} ELO`,
  },
  de: {
    title: 'Teamvergleich',
    subtitle: 'Stell dein Fünferteam zusammen und vergleich es mit den Gegnern: ELO, K/D, Rollen, Maps und Siegchance',
    modeLabel: 'Was vergleichen',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Dein Team',
    rivals: 'Gegner',
    slot: n => `Spieler ${n}`,
    nickPlaceholder: 'FACEIT-Nickname',
    friends: 'Aus Freunden hinzufügen:',
    clear: 'Leeren',
    submit: 'Teams vergleichen',
    loading: 'Lädt…',
    needPlayers: 'Gib in jedem Team mindestens einen Spieler ein',
    notFound: nick => `Spieler „${nick}“ wurde auf FACEIT nicht gefunden — prüf den Nickname`,
    failed: 'FACEIT-Daten konnten nicht geladen werden. Versuch es in einer Minute nochmal',
    chance: 'Siegchance',
    favorite: (team, p) => `Favorit — ${team}: ${p}%`,
    uneven: (a, b) => `Ungleiche Teams (${a} gegen ${b}) — die Chancen sind nur grob.`,
    even: 'Die Teams sind etwa gleich stark: 50/50',
    chanceHint: 'Geschätzt mit der Elo-Formel aus der „Stärke“ der Spieler: ELO plus wie souverän jeder in seiner eigenen Lobby spielt. Eine Prognose, keine Garantie.',
    teamA: 'Dein Team',
    teamB: 'Gegner',
    rows: {
      avg_elo: 'Durchschnitts-ELO',
      strength: 'Stärke (lobbybereinigt)',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Headshots',
      avg_win_rate: 'Winrate',
    },
    rowsTitle: 'Teamdurchschnitt',
    roles: 'Rollen',
    missing: roles => `Fehlt: ${roles}`,
    allRoles: 'Alle Rollen besetzt',
    maps: 'Maps',
    mapsHint: 'Alle Matches und Siege der Teamspieler auf der Map, zusammengezählt. Ein Vorteil wird gezeigt, wenn jedes Team 20+ Matches auf der Map hat.',
    pick: 'Picken',
    ban: 'Bannen',
    noEdge: 'Auf keiner Map ein klarer Vorteil',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Spieler',
    playerLine: (level, elo) => `Level ${level} · ${elo} ELO`,
  },
  pl: {
    title: 'Porównanie drużyn',
    subtitle: 'Złóż swoją piątkę i porównaj z rywalami: ELO, K/D, role, mapy i szansa na wygraną',
    modeLabel: 'Co porównujemy',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Twoja drużyna',
    rivals: 'Rywale',
    slot: n => `Gracz ${n}`,
    nickPlaceholder: 'Nick na FACEIT',
    friends: 'Dodaj ze znajomych:',
    clear: 'Wyczyść',
    submit: 'Porównaj drużyny',
    loading: 'Ładowanie…',
    needPlayers: 'Wpisz co najmniej jednego gracza w każdej drużynie',
    notFound: nick => `Nie znaleziono gracza „${nick}” na FACEIT — sprawdź nick`,
    failed: 'Nie udało się załadować danych FACEIT. Spróbuj ponownie za minutę',
    chance: 'Szansa na wygraną',
    favorite: (team, p) => `Faworyt — ${team}: ${p}%`,
    uneven: (a, b) => `Drużyny nierówne (${a} na ${b}) — szanse są przybliżone.`,
    even: 'Drużyny są mniej więcej równe: 50/50',
    chanceHint: 'Szacunek wg wzoru Elo z „siły” graczy: ELO plus to, jak pewnie każdy gra we własnym lobby. To prognoza, a nie gwarancja.',
    teamA: 'Twoja drużyna',
    teamB: 'Rywale',
    rows: {
      avg_elo: 'Średnie ELO',
      strength: 'Siła (z uwzgl. lobby)',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Headshoty',
      avg_win_rate: 'Winrate',
    },
    rowsTitle: 'Średnio w drużynie',
    roles: 'Role',
    missing: roles => `Brak: ${roles}`,
    allRoles: 'Wszystkie role obsadzone',
    maps: 'Mapy',
    mapsHint: 'Suma meczów i wygranych wszystkich graczy drużyny na mapie. Przewagę liczymy, gdy każda drużyna ma 20+ meczów na mapie.',
    pick: 'Bierzcie',
    ban: 'Banujcie',
    noEdge: 'Na żadnej mapie nie ma wyraźnej przewagi',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Gracze',
    playerLine: (level, elo) => `Poz. ${level} · ${elo} ELO`,
  },
  tr: {
    title: 'Takım karşılaştırma',
    subtitle: 'Beşlini kur ve rakiplerle karşılaştır: ELO, K/D, roller, haritalar ve kazanma şansı',
    modeLabel: 'Neyi karşılaştırıyoruz',
    modePlayers: '1v1',
    modeTeams: '5v5',
    yourTeam: 'Senin takımın',
    rivals: 'Rakipler',
    slot: n => `Oyuncu ${n}`,
    nickPlaceholder: 'FACEIT nicki',
    friends: 'Arkadaşlardan ekle:',
    clear: 'Temizle',
    submit: 'Takımları karşılaştır',
    loading: 'Yükleniyor…',
    needPlayers: 'Her takıma en az bir oyuncu gir',
    notFound: nick => `“${nick}” oyuncusu FACEIT'te bulunamadı — nicki kontrol et`,
    failed: 'FACEIT verileri yüklenemedi. Bir dakika sonra tekrar dene',
    chance: 'Kazanma şansı',
    favorite: (team, p) => `Favori — ${team}: ${p}%`,
    uneven: (a, b) => `Takımlar eşit değil (${a} - ${b}) — şanslar yaklaşık.`,
    even: 'Takımlar aşağı yukarı eşit: 50/50',
    chanceHint: 'Oyuncuların “gücünden” Elo formülüyle tahmin edildi: ELO artı her birinin kendi lobisinde ne kadar güvenle oynadığı. Bu bir tahmin, garanti değil.',
    teamA: 'Senin takımın',
    teamB: 'Rakipler',
    rows: {
      avg_elo: 'Ortalama ELO',
      strength: 'Güç (lobiye göre)',
      avg_kd: 'K/D',
      avg_adr: 'ADR',
      avg_hs: 'Headshot',
      avg_win_rate: 'Kazanma oranı',
    },
    rowsTitle: 'Takım ortalaması',
    roles: 'Roller',
    missing: roles => `Eksik: ${roles}`,
    allRoles: 'Tüm roller tamam',
    maps: 'Haritalar',
    mapsHint: 'Takım oyuncularının haritadaki tüm maç ve galibiyetlerinin toplamı. Üstünlük, her takımın haritada 20+ maçı varsa gösterilir.',
    pick: 'Seçin',
    ban: 'Banlayın',
    noEdge: 'Hiçbir haritada belirgin üstünlük yok',
    edge: e => `${e > 0 ? '+' : ''}${e.toFixed(0)}%`,
    players: 'Oyuncular',
    playerLine: (level, elo) => `Sv. ${level} · ${elo} ELO`,
  },
}

// Как показывать строки сводки. better: у кого больше — тот лучше (у всех строк так).
const ROWS = [
  { key: 'avg_elo', fmt: v => Math.round(v) },
  { key: 'strength', fmt: v => `≈ ${Math.round(v)}` },
  { key: 'avg_kd', fmt: v => v.toFixed(2) },
  { key: 'avg_adr', fmt: v => v.toFixed(1) },
  { key: 'avg_hs', fmt: v => `${Math.round(v)}%` },
  { key: 'avg_win_rate', fmt: v => `${Math.round(v)}%` },
]

const fill = list => [...list, ...Array(SIZE).fill('')].slice(0, SIZE)
const split = s => (s ? s.split(',').map(x => x.trim()).filter(Boolean) : [])
const clean = list => list.map(x => x.trim()).filter(Boolean)

function loadMyTeam() {
  try {
    const v = JSON.parse(localStorage.getItem(MY_TEAM_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []
  } catch {
    return []
  }
}

const inputClass = 'h-12 w-full rounded-xl border bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]'

function TeamInputs({ title, color, values, onChange, bad }) {
  const t = useT(T)
  return (
    <fieldset className="flex min-w-0 flex-col gap-2.5">
      <legend className={`mb-2.5 font-display text-lg font-bold ${color}`}>{title}</legend>
      {values.map((v, i) => (
        <NickField key={i} value={v} placeholder={t.nickPlaceholder} aria-label={`${title}: ${t.slot(i + 1)}`}
          onChange={nv => onChange(values.map((x, j) => (j === i ? nv : x)))}
          className={`${inputClass} ${bad && v.trim().toLowerCase() === bad.toLowerCase() ? 'border-loss' : 'border-white/10'}`} />
      ))}
    </fieldset>
  )
}

export default function Teams({ initialA = '', initialB = '' }) {
  const t = useT(T)
  const { lang } = useLang()
  const roles = useT(ROLES)
  const { token, me, authed } = useAuth()

  const fromUrl = Boolean(initialA && initialB)
  const [a, setA] = useState(() => {
    if (initialA) return fill(split(initialA))
    const saved = loadMyTeam()
    if (saved.length) return fill(saved)
    return fill(me?.faceit_nickname ? [me.faceit_nickname] : [])
  })
  const [b, setB] = useState(() => fill(split(initialB)))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(fromUrl)
  const [error, setError] = useState(null) // { kind: 'need' | 'notFound' | 'failed', nick? }
  const [query, setQuery] = useState(() => (fromUrl ? { a: split(initialA), b: split(initialB) } : null))
  const [friends, setFriends] = useState([])

  // Ник из аккаунта приходит позже первой отрисовки — ставим его в пустую команду.
  const myNick = me?.faceit_nickname ?? ''
  const [nickFor, setNickFor] = useState(myNick)
  if (nickFor !== myNick) {
    setNickFor(myNick)
    if (myNick && clean(a).length === 0) setA(fill([myNick]))
  }

  useEffect(() => {
    if (!token) return
    let ignore = false
    authed('/api/friends/leaderboard')
      .then(d => { if (!ignore) setFriends((d.players ?? []).map(p => p.nickname)) })
      .catch(() => {}) // без друзей страница всё равно работает
    return () => { ignore = true }
  }, [token, authed])

  useEffect(() => {
    if (!query) return
    let ignore = false
    const q = `a=${query.a.map(encodeURIComponent).join(',')}&b=${query.b.map(encodeURIComponent).join(',')}`
    getJSON(`/api/teams?${q}`)
      .then(d => { if (!ignore) { setData(d); setError(null) } })
      .catch(err => {
        if (ignore) return
        setData(null)
        setError(err.status === 404 && err.body?.nickname
          ? { kind: 'notFound', nick: err.body.nickname }
          : { kind: 'failed', message: err.status === 429 || err.status === 502 ? err.message : '' })
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [query])

  function onSubmit(e) {
    e.preventDefault()
    const na = clean(a)
    const nb = clean(b)
    if (!na.length || !nb.length) {
      setError({ kind: 'need' })
      return
    }
    try { localStorage.setItem(MY_TEAM_KEY, JSON.stringify(na)) } catch { /* приватный режим */ }
    const href = teamsHref(na, nb, lang)
    if (href !== window.location.pathname + window.location.search) {
      go(href) // новый адрес — страница пересоздастся (key в App) и загрузит данные
      return
    }
    setLoading(true)
    setError(null)
    setQuery({ a: na, b: nb })
  }

  function addFriend(nick) {
    if (a.some(x => x.trim().toLowerCase() === nick.toLowerCase())) return
    const i = a.findIndex(x => !x.trim())
    if (i >= 0) setA(a.map((x, j) => (j === i ? nick : x)))
  }

  const freeFriends = friends.filter(f => !a.some(x => x.trim().toLowerCase() === f.toLowerCase()))
  // Прогноз, а не гарантия: на экране не пишем «0%» и «100%».
  const chance = data ? Math.min(99, Math.max(1, Math.round(data.win_chance))) : 50
  const edges = (data?.maps ?? []).filter(m => m.edge !== null)
  const picks = edges.filter(m => m.edge >= EDGE_MIN).sort((x, y) => y.edge - x.edge)
  const bans = edges.filter(m => m.edge <= -EDGE_MIN).sort((x, y) => x.edge - y.edge)

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
          <p className="text-muted">{t.subtitle}</p>
        </div>
        <ModeSwitch active="teams" />
      </div>

      <Card className="p-5 sm:p-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <div className="grid gap-6 md:grid-cols-2 md:gap-8">
            <div className="flex min-w-0 flex-col gap-3">
              <TeamInputs title={t.yourTeam} color="text-accent" values={a} onChange={setA} bad={error?.nick} />
              {freeFriends.length > 0 && clean(a).length < SIZE && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                  <span>{t.friends}</span>
                  {freeFriends.map(f => (
                    <button key={f} type="button" onClick={() => addFriend(f)}
                      className="min-h-11 rounded-full border border-white/10 px-3.5 text-sm font-semibold text-soft hover:border-accent/40 hover:text-white">
                      + {f}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <TeamInputs title={t.rivals} color="text-rival" values={b} onChange={setB} bad={error?.nick} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={loading}
              className="h-12 rounded-xl bg-accent px-7 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
              {loading ? t.loading : t.submit}
            </button>
            <button type="button" onClick={() => { setB(fill([])); setData(null); setError(null) }}
              className="h-12 rounded-xl px-4 text-sm font-semibold text-muted hover:text-white">
              {t.clear}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-loss">
              {error.kind === 'need' ? t.needPlayers : error.kind === 'notFound' ? t.notFound(error.nick) : (error.message || t.failed)}
            </p>
          )}
        </form>
      </Card>

      {data && !loading && (
        <>
          {/* Вывод сверху: кто фаворит и насколько */}
          <Card className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6">
            <span className="text-sm text-muted">{t.chance}</span>
            <p className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {Math.abs(chance - 50) < 3 ? t.even
                : chance > 50 ? t.favorite(t.teamA, chance) : t.favorite(t.teamB, 100 - chance)}
            </p>
            <div className="flex h-3 overflow-hidden rounded-full bg-white/5" aria-hidden="true">
              <div className="bg-accent" style={{ width: `${chance}%` }} />
              <div className="bg-rival" style={{ width: `${100 - chance}%` }} />
            </div>
            <div className="flex justify-between text-sm font-semibold tabular-nums">
              <span className="text-accent">{t.teamA} · {chance}%</span>
              <span className="text-rival">{100 - chance}% · {t.teamB}</span>
            </div>
            {data.a.players.length !== data.b.players.length && (
              <p className="text-sm text-soft">{t.uneven(data.a.players.length, data.b.players.length)}</p>
            )}
            <p className="text-xs text-muted">{t.chanceHint}</p>
          </Card>

          <Card className="flex flex-col gap-1 p-5 sm:p-7">
            <h2 className="mb-3 font-display text-xl font-bold">{t.rowsTitle}</h2>
            <div className="flex justify-between gap-2 pb-2 text-xs font-semibold uppercase tracking-wide">
              <span className="w-24 text-accent sm:w-28">{t.teamA}</span>
              <span className="w-24 text-right text-rival sm:w-28">{t.teamB}</span>
            </div>
            {ROWS.map(r => {
              const va = r.key === 'strength' ? data.a.summary.strength : data.a.summary[r.key]
              const vb = r.key === 'strength' ? data.b.summary.strength : data.b.summary[r.key]
              const fa = String(r.fmt(va))
              const fb = String(r.fmt(vb))
              const aWins = fa !== fb && va > vb
              const bWins = fa !== fb && vb > va
              return (
                <div key={r.key} className="flex items-center justify-between gap-2 border-t border-white/5 py-3">
                  <span className={`w-24 font-display text-lg font-bold tabular-nums sm:w-28 ${aWins ? 'text-accent' : 'text-soft'}`}>{fa}</span>
                  <span className="min-w-0 flex-1 text-center text-sm text-muted">{t.rows[r.key]}</span>
                  <span className={`w-24 text-right font-display text-lg font-bold tabular-nums sm:w-28 ${bWins ? 'text-rival' : 'text-soft'}`}>{fb}</span>
                </div>
              )
            })}
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            {[['a', t.teamA, 'text-accent', 'accent'], ['b', t.teamB, 'text-rival', 'rival']].map(([side, title, color, ring]) => (
              <Card key={side} className="flex min-w-0 flex-col gap-4 p-5 sm:p-7">
                <h2 className={`font-display text-xl font-bold ${color}`}>{title}</h2>
                <ul className="flex flex-col gap-1">
                  {data[side].players.map(p => (
                    <li key={p.nickname}>
                      <a href={playerHref(p.nickname, lang)}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.04]">
                        <Avatar src={p.avatar} size={36} ring={ring} />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-semibold">{p.nickname}</span>
                          <span className="truncate text-xs text-muted">{t.playerLine(p.level, p.elo)} · {roles[p.role] ?? p.role}</span>
                        </span>
                        <span className="flex-none text-right text-sm tabular-nums text-soft">
                          {p.stats.kd.toFixed(2)} <span className="text-muted">K/D</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col gap-1.5 border-t border-white/5 pt-4 text-sm">
                  <span className="text-muted">{t.roles}</span>
                  <span className="text-soft">
                    {Object.entries(data[side].summary.roles).map(([role, n]) => `${roles[role] ?? role} × ${n}`).join(' · ')}
                  </span>
                  <span className={data[side].summary.missing_role.length && data[side].players.length === 5 ? 'text-loss' : 'text-muted'}>
                    {data[side].summary.missing_role.length
                      ? t.missing(data[side].summary.missing_role.map(r => roles[r] ?? r).join(', '))
                      : t.allRoles}
                  </span>
                </div>
              </Card>
            ))}
          </div>

          <Card className="flex flex-col gap-4 p-5 sm:p-7">
            <h2 className="font-display text-xl font-bold">{t.maps}</h2>
            {picks.length === 0 && bans.length === 0 && <p className="text-soft">{t.noEdge}</p>}
            {[[t.pick, picks, 'text-accent'], [t.ban, bans, 'text-loss']].map(([label, list, color]) => list.length > 0 && (
              <div key={label} className="flex flex-col gap-1">
                <span className={`text-sm font-semibold ${color}`}>{label}</span>
                {list.map(m => (
                  <div key={m.map} className="flex items-center justify-between gap-3 border-t border-white/5 py-2.5 text-sm">
                    <span className="min-w-0 flex-1 truncate font-semibold">{m.map}</span>
                    <span className="flex-none tabular-nums text-accent">{Math.round(m.a.win_rate)}%</span>
                    <span className="flex-none text-muted">/</span>
                    <span className="flex-none tabular-nums text-rival">{Math.round(m.b.win_rate)}%</span>
                    <span className={`w-12 flex-none text-right font-semibold tabular-nums ${color}`}>{t.edge(m.edge)}</span>
                  </div>
                ))}
              </div>
            ))}
            <p className="text-xs text-muted">{t.mapsHint}</p>
          </Card>
        </>
      )}
    </div>
  )
}

// Переключатель «1 на 1 / 5 на 5» — общий для «Сравнения» и «Команд».
export function ModeSwitch({ active }) {
  const t = useT(T)
  const { lang } = useLang()
  const items = [['players', t.modePlayers, pageHref('compare', lang)], ['teams', t.modeTeams, pageHref('teams', lang)]]
  return (
    <nav aria-label={t.modeLabel} className="inline-flex self-start rounded-xl border border-white/10 bg-white/[0.04] p-1">
      {items.map(([id, label, href]) => (
        <a key={id} href={href} aria-current={active === id ? 'page' : undefined}
          className={`flex h-11 items-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors ${
            active === id ? 'bg-accent/15 text-accent' : 'text-muted hover:text-white'}`}>
          {label}
        </a>
      ))}
    </nav>
  )
}
