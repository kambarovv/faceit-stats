import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import CompareMaps from '../components/CompareMaps'
import MetTogether from '../components/MetTogether'
import NickField from '../components/NickField'
import { ModeSwitch } from './Teams'
import { Avatar, Card, Segmented } from '../components/ui'
import { useT } from '../lang'
import { ROLES } from '../roles'
import { compareHref, go } from '../route'
import { useAuth } from '../useAuth'

const T = {
  ru: {
    // Названия строк из API → как показать человеку
    labels: {
      'HS %': 'Хедшоты',
      'Win rate %': 'Винрейт',
      'Entry success %': 'Первая дуэль',
      'Clutch 1v1 %': 'Клатчи 1 на 1',
    },
    periods: [
      { value: 'recent', label: 'Последние матчи' },
      { value: 'all', label: 'Всё время' },
    ],
    player: (level, elo, role) => `Уровень ${level} · ${elo} ELO · ${role}`,
    title: 'Сравнение игроков',
    subtitle: 'Кто сильнее и в чём — в последних матчах и за всё время',
    first: 'Первый игрок',
    second: 'Второй игрок',
    nickPlaceholder: 'Ник на FACEIT',
    loading: 'Загрузка…',
    submit: 'Сравнить',
    notFound: 'Один из игроков не найден. Проверь ники.',
    periodLabel: 'Период сравнения',
    recentNote: 'До 20 последних матчей у каждого. Первая дуэль и клатчи — только за всё время',
    allNote: 'Всё время — включая матчи CS:GO',
    tie: (a, b) => `Равенство по категориям: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} впереди по категориям: ${wins} из ${total}`,
    stronger: nick => `С учётом уровня соперников сильнее ${nick}`,
    even: 'С учётом уровня соперников — примерно на равных',
    strength: (nick, elo) => `${nick}: игра тянет на ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} играет против соперников сильнее (≈ ${elo} ELO), поэтому цифры ${weak} пересчитаны под его лобби: мелкие цифры «≈» — сколько это стоило бы там. Хедшоты не пересчитываем — это манера стрельбы.`,
    sameLobby: 'Уровень соперников у обоих примерно одинаковый — сравниваем цифры как есть.',
    inLobby: v => `≈ ${v} у сильных`,
    how: 'Как считаем: FACEIT подбирает соперников по ELO. Каждые 1000 ELO разницы считаем игрой «вдвое сложнее»: K/D и шансы на победу делим на 2, ADR — примерно на 1.4 (урон падает мягче, чем K/D). Это оценка, точной формулы FACEIT не публикует.',
  },
  en: {
    labels: {
      'HS %': 'Headshots',
      'Win rate %': 'Win rate',
      'Entry success %': 'Opening duels',
      'Clutch 1v1 %': '1v1 clutches',
    },
    periods: [
      { value: 'recent', label: 'Recent matches' },
      { value: 'all', label: 'All time' },
    ],
    player: (level, elo, role) => `Level ${level} · ${elo} ELO · ${role}`,
    title: 'Compare players',
    subtitle: 'Who\'s stronger and where — in recent matches and over all time',
    first: 'First player',
    second: 'Second player',
    nickPlaceholder: 'FACEIT nickname',
    loading: 'Loading…',
    submit: 'Compare',
    notFound: 'One of the players wasn\'t found. Check the nicknames.',
    periodLabel: 'Comparison period',
    recentNote: 'Up to the last 20 matches each. Opening duels and clutches — all time only',
    allNote: 'All time — including CS:GO matches',
    tie: (a, b) => `Tied on categories: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} leads on categories: ${wins} of ${total}`,
    stronger: nick => `Adjusted for opponent strength, ${nick} is stronger`,
    even: 'Adjusted for opponent strength — roughly even',
    strength: (nick, elo) => `${nick}: plays like ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} faces stronger opponents (≈ ${elo} ELO), so ${weak}'s numbers are converted to that lobby: the small "≈" numbers show what they'd be worth there. Headshots aren't converted — that's aiming style.`,
    sameLobby: 'Both face opponents of about the same level — numbers are compared as they are.',
    inLobby: v => `≈ ${v} vs stronger`,
    how: 'How it works: FACEIT matches you with opponents of similar ELO. Every 1000 ELO of difference counts as "twice as hard": K/D and the odds of winning are halved, ADR drops about 1.4× (damage falls more gently than K/D). It\'s an estimate — FACEIT doesn\'t publish an exact formula.',
  },
  uz: {
    labels: {
      'HS %': 'Hedshotlar',
      'Win rate %': "G'alabalar",
      'Entry success %': 'Birinchi duel',
      'Clutch 1v1 %': '1v1 clutchlar',
    },
    periods: [
      { value: 'recent', label: 'Oxirgi matchlar' },
      { value: 'all', label: 'Butun vaqt' },
    ],
    player: (level, elo, role) => `${level}-daraja · ${elo} ELO · ${role}`,
    title: "O'yinchilarni solishtirish",
    subtitle: 'Kim kuchliroq va nimada — oxirgi matchlarda va butun vaqt davomida',
    first: "Birinchi o'yinchi",
    second: "Ikkinchi o'yinchi",
    nickPlaceholder: 'FACEIT nik',
    loading: 'Yuklanmoqda…',
    submit: 'Solishtirish',
    notFound: "O'yinchilardan biri topilmadi. Niklarni tekshir.",
    periodLabel: 'Solishtirish davri',
    recentNote: 'Har biridan oxirgi 20 tagacha match. Birinchi duel va clutchlar — faqat butun vaqt uchun',
    allNote: 'Butun vaqt — CS:GO matchlari ham kiradi',
    tie: (a, b) => `Kategoriyalar bo'yicha durang: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} kategoriyalar bo'yicha oldinda: ${total} tadan ${wins} tasi`,
    stronger: nick => `Raqiblar darajasini hisobga olsak, ${nick} kuchliroq`,
    even: 'Raqiblar darajasini hisobga olsak — taxminan teng',
    strength: (nick, elo) => `${nick}: o'yini ≈ ${elo} ELO darajasida`,
    lobby: (weak, strong, elo) =>
      `${strong} kuchliroq raqiblarga qarshi o'ynaydi (≈ ${elo} ELO), shuning uchun ${weak} raqamlari uning lobbisiga moslab qayta hisoblangan: kichik «≈» raqamlar u yerda qancha bo'lishini ko'rsatadi. Hedshotlarni qayta hisoblamaymiz — bu otish uslubi.`,
    sameLobby: 'Ikkalasida ham raqiblar darajasi taxminan bir xil — raqamlarni boricha solishtiramiz.',
    inLobby: v => `kuchlilarda ≈ ${v}`,
    how: "Qanday hisoblaymiz: FACEIT raqiblarni ELO bo'yicha tanlaydi. Har 1000 ELO farqni «ikki baravar qiyinroq» o'yin deb hisoblaymiz: K/D va g'alaba imkoniyatini 2 ga bo'lamiz, ADR ni — taxminan 1,4 ga (zarar K/D ga qaraganda sekinroq tushadi). Bu taxmin, FACEIT aniq formulani e'lon qilmaydi.",
  },
  uk: {
    labels: {
      'HS %': 'Хедшоти',
      'Win rate %': 'Вінрейт',
      'Entry success %': 'Перша дуель',
      'Clutch 1v1 %': 'Клатчі 1 на 1',
    },
    periods: [
      { value: 'recent', label: 'Останні матчі' },
      { value: 'all', label: 'Весь час' },
    ],
    player: (level, elo, role) => `Рівень ${level} · ${elo} ELO · ${role}`,
    title: 'Порівняння гравців',
    subtitle: 'Хто сильніший і в чому — в останніх матчах і за весь час',
    first: 'Перший гравець',
    second: 'Другий гравець',
    nickPlaceholder: 'Нік на FACEIT',
    loading: 'Завантаження…',
    submit: 'Порівняти',
    notFound: 'Одного з гравців не знайдено. Перевір ніки.',
    periodLabel: 'Період порівняння',
    recentNote: 'До 20 останніх матчів у кожного. Перша дуель і клатчі — лише за весь час',
    allNote: 'Весь час — включно з матчами CS:GO',
    tie: (a, b) => `Нічия за категоріями: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} попереду за категоріями: ${wins} з ${total}`,
    stronger: nick => `З урахуванням рівня суперників сильніший ${nick}`,
    even: 'З урахуванням рівня суперників — приблизно на рівних',
    strength: (nick, elo) => `${nick}: гра тягне на ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} грає проти сильніших суперників (≈ ${elo} ELO), тому цифри ${weak} перераховані під його лобі: дрібні цифри «≈» — скільки це було б там. Хедшоти не перераховуємо — це манера стрільби.`,
    sameLobby: 'Рівень суперників в обох приблизно однаковий — порівнюємо цифри як є.',
    inLobby: v => `≈ ${v} у сильних`,
    how: 'Як рахуємо: FACEIT підбирає суперників за ELO. Кожні 1000 ELO різниці вважаємо грою «удвічі складнішою»: K/D і шанси на перемогу ділимо на 2, ADR — приблизно на 1,4 (шкода падає повільніше, ніж K/D). Це оцінка, точної формули FACEIT не публікує.',
  },
  pt: {
    labels: {
      'HS %': 'Headshots',
      'Win rate %': 'Taxa de vitória',
      'Entry success %': 'Duelos de abertura',
      'Clutch 1v1 %': 'Clutches 1v1',
    },
    periods: [
      { value: 'recent', label: 'Partidas recentes' },
      { value: 'all', label: 'Todo o tempo' },
    ],
    player: (level, elo, role) => `Nível ${level} · ${elo} ELO · ${role}`,
    title: 'Comparar jogadores',
    subtitle: 'Quem é mais forte e em quê — nas partidas recentes e em todo o tempo',
    first: 'Primeiro jogador',
    second: 'Segundo jogador',
    nickPlaceholder: 'Nick no FACEIT',
    loading: 'Carregando…',
    submit: 'Comparar',
    notFound: 'Um dos jogadores não foi encontrado. Confira os nicks.',
    periodLabel: 'Período da comparação',
    recentNote: 'Até as últimas 20 partidas de cada um. Duelos de abertura e clutches — só de todo o tempo',
    allNote: 'Todo o tempo — incluindo partidas de CS:GO',
    tie: (a, b) => `Empate nas categorias: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} lidera nas categorias: ${wins} de ${total}`,
    stronger: nick => `Considerando o nível dos adversários, ${nick} é mais forte`,
    even: 'Considerando o nível dos adversários — praticamente empatados',
    strength: (nick, elo) => `${nick}: joga como ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} enfrenta adversários mais fortes (≈ ${elo} ELO), então os números de ${weak} foram convertidos pra esse lobby: os números pequenos com “≈” mostram quanto valeriam lá. Headshots não são convertidos — isso é estilo de mira.`,
    sameLobby: 'Os dois enfrentam adversários de nível parecido — comparamos os números como estão.',
    inLobby: v => `≈ ${v} contra mais fortes`,
    how: 'Como calculamos: o FACEIT escolhe adversários pelo ELO. Cada 1000 ELO de diferença conta como um jogo “duas vezes mais difícil”: K/D e chances de vitória são divididos por 2, o ADR por cerca de 1,4 (o dano cai mais devagar que o K/D). É uma estimativa — o FACEIT não publica uma fórmula exata.',
  },
  es: {
    labels: {
      'HS %': 'Headshots',
      'Win rate %': '% de victorias',
      'Entry success %': 'Duelos de apertura',
      'Clutch 1v1 %': 'Clutches 1v1',
    },
    periods: [
      { value: 'recent', label: 'Partidas recientes' },
      { value: 'all', label: 'Histórico' },
    ],
    player: (level, elo, role) => `Nivel ${level} · ${elo} ELO · ${role}`,
    title: 'Comparar jugadores',
    subtitle: 'Quién es más fuerte y en qué — en las partidas recientes y en el histórico',
    first: 'Primer jugador',
    second: 'Segundo jugador',
    nickPlaceholder: 'Nick de FACEIT',
    loading: 'Cargando…',
    submit: 'Comparar',
    notFound: 'No se encontró a uno de los jugadores. Revisa los nicks.',
    periodLabel: 'Periodo de comparación',
    recentNote: 'Hasta las últimas 20 partidas de cada uno. Duelos de apertura y clutches — solo del histórico',
    allNote: 'Histórico — incluidas las partidas de CS:GO',
    tie: (a, b) => `Empate en categorías: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} va por delante en categorías: ${wins} de ${total}`,
    stronger: nick => `Teniendo en cuenta el nivel de los rivales, ${nick} es más fuerte`,
    even: 'Teniendo en cuenta el nivel de los rivales — más o menos iguales',
    strength: (nick, elo) => `${nick}: juega como ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} juega contra rivales más fuertes (≈ ${elo} ELO), así que los números de ${weak} se han convertido a ese lobby: los números pequeños con «≈» muestran cuánto valdrían allí. Los headshots no se convierten — eso es estilo de puntería.`,
    sameLobby: 'Ambos juegan contra rivales de nivel parecido — comparamos los números tal cual.',
    inLobby: v => `≈ ${v} contra más fuertes`,
    how: 'Cómo lo calculamos: FACEIT te empareja con rivales según el ELO. Cada 1000 ELO de diferencia cuenta como un juego «el doble de difícil»: el K/D y las probabilidades de ganar se dividen entre 2, el ADR entre 1,4 aprox. (el daño baja más suave que el K/D). Es una estimación — FACEIT no publica una fórmula exacta.',
  },
  de: {
    labels: {
      'HS %': 'Headshots',
      'Win rate %': 'Winrate',
      'Entry success %': 'Eröffnungsduelle',
      'Clutch 1v1 %': '1v1-Clutches',
    },
    periods: [
      { value: 'recent', label: 'Letzte Matches' },
      { value: 'all', label: 'Gesamte Zeit' },
    ],
    player: (level, elo, role) => `Level ${level} · ${elo} ELO · ${role}`,
    title: 'Spieler vergleichen',
    subtitle: 'Wer ist stärker und worin — in den letzten Matches und über die gesamte Zeit',
    first: 'Erster Spieler',
    second: 'Zweiter Spieler',
    nickPlaceholder: 'FACEIT-Nickname',
    loading: 'Lädt…',
    submit: 'Vergleichen',
    notFound: 'Einer der Spieler wurde nicht gefunden. Prüf die Nicknames.',
    periodLabel: 'Vergleichszeitraum',
    recentNote: 'Bis zu 20 letzte Matches pro Spieler. Eröffnungsduelle und Clutches — nur über die gesamte Zeit',
    allNote: 'Gesamte Zeit — inklusive CS:GO-Matches',
    tie: (a, b) => `Gleichstand bei den Kategorien: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} liegt bei den Kategorien vorn: ${wins} von ${total}`,
    stronger: nick => `Unter Berücksichtigung der Gegnerstärke ist ${nick} stärker`,
    even: 'Unter Berücksichtigung der Gegnerstärke — etwa gleich stark',
    strength: (nick, elo) => `${nick}: spielt wie ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} spielt gegen stärkere Gegner (≈ ${elo} ELO), deshalb sind die Zahlen von ${weak} auf diese Lobby umgerechnet: Die kleinen „≈“-Zahlen zeigen, was sie dort wert wären. Headshots rechnen wir nicht um — das ist Aim-Stil.`,
    sameLobby: 'Beide spielen gegen Gegner auf etwa gleichem Niveau — wir vergleichen die Zahlen direkt.',
    inLobby: v => `≈ ${v} gegen Stärkere`,
    how: 'So rechnen wir: FACEIT sucht Gegner nach ELO aus. Alle 1000 ELO Unterschied zählen als „doppelt so schwer“: K/D und Siegchancen werden halbiert, ADR sinkt etwa um den Faktor 1,4 (Schaden fällt sanfter als K/D). Das ist eine Schätzung — FACEIT veröffentlicht keine genaue Formel.',
  },
  pl: {
    labels: {
      'HS %': 'Headshoty',
      'Win rate %': 'Winrate',
      'Entry success %': 'Pierwsze pojedynki',
      'Clutch 1v1 %': 'Clutche 1v1',
    },
    periods: [
      { value: 'recent', label: 'Ostatnie mecze' },
      { value: 'all', label: 'Cały czas' },
    ],
    player: (level, elo, role) => `Poziom ${level} · ${elo} ELO · ${role}`,
    title: 'Porównanie graczy',
    subtitle: 'Kto jest lepszy i w czym — w ostatnich meczach i przez cały czas',
    first: 'Pierwszy gracz',
    second: 'Drugi gracz',
    nickPlaceholder: 'Nick na FACEIT',
    loading: 'Ładowanie…',
    submit: 'Porównaj',
    notFound: 'Nie znaleziono jednego z graczy. Sprawdź nicki.',
    periodLabel: 'Okres porównania',
    recentNote: 'Do 20 ostatnich meczów każdego. Pierwsze pojedynki i clutche — tylko z całego czasu',
    allNote: 'Cały czas — łącznie z meczami CS:GO',
    tie: (a, b) => `Remis w kategoriach: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} prowadzi w kategoriach: ${wins} z ${total}`,
    stronger: nick => `Biorąc pod uwagę poziom rywali, lepszy jest ${nick}`,
    even: 'Biorąc pod uwagę poziom rywali — mniej więcej po równo',
    strength: (nick, elo) => `${nick}: gra na ≈ ${elo} ELO`,
    lobby: (weak, strong, elo) =>
      `${strong} gra przeciwko silniejszym rywalom (≈ ${elo} ELO), więc liczby gracza ${weak} są przeliczone na jego lobby: małe liczby „≈” pokazują, ile byłyby tam warte. Headshotów nie przeliczamy — to styl strzelania.`,
    sameLobby: 'Obaj grają z rywalami na podobnym poziomie — porównujemy liczby bez zmian.',
    inLobby: v => `≈ ${v} u silniejszych`,
    how: 'Jak liczymy: FACEIT dobiera rywali według ELO. Każde 1000 ELO różnicy traktujemy jako grę „dwa razy trudniejszą”: K/D i szanse na wygraną dzielimy przez 2, ADR — mniej więcej przez 1,4 (obrażenia spadają łagodniej niż K/D). To szacunek — FACEIT nie publikuje dokładnego wzoru.',
  },
  tr: {
    labels: {
      'HS %': 'Headshot',
      'Win rate %': 'Kazanma oranı',
      'Entry success %': 'Açılış düelloları',
      'Clutch 1v1 %': '1v1 clutch',
    },
    periods: [
      { value: 'recent', label: 'Son maçlar' },
      { value: 'all', label: 'Tüm zamanlar' },
    ],
    player: (level, elo, role) => `Seviye ${level} · ${elo} ELO · ${role}`,
    title: 'Oyuncu karşılaştırma',
    subtitle: 'Kim daha güçlü ve hangi konuda — son maçlarda ve tüm zamanlarda',
    first: 'Birinci oyuncu',
    second: 'İkinci oyuncu',
    nickPlaceholder: 'FACEIT nicki',
    loading: 'Yükleniyor…',
    submit: 'Karşılaştır',
    notFound: 'Oyunculardan biri bulunamadı. Nickleri kontrol et.',
    periodLabel: 'Karşılaştırma dönemi',
    recentNote: "Her biri için son 20 maça kadar. Açılış düelloları ve clutch'lar — sadece tüm zamanlar",
    allNote: 'Tüm zamanlar — CS:GO maçları dahil',
    tie: (a, b) => `Kategorilerde beraberlik: ${a} — ${b}`,
    ahead: (nick, wins, total) => `${nick} kategorilerde önde: ${total} kategoriden ${wins} tanesinde`,
    stronger: nick => `Rakiplerin seviyesi hesaba katılınca ${nick} daha güçlü`,
    even: 'Rakiplerin seviyesi hesaba katılınca — aşağı yukarı eşit',
    strength: (nick, elo) => `${nick}: ≈ ${elo} ELO seviyesinde oynuyor`,
    lobby: (weak, strong, elo) =>
      `${strong} daha güçlü rakiplere karşı oynuyor (≈ ${elo} ELO), bu yüzden ${weak} oyuncusunun sayıları o lobiye göre yeniden hesaplandı: küçük “≈” sayıları orada ne kadar edeceğini gösterir. Headshot'ları yeniden hesaplamıyoruz — bu nişan alma tarzı.`,
    sameLobby: 'İkisinin de rakip seviyesi aşağı yukarı aynı — sayıları olduğu gibi karşılaştırıyoruz.',
    inLobby: v => `güçlülere karşı ≈ ${v}`,
    how: "Nasıl hesaplıyoruz: FACEIT rakipleri ELO'ya göre eşleştirir. Her 1000 ELO fark “iki kat daha zor” oyun sayılır: K/D ve kazanma şansı 2'ye bölünür, ADR yaklaşık 1,4'e (hasar K/D'den daha yavaş düşer). Bu bir tahmin — FACEIT kesin bir formül yayınlamıyor.",
  },
}

// Как форматировать каждую строку из API. Название берём из T.labels (нет — как пришло).
const FORMATS = {
  'K/D': v => v.toFixed(2),
  'ADR': v => v.toFixed(1),
  'HS %': v => `${Math.round(v)}%`,
  'Win rate %': v => `${Math.round(v)}%`,
  'Entry success %': v => `${Math.round(v)}%`,
  'Clutch 1v1 %': v => `${Math.round(v)}%`,
}

// Число, округлённое так же, как показываем (для сравнения «кто больше»).
const FORMAT_NUM = (name, v) => parseFloat((FORMATS[name] ?? String)(v))

function PlayerCard({ player, color, align = 'left' }) {
  const t = useT(T)
  const roles = useT(ROLES)
  const right = align === 'right'
  return (
    <Card className={`flex min-w-0 flex-1 basis-72 items-center gap-4 p-4 sm:p-6 ${right ? 'flex-row-reverse text-right' : ''}`}>
      <Avatar src={player.avatar} size={64} ring={color} />
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="break-all font-display text-2xl font-extrabold">{player.nickname}</span>
        <span className="text-sm text-muted">
          {t.player(player.level, player.elo, roles[player.role] ?? player.role)}
        </span>
      </div>
    </Card>
  )
}

// initialA, initialB — ники из адреса (#compare/<a>/<b>). Есть оба — сравниваем сразу.
export default function Compare({ initialA = '', initialB = '' }) {
  const t = useT(T)
  const { me } = useAuth()
  const [a, setA] = useState(initialA)
  // Вошёл и указал ник — подставляем его первым игроком (один раз, когда узнали ник).
  // Состояние меняем прямо при отрисовке: так React советует «подстраивать» состояние под новые данные.
  const myNick = me?.faceit_nickname || ''
  const [prefilled, setPrefilled] = useState(false)
  if (!prefilled && myNick) {
    setPrefilled(true)
    if (!a) setA(myNick)
  }
  const [b, setB] = useState(initialB)
  const [data, setData] = useState(null)
  const ready = Boolean(initialA && initialB)
  const [loading, setLoading] = useState(ready)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('recent')
  // Какую пару сравнивать. Новый объект — новый запрос (даже для тех же ников).
  const [pair, setPair] = useState(() => (ready ? { a: initialA, b: initialB } : null))

  useEffect(() => {
    if (!pair) return
    let ignore = false
    const q = `a=${encodeURIComponent(pair.a)}&b=${encodeURIComponent(pair.b)}`
    getJSON(`/api/compare?${q}`)
      .then(d => { if (!ignore) setData(d) })
      .catch(err => {
        if (ignore) return
        setError(err.message.includes('not found') ? 'notFound' : err.message)
        setData(null)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [pair])

  function onSubmit(e) {
    e.preventDefault()
    const na = a.trim()
    const nb = b.trim()
    if (!na || !nb) return
    // Другие ники — меняем адрес (ссылкой на сравнение можно поделиться). Те же — просто обновляем.
    if (na !== initialA || nb !== initialB) {
      go(compareHref(na, nb))
      return
    }
    setLoading(true)
    setError('')
    setPair({ a: na, b: nb })
  }

  // recent_rows = null, если у кого-то из игроков форма не загрузилась — тогда только «всё время».
  const hasRecent = Boolean(data?.recent_rows)
  const showRecent = hasRecent && period === 'recent'
  const rows = data ? (showRecent ? data.recent_rows : data.rows) : []
  // Победителя в строке выбираем по пересчитанным значениям (adj_a, adj_b): с учётом уровня соперников.
  // Округляем как на экране, чтобы «0.98 против 0.98» не считалось чьей-то победой.
  const winsA = rows.filter(r => FORMAT_NUM(r.name, r.adj_a) > FORMAT_NUM(r.name, r.adj_b)).length
  const winsB = rows.filter(r => FORMAT_NUM(r.name, r.adj_b) > FORMAT_NUM(r.name, r.adj_a)).length
  // «Игра тянет на N ELO» за выбранный период. Разница до 30 ELO — «на равных» (это шум).
  const strength = data ? (showRecent ? data.strength?.recent : data.strength?.all) : null
  const strongerNick = strength && Math.abs(strength.a - strength.b) > 30
    ? (strength.a > strength.b ? data.a.nickname : data.b.nickname) : null
  // У кого лобби слабее (его цифры пересчитаны). Разница до 50 ELO — лобби одинаковые.
  const eloGap = data ? data.a.elo - data.b.elo : 0
  const weakSide = Math.abs(eloGap) < 50 ? null : eloGap > 0 ? 'b' : 'a'

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
          <p className="text-muted">{t.subtitle}</p>
        </div>
        <ModeSwitch active="players" />
      </div>

      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-1 basis-56 flex-col gap-2 text-sm text-muted">
          {t.first}
          <NickField value={a} placeholder={t.nickPlaceholder} onChange={setA}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
        </label>
        <label className="flex flex-1 basis-56 flex-col gap-2 text-sm text-muted">
          {t.second}
          <NickField value={b} placeholder={t.nickPlaceholder} onChange={setB}
            className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none placeholder:text-[#8A93A6]" />
        </label>
        <button type="submit" disabled={loading}
          className="h-12 rounded-xl bg-accent px-7 text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
          {loading ? t.loading : t.submit}
        </button>
      </form>

      {error && <Card className="px-6 py-5 text-soft">{error === 'notFound' ? t.notFound : error}</Card>}

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <PlayerCard player={data.a} color="accent" />
            <div aria-hidden="true"
              className="flex h-13 w-13 items-center justify-center rounded-full bg-white/5 font-display text-sm font-extrabold text-soft">
              VS
            </div>
            <PlayerCard player={data.b} color="rival" align="right" />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {hasRecent && (
              <Segmented label={t.periodLabel} options={t.periods} value={period} onChange={setPeriod} />
            )}
            <span className="text-sm text-muted">
              {showRecent
                ? t.recentNote
                : t.allNote}
            </span>
          </div>

          {strength && (
            <Card className="flex flex-col gap-2 px-5 py-5 sm:px-7 sm:py-6">
              <p className="font-display text-lg font-bold">
                {strongerNick ? t.stronger(strongerNick) : t.even}
              </p>
              <p className="text-sm">
                <span className="text-accent">{t.strength(data.a.nickname, strength.a)}</span>
                <span className="text-muted"> · </span>
                <span className="text-rival">{t.strength(data.b.nickname, strength.b)}</span>
              </p>
              <p className="text-sm text-soft">
                {weakSide
                  ? t.lobby(data[weakSide].nickname, data[weakSide === 'a' ? 'b' : 'a'].nickname, Math.max(data.a.elo, data.b.elo))
                  : t.sameLobby}
              </p>
              {/* Объяснение формулы — по нажатию: результат важнее, а текст длинный. */}
              <details className="text-xs text-muted">
                <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-soft hover:text-white">{t.how.split(':')[0]}</summary>
                <p>{t.how.slice(t.how.indexOf(':') + 1).trim()}</p>
              </details>
            </Card>
          )}

          <Card className="flex flex-col px-4 py-3 sm:p-7">
            {rows.map(row => {
              const meta = { label: t.labels[row.name] ?? row.name, fmt: FORMATS[row.name] ?? (v => v) }
              // Полоски и цвет — по пересчитанным значениям, крупные цифры — настоящие.
              const top = Math.max(row.adj_a, row.adj_b) || 1
              const aWins = FORMAT_NUM(row.name, row.adj_a) > FORMAT_NUM(row.name, row.adj_b)
              const bWins = FORMAT_NUM(row.name, row.adj_b) > FORMAT_NUM(row.name, row.adj_a)
              // Мелкая подпись «≈ X у сильных» — только у игрока из более слабого лобби и только если значение поменялось.
              const note = side => row.adjusted && weakSide === side &&
                meta.fmt(row[`adj_${side}`]) !== meta.fmt(row[side]) ? t.inLobby(meta.fmt(row[`adj_${side}`])) : null
              return (
                <div key={row.name} className="flex items-center justify-between gap-2 border-b border-white/5 py-3.5 sm:gap-3.5">
                  <span className="flex w-16 flex-none flex-col items-end sm:w-20">
                    <span className={`font-display text-xl tabular-nums ${aWins ? 'font-extrabold text-accent' : 'font-semibold text-muted'}`}>
                      {meta.fmt(row.a)}
                    </span>
                    {note('a') && <span className="text-right text-xs leading-tight text-muted">{note('a')}</span>}
                  </span>
                  <div className="hidden h-2 min-w-0 flex-1 justify-end overflow-hidden rounded-full bg-white/5 sm:flex">
                    <div className={`h-full rounded-full ${aWins ? 'bg-accent' : 'bg-accent/30'}`}
                      style={{ width: `${(row.adj_a / top) * 100}%` }} />
                  </div>
                  <span className="min-w-0 flex-1 text-center text-sm text-soft sm:w-32 sm:flex-none">{meta.label}</span>
                  <div className="hidden h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/5 sm:flex">
                    <div className={`h-full rounded-full ${bWins ? 'bg-rival' : 'bg-rival/30'}`}
                      style={{ width: `${(row.adj_b / top) * 100}%` }} />
                  </div>
                  <span className="flex w-16 flex-none flex-col items-start sm:w-20">
                    <span className={`font-display text-xl tabular-nums ${bWins ? 'font-extrabold text-rival' : 'font-semibold text-muted'}`}>
                      {meta.fmt(row.b)}
                    </span>
                    {note('b') && <span className="text-xs leading-tight text-muted">{note('b')}</span>}
                  </span>
                </div>
              )
            })}
            <p className="pt-4 text-sm text-muted">
              {winsA === winsB
                ? t.tie(winsA, winsB)
                : t.ahead(winsA > winsB ? data.a.nickname : data.b.nickname, Math.max(winsA, winsB), rows.length)}
            </p>
          </Card>

          <MetTogether key={`${data.a.nickname}/${data.b.nickname}`} a={data.a.nickname} b={data.b.nickname} />

          <CompareMaps maps={data.maps} nickA={data.a.nickname} nickB={data.b.nickname} />
        </>
      )}
    </div>
  )
}
