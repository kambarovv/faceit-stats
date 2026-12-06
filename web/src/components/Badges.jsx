import { mapName, plural } from '../format'
import { enPlural, useT } from '../lang'

// Название значка и условие (во всплывающей подсказке). value — из ответа сервера (серия, карта).
const T = {
  ru: {
    label: 'Значки игрока',
    names: {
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
    hints: {
      max_level: 'Максимальный уровень FACEIT',
      veteran: 'Больше 1000 матчей',
      headhunter: 'Хедшоты от 55% за всё время',
      clutch: 'Выигрывает от 55% клатчей 1 на 1',
      opener: 'Открывает от 20% раундов и выигрывает от 55% таких дуэлей',
      awp: 'От 35% убийств — с AWP',
      flash: 'От 55% флешек ослепляют соперника',
      on_fire: 'K/D от 1.3 в последних матчах',
      streak: 'Текущая серия побед — от 5 подряд',
      map_master: 'От 50 матчей на карте и от 60% побед',
    },
  },
  en: {
    label: 'Player badges',
    names: {
      max_level: () => 'Level 10',
      veteran: () => 'Veteran',
      headhunter: () => 'Headhunter',
      clutch: () => 'Clutcher',
      opener: () => 'Opener',
      awp: () => 'AWPer',
      flash: () => 'Flasher',
      on_fire: () => 'On fire',
      streak: n => `${n} ${enPlural(n, 'win', 'wins')} in a row`,
      map_master: map => `${map} master`,
    },
    hints: {
      max_level: 'Top FACEIT level',
      veteran: '1000+ matches',
      headhunter: 'Headshots 55%+ all time',
      clutch: 'Wins 55%+ of 1v1 clutches',
      opener: 'Takes the opening duel in 20%+ of rounds and wins 55%+ of them',
      awp: '35%+ of kills with the AWP',
      flash: '55%+ of flashes blind an enemy',
      on_fire: 'K/D 1.3+ in recent matches',
      streak: 'Current win streak of 5 or more',
      map_master: '50+ matches on the map with 60%+ wins',
    },
  },
}

// Иконки значков: только контур (stroke), цвет берётся из currentColor.
const ICONS = {
  max_level: <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />, // корона
  veteran: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />, // щит
  headhunter: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="0.5" /></>, // мишень
  clutch: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 2.5M10 2h4" /></>, // секундомер
  opener: <path d="M14 4h5v16h-5M3 12h11M10 8l4 4-4 4" />, // вход в дверь
  awp: <><circle cx="12" cy="12" r="7" /><path d="M12 2v6M12 16v6M2 12h6M16 12h6" /></>, // прицел
  flash: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />, // молния
  on_fire: <path d="M12 3c.5 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-6 1 1 2 2.5 2.5 3.5.5-2.5 1-5 .5-8z" />, // огонь
  streak: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />, // стрелка вверх
  map_master: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />, // карта
}

// badges — [{ id, value? }] из /api/player/{nick}. Пусто — ничего не рисуем.
export default function Badges({ badges }) {
  const t = useT(T)
  // неизвестный значок (сервер новее фронтенда) просто пропускаем
  const known = (badges ?? []).filter(b => t.names[b.id])
  if (known.length === 0) return null

  return (
    <ul aria-label={t.label} className="flex flex-wrap gap-2">
      {known.map(b => {
        let value = b.value
        if (b.id === 'map_master' && value) value = mapName(String(value)) // de_mirage → Mirage
        return (
          <li key={b.id} title={t.hints[b.id]}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm font-semibold text-soft">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none text-accent">
              {ICONS[b.id]}
            </svg>
            {t.names[b.id](value)}
            {/* title не видно на телефоне и не всегда читается диктором — дублируем условие скрытым текстом */}
            <span className="sr-only">. {t.hints[b.id]}</span>
          </li>
        )
      })}
    </ul>
  )
}
