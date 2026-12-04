import { ROLES } from './roles'

// Карточка игрока картинкой 1200×630 (размер превью в соцсетях).
// Рисуем на <canvas> сами. Аватарку не рисуем: картинка с чужого сайта «запачкает» canvas,
// и браузер не даст сохранить его в файл.

const W = 1200
const H = 630
const ACCENT = '#3DF5D0'

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

// Тексты карточки на двух языках (здесь не компонент, поэтому язык приходит параметром).
const T = {
  ru: { level: n => `ELO · уровень ${n}`, winRate: 'Винрейт', headshots: 'Хедшоты' },
  en: { level: n => `ELO · level ${n}`, winRate: 'Win rate', headshots: 'Headshots' },
}

// stats — { kd, adr, win_rate, headshots, matches } (форма или всё время), period — подпись.
// lang — 'ru' или 'en'.
export async function drawPlayerCard(player, stats, period, lang = 'ru') {
  const t = T[lang] ?? T.ru
  const roles = ROLES[lang] ?? ROLES.ru
  await document.fonts.ready // шрифты страницы (Manrope, Inter) уже загружены — используем их
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#0B0D12'
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(1000, 80, 0, 1000, 80, 520)
  glow.addColorStop(0, 'rgba(61,245,208,0.20)')
  glow.addColorStop(1, 'rgba(61,245,208,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // логотип
  ctx.fillStyle = ACCENT
  roundRect(ctx, 80, 70, 40, 40, 10)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '800 30px Manrope, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('CS2 Form', 136, 91)

  // ник и роль
  ctx.textBaseline = 'alphabetic'
  ctx.font = '800 84px Manrope, sans-serif'
  ctx.fillText(player.nickname, 80, 240, 680)
  const role = roles[player.role] ?? player.role
  ctx.font = '600 28px Inter, sans-serif'
  const rw = ctx.measureText(role).width + 48
  ctx.fillStyle = 'rgba(61,245,208,0.10)'
  ctx.strokeStyle = 'rgba(61,245,208,0.45)'
  ctx.lineWidth = 2
  roundRect(ctx, 80, 275, rw, 56, 28)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = ACCENT
  ctx.fillText(role, 104, 313)

  // ELO справа
  ctx.textAlign = 'right'
  ctx.fillStyle = '#8A93A6'
  ctx.font = '500 28px Inter, sans-serif'
  ctx.fillText(t.level(player.level), W - 80, 170)
  ctx.fillStyle = '#fff'
  ctx.font = '800 110px Manrope, sans-serif'
  ctx.fillText(String(player.elo), W - 80, 270)
  ctx.textAlign = 'left'

  // четыре цифры
  const cells = [
    ['K/D', stats.kd.toFixed(2)],
    ['ADR', stats.adr.toFixed(1)],
    [t.winRate, `${Math.round(stats.win_rate)}%`],
    [t.headshots, `${Math.round(stats.headshots)}%`],
  ]
  const cw = (W - 160 - 3 * 20) / 4
  cells.forEach(([label, value], i) => {
    const x = 80 + i * (cw + 20)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    roundRect(ctx, x, 380, cw, 130, 20)
    ctx.fill()
    ctx.fillStyle = '#8A93A6'
    ctx.font = '500 24px Inter, sans-serif'
    ctx.fillText(label, x + 28, 426)
    ctx.fillStyle = '#fff'
    ctx.font = '800 52px Manrope, sans-serif'
    ctx.fillText(value, x + 28, 488)
  })

  ctx.fillStyle = '#8A93A6'
  ctx.font = '500 24px Inter, sans-serif'
  ctx.fillText(period, 80, 568)
  ctx.textAlign = 'right'
  ctx.fillStyle = ACCENT
  ctx.fillText('cs2form.com', W - 80, 568)

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
}
