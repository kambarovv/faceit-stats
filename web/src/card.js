// Общее для карточки игрока на странице (components/PlayerCard.jsx) и на картинке (shareCard.js).
// Отдельный .js-файл: из файлов с компонентами можно экспортировать только компоненты (Fast Refresh).

// Цвет рамки по уровню карточки — как в FIFA: бронза, серебро, золото.
export const TIER_COLOR = { bronze: '#C98B5A', silver: '#C9D0DC', gold: '#E8C66A' }

// tierOf — уровень карточки по общему рейтингу. Пороги меняй здесь — поменяются и на сайте, и на картинке.
export function tierOf(overall) {
  if (overall >= 80) return 'gold'
  if (overall >= 65) return 'silver'
  return 'bronze'
}
