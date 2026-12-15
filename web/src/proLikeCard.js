import { drawBackground, drawLogo, roundRect } from './shareCard'

// Картинка «На какого про ты похож» 1200×630 для «Поделиться».
// Аватарки не рисуем (картинка с чужого сайта не даст сохранить canvas) — только текст.

const W = 1200
const H = 630
const ACCENT = '#3DF5D0'
const MUTED = '#8A93A6'

// t — тексты на языке страницы: { title, similar, team } (из ProLike.jsx).
export async function drawProLikeCard(nick, pros, t) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  drawBackground(ctx)
  drawLogo(ctx, 64, 56)

  ctx.fillStyle = MUTED
  ctx.font = '600 30px Inter, sans-serif'
  ctx.fillText(nick, 64, 170)
  ctx.fillStyle = '#fff'
  ctx.font = '800 52px Manrope, sans-serif'
  ctx.fillText(t.title, 64, 232)

  const [best, ...rest] = pros
  // Самый похожий — крупно, в рамке.
  ctx.strokeStyle = ACCENT
  ctx.lineWidth = 3
  roundRect(ctx, 64, 280, 1072, 170, 28)
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.font = '800 72px Manrope, sans-serif'
  ctx.fillText(best.nickname, 104, 372)
  ctx.fillStyle = MUTED
  ctx.font = '600 30px Inter, sans-serif'
  ctx.fillText(best.team, 104, 420)
  ctx.textAlign = 'right'
  ctx.fillStyle = ACCENT
  ctx.font = '800 96px Manrope, sans-serif'
  ctx.fillText(`${best.similarity}%`, 1096, 400)
  ctx.textAlign = 'left'

  // Остальные — строкой ниже.
  ctx.font = '600 30px Inter, sans-serif'
  let x = 64
  for (const p of rest) {
    const label = `${p.nickname} (${p.team}) — ${p.similarity}%`
    ctx.fillStyle = MUTED
    ctx.fillText(label, x, 520)
    x += ctx.measureText(label).width + 48
  }
  ctx.fillStyle = MUTED
  ctx.font = '500 24px Inter, sans-serif'
  ctx.fillText(t.similar, 64, 580)

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
}
