import { mapName, plural } from './format'
import { ROLES } from './roles'
import { pick, pl } from './lang'
import { TIER_COLOR, tierOf } from './card'

// Карточка игрока картинкой 1200×630 (размер превью в соцсетях).
// Рисуем на <canvas> сами. Аватарку не рисуем: картинка с чужого сайта «запачкает» canvas,
// и браузер не даст сохранить его в файл.

const W = 1200
const H = 630
const ACCENT = '#3DF5D0'
const MUTED = '#8A93A6'

// Цвет ступени карточки (как в components/PlayerCard.jsx — меняй вместе).


// '#E8C66A' + прозрачность 0.3 → 'rgba(232,198,106,0.3)'
function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

// Тексты карточки на двух языках (здесь не компонент, поэтому язык приходит параметром).
// Названия значков дублируют components/Badges.jsx — меняй вместе.
const T = {
  ru: {
    level: n => `ELO · уровень ${n}`,
    levelShort: n => `уровень ${n}`,
    winRate: 'Винрейт',
    headshots: 'Хедшоты',
    tiers: { bronze: 'Бронза', silver: 'Серебро', gold: 'Золото' },
    attrs: { aim: 'АИМ', impact: 'УРОН', entry: 'ЭНТРИ', clutch: 'КЛАТЧ', utility: 'ГРАНАТЫ', form: 'ФОРМА' },
    badges: {
      max_level: () => '10 уровень',
      veteran: () => 'Ветеран',
      headhunter: () => 'Хедшотер',
      clutch: () => 'Клатчер',
      opener: () => 'Открывашка',
      awp: () => 'Снайпер',
      flash: () => 'Флешер',
      on_fire: () => 'В огне',
      streak: n => `${n} ${plural(n, ['победа', 'победы', 'побед'])} подряд`,
      map_master: map => `Мастер ${map}`,
    },
  },
  en: {
    level: n => `ELO · level ${n}`,
    levelShort: n => `level ${n}`,
    winRate: 'Win rate',
    headshots: 'Headshots',
    tiers: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' },
    attrs: { aim: 'AIM', impact: 'DMG', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORM' },
    badges: {
      max_level: () => 'Level 10',
      veteran: () => 'Veteran',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Opener',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'On fire',
      streak: n => `${n} ${n === 1 ? 'win' : 'wins'} in a row`,
      map_master: map => `${map} master`,
    },
  },
  uz: {
    level: n => `ELO · ${n}-daraja`,
    levelShort: n => `${n}-daraja`,
    winRate: 'Vinreyt',
    headshots: 'Headshot',
    tiers: { bronze: 'Bronza', silver: 'Kumush', gold: 'Oltin' },
    attrs: { aim: 'AIM', impact: 'ZARAR', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'GRANATA', form: 'FORMA' },
    badges: {
      max_level: () => '10-daraja',
      veteran: () => 'Veteran',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Opener',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'Olovda',
      streak: n => `Ketma-ket ${n} g'alaba`,
      map_master: map => `${map} ustasi`,
    },
  },
  uk: {
    level: n => `ELO · рівень ${n}`,
    levelShort: n => `рівень ${n}`,
    winRate: 'Вінрейт',
    headshots: 'Хедшоти',
    tiers: { bronze: 'Бронза', silver: 'Срібло', gold: 'Золото' },
    attrs: { aim: 'АІМ', impact: 'ШКОДА', entry: 'ЕНТРІ', clutch: 'КЛАТЧ', utility: 'ГРАНАТИ', form: 'ФОРМА' },
    badges: {
      max_level: () => '10 рівень',
      veteran: () => 'Ветеран',
      headhunter: () => 'Хедшотер',
      clutch: () => 'Клатчер',
      opener: () => 'Відкривачка',
      awp: () => 'Снайпер',
      flash: () => 'Флешер',
      on_fire: () => 'У вогні',
      streak: n => `${n} ${pl('uk', n, { one: 'перемога', few: 'перемоги', many: 'перемог', other: 'перемоги' })} поспіль`,
      map_master: map => `Майстер ${map}`,
    },
  },
  pt: {
    level: n => `ELO · nível ${n}`,
    levelShort: n => `nível ${n}`,
    winRate: 'Winrate',
    headshots: 'Headshots',
    tiers: { bronze: 'Bronze', silver: 'Prata', gold: 'Ouro' },
    attrs: { aim: 'MIRA', impact: 'DANO', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORMA' },
    badges: {
      max_level: () => 'Nível 10',
      veteran: () => 'Veterano',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Abre-alas',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'Pegando fogo',
      streak: n => `${n} ${pl('pt', n, { one: 'vitória seguida', other: 'vitórias seguidas' })}`,
      map_master: map => `Mestre de ${map}`,
    },
  },
  es: {
    level: n => `ELO · nivel ${n}`,
    levelShort: n => `nivel ${n}`,
    winRate: 'Victorias',
    headshots: 'Headshots',
    tiers: { bronze: 'Bronce', silver: 'Plata', gold: 'Oro' },
    attrs: { aim: 'AIM', impact: 'DAÑO', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORMA' },
    badges: {
      max_level: () => 'Nivel 10',
      veteran: () => 'Veterano',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Abridor',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'En llamas',
      streak: n => `${n} ${pl('es', n, { one: 'victoria seguida', other: 'victorias seguidas' })}`,
      map_master: map => `Maestro de ${map}`,
    },
  },
  de: {
    level: n => `ELO · Level ${n}`,
    levelShort: n => `Level ${n}`,
    winRate: 'Winrate',
    headshots: 'Headshots',
    tiers: { bronze: 'Bronze', silver: 'Silber', gold: 'Gold' },
    attrs: { aim: 'AIM', impact: 'DMG', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORM' },
    badges: {
      max_level: () => 'Level 10',
      veteran: () => 'Veteran',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Opener',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'On Fire',
      streak: n => `${n} ${pl('de', n, { one: 'Sieg', other: 'Siege' })} in Folge`,
      map_master: map => `${map}-Meister`,
    },
  },
  pl: {
    level: n => `ELO · poziom ${n}`,
    levelShort: n => `poziom ${n}`,
    winRate: 'Winrate',
    headshots: 'Headshoty',
    tiers: { bronze: 'Brąz', silver: 'Srebro', gold: 'Złoto' },
    attrs: { aim: 'AIM', impact: 'DMG', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'GRANATY', form: 'FORMA' },
    badges: {
      max_level: () => 'Poziom 10',
      veteran: () => 'Weteran',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Otwieracz',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'Na fali',
      streak: n => `${n} ${pl('pl', n, { one: 'wygrana', few: 'wygrane', many: 'wygranych', other: 'wygranej' })} z rzędu`,
      map_master: map => `Mistrz ${map}`,
    },
  },
  tr: {
    level: n => `ELO · seviye ${n}`,
    levelShort: n => `seviye ${n}`,
    winRate: 'Winrate',
    headshots: 'Headshot',
    tiers: { bronze: 'Bronz', silver: 'Gümüş', gold: 'Altın' },
    attrs: { aim: 'AIM', impact: 'HASAR', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORM' },
    badges: {
      max_level: () => 'Seviye 10',
      veteran: () => 'Veteran',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Açılışçı',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'Alev alev',
      streak: n => `Üst üste ${n} galibiyet`,
      map_master: map => `${map} ustası`,
    },
  },
}

// Порядок атрибутов: левая колонка — первые три, правая — последние три.
const ATTRS = ['aim', 'impact', 'entry', 'clutch', 'utility', 'form']

// Тёмный фон с бирюзовым свечением справа сверху — общий для обоих вариантов.
export function drawBackground(ctx) {
  ctx.fillStyle = '#0B0D12'
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(1000, 80, 0, 1000, 80, 520)
  glow.addColorStop(0, 'rgba(61,245,208,0.20)')
  glow.addColorStop(1, 'rgba(61,245,208,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)
}

// Логотип: бирюзовый квадратик и «CS2 Form».
export function drawLogo(ctx, x, y) {
  ctx.fillStyle = ACCENT
  roundRect(ctx, x, y, 40, 40, 10)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '800 30px Manrope, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText('CS2 Form', x + 56, y + 21)
  ctx.textBaseline = 'alphabetic'
}

// stats — { kd, adr, win_rate, headshots, matches } (форма или всё время), period — подпись.
// lang — 'ru' или 'en'.
export async function drawPlayerCard(player, stats, period, lang = 'ru') {
  const t = pick(T, lang)
  const roles = pick(ROLES, lang)
  await document.fonts.ready // шрифты страницы (Manrope, Inter) уже загружены — используем их
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  drawBackground(ctx)
  // Нет карточки (старый ответ сервера) — рисуем прежний вариант с четырьмя цифрами.
  if (player.card) {
    drawFifaCard(ctx, player, stats, period, t, roles)
  } else {
    drawClassic(ctx, player, stats, period, t, roles)
  }

  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
}

// Вариант «карточка FIFA»: слева карточка, справа ELO и значки.
function drawFifaCard(ctx, player, stats, period, t, roles) {
  const card = player.card
  const tier = tierOf(card.overall)
  const color = TIER_COLOR[tier]

  // --- рамка карточки ---
  const cx = 70
  const cy = 50
  const cw = 400
  const ch = 530
  const fill = ctx.createLinearGradient(cx, cy, cx + cw * 0.6, cy + ch)
  fill.addColorStop(0, rgba(color, 0.22))
  fill.addColorStop(0.45, 'rgba(255,255,255,0.04)')
  fill.addColorStop(1, 'rgba(61,245,208,0.07)')
  ctx.fillStyle = fill
  roundRect(ctx, cx, cy, cw, ch, 36)
  ctx.fill()
  ctx.strokeStyle = rgba(color, 0.7)
  ctx.lineWidth = 3
  ctx.stroke()

  // --- общий рейтинг и роль ---
  ctx.fillStyle = '#fff'
  ctx.font = '800 120px Manrope, sans-serif'
  ctx.fillText(String(card.overall), cx + 36, cy + 140)
  ctx.fillStyle = ACCENT
  ctx.font = '700 26px Inter, sans-serif'
  ctx.fillText((roles[player.role] ?? player.role ?? '').toUpperCase(), cx + 40, cy + 182)

  // --- ступень (справа сверху) и кружок с уровнем вместо аватарки ---
  ctx.textAlign = 'right'
  ctx.fillStyle = color
  ctx.font = '700 20px Inter, sans-serif'
  ctx.fillText(t.tiers[tier].toUpperCase(), cx + cw - 36, cy + 52)
  ctx.textAlign = 'center'
  const rx = cx + cw - 92
  const ry = cy + 128
  ctx.beginPath()
  ctx.arc(rx, ry, 48, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  ctx.fill()
  ctx.strokeStyle = ACCENT
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.font = '800 44px Manrope, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(player.level), rx, ry + 2)
  ctx.textBaseline = 'alphabetic'

  // --- ник, страна и уровень ---
  ctx.font = '800 46px Manrope, sans-serif'
  ctx.fillText(player.nickname, cx + cw / 2, cy + 278, cw - 60) // последний аргумент — макс. ширина
  ctx.fillStyle = MUTED
  ctx.font = '500 22px Inter, sans-serif'
  const country = player.country ? `${player.country.toUpperCase()} · ` : ''
  ctx.fillText(country + t.levelShort(player.level), cx + cw / 2, cy + 314)
  ctx.textAlign = 'left'

  // --- разделитель цвета ступени ---
  const line = ctx.createLinearGradient(cx + 30, 0, cx + cw - 30, 0)
  line.addColorStop(0, rgba(color, 0))
  line.addColorStop(0.5, rgba(color, 0.7))
  line.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = line
  ctx.fillRect(cx + 30, cy + 345, cw - 60, 2)

  // --- шесть атрибутов в две колонки; самый сильный — бирюзовым ---
  const best = ATTRS.reduce((a, b) => (card[b] > card[a] ? b : a))
  ATTRS.forEach((key, i) => {
    const x = cx + 44 + (i < 3 ? 0 : 178)
    const y = cy + 405 + (i % 3) * 50
    ctx.fillStyle = key === best ? ACCENT : '#fff'
    ctx.font = '800 36px Manrope, sans-serif'
    ctx.fillText(String(card[key] ?? '—'), x, y)
    ctx.fillStyle = MUTED
    ctx.font = '700 19px Inter, sans-serif'
    ctx.fillText(t.attrs[key], x + 58, y - 2)
  })

  // --- правая часть ---
  const px = 540
  drawLogo(ctx, px, 70)

  ctx.fillStyle = MUTED
  ctx.font = '500 28px Inter, sans-serif'
  ctx.fillText(t.level(player.level), px, 200)
  ctx.fillStyle = '#fff'
  ctx.font = '800 140px Manrope, sans-serif'
  ctx.fillText(String(player.elo), px - 6, 330)

  // строка с цифрами за выбранный период
  if (stats) {
    ctx.fillStyle = '#C9D0DC'
    ctx.font = '500 28px Inter, sans-serif'
    const parts = [
      `K/D ${stats.kd.toFixed(2)}`,
      `ADR ${stats.adr.toFixed(1)}`,
      `${t.winRate} ${Math.round(stats.win_rate)}%`,
    ]
    ctx.fillText(parts.join('  ·  '), px, 392, W - px - 70)
  }

  // до трёх значков — «таблетками»; если следующий не влезает по ширине, не рисуем его
  const names = (player.badges ?? [])
    .filter(b => t.badges[b.id])
    .slice(0, 3)
    .map(b => t.badges[b.id](b.id === 'map_master' && b.value ? mapName(String(b.value)) : b.value))
  let bx = px
  ctx.font = '600 24px Inter, sans-serif'
  for (const name of names) {
    const bw = ctx.measureText(name).width + 44
    if (bx + bw > W - 70) break
    ctx.fillStyle = 'rgba(61,245,208,0.10)'
    ctx.strokeStyle = 'rgba(61,245,208,0.45)'
    ctx.lineWidth = 2
    roundRect(ctx, bx, 440, bw, 52, 26)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = ACCENT
    ctx.fillText(name, bx + 22, 474)
    bx += bw + 14
  }

  // --- подвал ---
  ctx.fillStyle = MUTED
  ctx.font = '500 24px Inter, sans-serif'
  ctx.fillText(period, px, 568, 380)
  ctx.textAlign = 'right'
  ctx.fillStyle = ACCENT
  ctx.fillText('cs2form.com', W - 70, 568)
  ctx.textAlign = 'left'
}

// Прежний вариант: ник, роль, ELO и четыре цифры.
function drawClassic(ctx, player, stats, period, t, roles) {
  drawLogo(ctx, 80, 70)

  // ник и роль
  ctx.fillStyle = '#fff'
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
  ctx.fillStyle = MUTED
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
    ctx.fillStyle = MUTED
    ctx.font = '500 24px Inter, sans-serif'
    ctx.fillText(label, x + 28, 426)
    ctx.fillStyle = '#fff'
    ctx.font = '800 52px Manrope, sans-serif'
    ctx.fillText(value, x + 28, 488)
  })

  ctx.fillStyle = MUTED
  ctx.font = '500 24px Inter, sans-serif'
  ctx.fillText(period, 80, 568)
  ctx.textAlign = 'right'
  ctx.fillStyle = ACCENT
  ctx.fillText('cs2form.com', W - 80, 568)
  ctx.textAlign = 'left'
}
