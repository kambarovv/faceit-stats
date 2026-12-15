import { mapName, plural } from './format'
import { locale, pick, pl } from './lang'

// Картинка «Итоги года» 1080×1350 — вертикальная, такой размер удобен для Instagram и сторис.
// Рисуем на <canvas> сами, как в shareCard.js. Аватарку НЕ рисуем: картинка с чужого сайта
// (FACEIT) «запачкает» canvas, и браузер не даст сохранить его в файл.

const W = 1080
const H = 1350
const PAD = 80
const ACCENT = '#3DF5D0'
const RIVAL = '#A99BFF'
const MUTED = '#8A93A6'
const SOFT = '#C9D0DC'

// Звания года: название и короткое объяснение. Общие для страницы (pages/Wrapped.jsx) и картинки —
// поэтому лежат здесь, в .js-файле (из .jsx можно экспортировать только компоненты).
export const WRAPPED_TITLES = {
  ru: {
    terminator: ['Терминатор', 'K/D 1.4+ весь год'],
    unstoppable: ['Неудержимый', 'Серия из 10+ побед подряд'],
    no_life: ['Без выходных', '500+ матчей за год'],
    night_owl: ['Ночная сова', 'Чаще всего играет ночью'],
    winner: ['Победитель', '58%+ побед за год'],
    headhunter: ['Хедшотер', '55%+ убийств в голову'],
    comeback: ['Камбэк', 'Была чёрная полоса, но год в плюсе'],
    grinder: ['Работяга', 'Играл и рос весь год'],
  },
  en: {
    terminator: ['Terminator', 'K/D 1.4+ all year long'],
    unstoppable: ['Unstoppable', 'A streak of 10+ wins'],
    no_life: ['No days off', '500+ matches in a year'],
    night_owl: ['Night owl', 'Plays mostly at night'],
    winner: ['Winner', '58%+ win rate for the year'],
    headhunter: ['Headhunter', '55%+ headshot kills'],
    comeback: ['Comeback', 'Had a losing streak, still finished ahead'],
    grinder: ['Grinder', 'Kept playing and kept improving'],
  },
  uz: {
    terminator: ["Terminator", "Butun yil K/D 1.4+"],
    unstoppable: ["To'xtatib bo'lmas", "Ketma-ket 10+ g'alaba seriyasi"],
    no_life: ["Dam olishsiz", "Bir yilda 500+ match"],
    night_owl: ["Tungi boyo'g'li", "Ko'pincha tunda o'ynaydi"],
    winner: ["G'olib", "Yil davomida 58%+ g'alaba"],
    headhunter: ["Xedshotchi", "O'ldirishlarning 55%+ i boshga"],
    comeback: ["Kambek", "Qora chiziq bo'ldi, lekin yil plyusda"],
    grinder: ["Mehnatkash", "Butun yil o'ynadi va o'sdi"],
  },
  uk: {
    terminator: ["Термінатор", "K/D 1.4+ увесь рік"],
    unstoppable: ["Нестримний", "Серія з 10+ перемог поспіль"],
    no_life: ["Без вихідних", "500+ матчів за рік"],
    night_owl: ["Нічна сова", "Найчастіше грає вночі"],
    winner: ["Переможець", "58%+ перемог за рік"],
    headhunter: ["Хедшотер", "55%+ вбивств у голову"],
    comeback: ["Камбек", "Була чорна смуга, але рік у плюсі"],
    grinder: ["Роботяга", "Грав і ріс увесь рік"],
  },
  pt: {
    terminator: ['Exterminador', 'K/D 1.4+ o ano todo'],
    unstoppable: ['Imparável', 'Sequência de 10+ vitórias'],
    no_life: ['Sem folga', '500+ partidas no ano'],
    night_owl: ['Coruja', 'Joga mais de madrugada'],
    winner: ['Vencedor', '58%+ de vitórias no ano'],
    headhunter: ['Caçador de cabeças', '55%+ dos abates na cabeça'],
    comeback: ['Virada', 'Teve uma fase ruim, mas fechou no positivo'],
    grinder: ['Grinder', 'Jogou e evoluiu o ano todo'],
  },
  es: {
    terminator: ['Terminator', 'K/D 1.4+ todo el año'],
    unstoppable: ['Imparable', 'Racha de 10+ victorias'],
    no_life: ['Sin descanso', '500+ partidas en un año'],
    night_owl: ['Búho nocturno', 'Juega sobre todo de noche'],
    winner: ['Ganador', '58%+ de victorias en el año'],
    headhunter: ['Cazacabezas', '55%+ de bajas a la cabeza'],
    comeback: ['Remontada', 'Tuvo una mala racha, pero acabó en positivo'],
    grinder: ['Currante', 'Jugó y mejoró todo el año'],
  },
  de: {
    terminator: ['Terminator', 'K/D 1.4+ das ganze Jahr'],
    unstoppable: ['Unaufhaltsam', 'Serie von 10+ Siegen'],
    no_life: ['Ohne Pause', '500+ Matches in einem Jahr'],
    night_owl: ['Nachteule', 'Spielt meistens nachts'],
    winner: ['Gewinner', '58%+ Siege im Jahr'],
    headhunter: ['Headhunter', '55%+ Kills per Headshot'],
    comeback: ['Comeback', 'Hatte eine Pechsträhne, trotzdem im Plus'],
    grinder: ['Grinder', 'Hat das ganze Jahr gespielt und sich verbessert'],
  },
  pl: {
    terminator: ['Terminator', 'K/D 1.4+ przez cały rok'],
    unstoppable: ['Nie do zatrzymania', 'Seria 10+ wygranych z rzędu'],
    no_life: ['Bez dni wolnych', '500+ meczów w roku'],
    night_owl: ['Nocny marek', 'Gra najczęściej w nocy'],
    winner: ['Zwycięzca', '58%+ wygranych w roku'],
    headhunter: ['Łowca głów', '55%+ zabójstw w głowę'],
    comeback: ['Comeback', 'Była czarna seria, ale rok na plusie'],
    grinder: ['Grinder', 'Grał i rósł przez cały rok'],
  },
  tr: {
    terminator: ["Terminatör", "Bütün yıl K/D 1.4+"],
    unstoppable: ["Durdurulamaz", "Üst üste 10+ galibiyet serisi"],
    no_life: ["Tatil yok", "Bir yılda 500+ maç"],
    night_owl: ["Gece kuşu", "Çoğunlukla gece oynar"],
    winner: ["Kazanan", "Yıl boyunca %58+ galibiyet"],
    headhunter: ["Kafa avcısı", "Kill'lerin %55+'i kafadan"],
    comeback: ["Geri dönüş", "Kötü seri yaşadı ama yılı artıda bitirdi"],
    grinder: ["Grinder", "Bütün yıl oynadı ve gelişti"],
  },
}

// Тексты картинки (здесь не компонент, поэтому язык приходит параметром).
const T = {
  ru: {
    recap: year => `Итоги ${year}`,
    titleLabel: 'Звание года',
    matches: 'Матчей',
    winRate: 'Побед',
    kills: 'Убийств',
    bestMatch: map => `Матч года · ${map}`,
    bestMap: wr => `Лучшая карта · ${wr}% побед`,
    streak: 'Побед подряд',
    killsIn: n => plural(n, ['убийство', 'убийства', 'убийств']),
  },
  en: {
    recap: year => `${year} Wrapped`,
    titleLabel: 'Title of the year',
    matches: 'Matches',
    winRate: 'Win rate',
    kills: 'Kills',
    bestMatch: map => `Match of the year · ${map}`,
    bestMap: wr => `Best map · ${wr}% wins`,
    streak: 'Win streak',
    killsIn: n => (n === 1 ? 'kill' : 'kills'),
  },
  uz: {
    recap: year => `${year} yakunlari`,
    titleLabel: "Yil unvoni",
    matches: "Matchlar",
    winRate: "G'alabalar",
    kills: "O'ldirishlar",
    bestMatch: map => `Yil matchi · ${map}`,
    bestMap: wr => `Eng yaxshi karta · ${wr}% g'alaba`,
    streak: "Ketma-ket g'alaba",
    killsIn: n => pl('uz', n, { other: "o'ldirish" }),
  },
  uk: {
    recap: year => `Підсумки ${year}`,
    titleLabel: 'Звання року',
    matches: 'Матчів',
    winRate: 'Перемог',
    kills: 'Вбивств',
    bestMatch: map => `Матч року · ${map}`,
    bestMap: wr => `Найкраща карта · ${wr}% перемог`,
    streak: 'Перемог поспіль',
    killsIn: n => pl('uk', n, { one: 'вбивство', few: 'вбивства', many: 'вбивств', other: 'вбивства' }),
  },
  pt: {
    recap: year => `Retrospectiva ${year}`,
    titleLabel: 'Título do ano',
    matches: 'Partidas',
    winRate: 'Vitórias',
    kills: 'Abates',
    bestMatch: map => `Partida do ano · ${map}`,
    bestMap: wr => `Melhor mapa · ${wr}% de vitórias`,
    streak: 'Vitórias seguidas',
    killsIn: n => pl('pt', n, { one: 'abate', other: 'abates' }),
  },
  es: {
    recap: year => `Resumen ${year}`,
    titleLabel: 'Título del año',
    matches: 'Partidas',
    winRate: 'Victorias',
    kills: 'Bajas',
    bestMatch: map => `Partida del año · ${map}`,
    bestMap: wr => `Mejor mapa · ${wr}% de victorias`,
    streak: 'Racha de victorias',
    killsIn: n => pl('es', n, { one: 'baja', other: 'bajas' }),
  },
  de: {
    recap: year => `Rückblick ${year}`,
    titleLabel: 'Titel des Jahres',
    matches: 'Matches',
    winRate: 'Siege',
    kills: 'Kills',
    bestMatch: map => `Match des Jahres · ${map}`,
    bestMap: wr => `Beste Map · ${wr}% Siege`,
    streak: 'Siege in Folge',
    killsIn: n => pl('de', n, { one: 'Kill', other: 'Kills' }),
  },
  pl: {
    recap: year => `Podsumowanie ${year}`,
    titleLabel: 'Tytuł roku',
    matches: 'Mecze',
    winRate: 'Wygrane',
    kills: 'Zabójstwa',
    bestMatch: map => `Mecz roku · ${map}`,
    bestMap: wr => `Najlepsza mapa · ${wr}% wygranych`,
    streak: 'Wygrane z rzędu',
    killsIn: n => pl('pl', n, { one: 'zabójstwo', few: 'zabójstwa', many: 'zabójstw', other: 'zabójstwa' }),
  },
  tr: {
    recap: year => `${year} Özeti`,
    titleLabel: 'Yılın unvanı',
    matches: 'Maç',
    winRate: 'Galibiyet',
    kills: 'Kill',
    bestMatch: map => `Yılın maçı · ${map}`,
    bestMap: wr => `En iyi harita · %${wr} galibiyet`,
    streak: 'Üst üste galibiyet',
    killsIn: n => pl('tr', n, { other: 'kill' }),
  },
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

// Мягкое круглое свечение в точке (x, y). rgb — цвет строкой «r,g,b», alpha — яркость в центре.
function glow(ctx, x, y, radius, rgb, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, `rgba(${rgb},${alpha})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}

// w — ответ /api/player/{nick}/wrapped. lang — 'ru' или 'en'. Возвращает PNG (Blob).
export async function drawWrappedCard(w, lang = 'ru') {
  const t = pick(T, lang)
  const titles = pick(WRAPPED_TITLES, lang)
  const num = n => Math.round(n).toLocaleString(locale(lang)) // 12625 → «12 625»
  await document.fonts.ready // шрифты страницы (Manrope, Inter) уже загружены — используем их

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // --- фон: тёмный, бирюзовое свечение сверху справа и фиолетовое снизу слева ---
  ctx.fillStyle = '#0B0D12'
  ctx.fillRect(0, 0, W, H)
  glow(ctx, 900, 160, 700, '61,245,208', 0.22)
  glow(ctx, 120, 1250, 650, '169,155,255', 0.16)

  // --- шапка: логотип и «Итоги 2026» ---
  ctx.fillStyle = ACCENT
  roundRect(ctx, PAD, PAD, 44, 44, 11)
  ctx.fill()
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fff'
  ctx.font = '800 34px Manrope, sans-serif'
  ctx.fillText('CS2 Form', PAD + 62, PAD + 23)
  const logoW = ctx.measureText('CS2 Form').width
  ctx.fillStyle = MUTED
  ctx.font = '600 30px Inter, sans-serif'
  ctx.fillText(`·  ${t.recap(w.year)}`, PAD + 62 + logoW + 18, PAD + 23)
  ctx.textBaseline = 'alphabetic'

  // --- ник ---
  ctx.fillStyle = '#fff'
  ctx.font = '800 96px Manrope, sans-serif'
  ctx.fillText(w.nickname, PAD - 4, 300, W - PAD * 2) // последний аргумент — макс. ширина

  // --- звание года ---
  const title = titles[w.title]
  if (title) {
    ctx.fillStyle = MUTED
    ctx.font = '600 28px Inter, sans-serif'
    ctx.fillText(t.titleLabel.toUpperCase(), PAD, 390)
    ctx.fillStyle = ACCENT
    ctx.font = '800 112px Manrope, sans-serif'
    ctx.fillText(title[0], PAD - 4, 500, W - PAD * 2)
    ctx.fillStyle = SOFT
    ctx.font = '500 32px Inter, sans-serif'
    ctx.fillText(title[1], PAD, 556, W - PAD * 2)
  }

  // --- сетка цифр: две колонки. Пустые показатели (null) пропускаем ---
  // [подпись, значение, цвет значения]. Матчи — бирюзовым, матч года — фиолетовым, остальное — белым.
  const cells = [
    [t.matches, num(w.matches), ACCENT],
    [t.winRate, `${Math.round(w.win_rate)}%`],
    ['K/D', w.kd.toFixed(2)],
    ['ADR', w.adr.toFixed(1)],
    [t.kills, num(w.kills)],
    w.best_match && [t.bestMatch(mapName(w.best_match.map)), `${w.best_match.kills} ${t.killsIn(w.best_match.kills)}`, RIVAL],
    w.best_map && [t.bestMap(Math.round(w.best_map.win_rate)), mapName(w.best_map.map)],
    w.win_streak > 0 && [t.streak, String(w.win_streak)],
  ].filter(Boolean)

  const top = title ? 620 : 420
  const gap = 20
  const cw = (W - PAD * 2 - gap) / 2
  const ch = 130
  cells.forEach(([label, value, color = '#fff'], i) => {
    const x = PAD + (i % 2) * (cw + gap)
    const y = top + Math.floor(i / 2) * (ch + gap)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    roundRect(ctx, x, y, cw, ch, 24)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = MUTED
    ctx.font = '500 26px Inter, sans-serif'
    ctx.fillText(label, x + 30, y + 46, cw - 60)
    ctx.fillStyle = color
    ctx.font = '800 54px Manrope, sans-serif'
    ctx.fillText(value, x + 30, y + 106, cw - 60)
  })

  // --- подвал ---
  ctx.fillStyle = ACCENT
  ctx.font = '600 30px Inter, sans-serif'
  ctx.fillText('cs2form.com/wrapped', PAD, H - 70)

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
}
