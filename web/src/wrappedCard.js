import { mapName, plural } from './format'
import { locale } from './lang'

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
  const t = T[lang] ?? T.ru
  const titles = WRAPPED_TITLES[lang] ?? WRAPPED_TITLES.ru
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
