import { useState } from 'react'
import { mapName, plural } from '../format'
import { enPlural, pl, useT } from '../lang'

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
  uz: {
    label: "O'yinchi nishonlari",
    names: {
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
    hints: {
      max_level: "FACEIT'ning eng yuqori darajasi",
      veteran: "1000+ o'yin",
      headhunter: 'Butun vaqt davomida headshotlar 55%+',
      clutch: "1v1 clutchlarning 55%+ ini yutadi",
      opener: "Raundlarning 20%+ ida birinchi duelga chiqadi va ularning 55%+ ini yutadi",
      awp: "O'ldirishlarning 35%+ i AWP bilan",
      flash: "Fleshlarning 55%+ i raqibni ko'r qiladi",
      on_fire: "So'nggi o'yinlarda K/D 1.3+",
      streak: "Joriy g'alaba seriyasi — 5 va undan ko'p",
      map_master: "Kartada 50+ o'yin va 60%+ g'alaba",
    },
  },
  uk: {
    label: 'Значки гравця',
    names: {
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
    hints: {
      max_level: 'Максимальний рівень FACEIT',
      veteran: 'Понад 1000 матчів',
      headhunter: 'Хедшоти від 55% за весь час',
      clutch: 'Виграє від 55% клатчів 1 на 1',
      opener: 'Відкриває від 20% раундів і виграє від 55% таких дуелей',
      awp: 'Від 35% вбивств — з AWP',
      flash: 'Від 55% флешок засліплюють суперника',
      on_fire: 'K/D від 1.3 в останніх матчах',
      streak: 'Поточна серія перемог — від 5 поспіль',
      map_master: 'Від 50 матчів на карті й від 60% перемог',
    },
  },
  pt: {
    label: 'Insígnias do jogador',
    names: {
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
    hints: {
      max_level: 'Nível máximo da FACEIT',
      veteran: '1000+ partidas',
      headhunter: 'Headshots 55%+ no total',
      clutch: 'Vence 55%+ dos clutches 1v1',
      opener: 'Faz o primeiro duelo em 20%+ dos rounds e vence 55%+ deles',
      awp: '35%+ dos abates com a AWP',
      flash: '55%+ das flashes cegam um inimigo',
      on_fire: 'K/D 1.3+ nas partidas recentes',
      streak: 'Sequência atual de 5+ vitórias',
      map_master: '50+ partidas no mapa com 60%+ de vitórias',
    },
  },
  es: {
    label: 'Insignias del jugador',
    names: {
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
    hints: {
      max_level: 'Nivel máximo de FACEIT',
      veteran: '1000+ partidas',
      headhunter: 'Headshots 55%+ en total',
      clutch: 'Gana 55%+ de los clutches 1v1',
      opener: 'Va al primer duelo en 20%+ de las rondas y gana 55%+ de ellos',
      awp: '35%+ de las kills con la AWP',
      flash: '55%+ de las flashes ciegan a un enemigo',
      on_fire: 'K/D 1.3+ en partidas recientes',
      streak: 'Racha actual de 5+ victorias',
      map_master: '50+ partidas en el mapa con 60%+ de victorias',
    },
  },
  de: {
    label: 'Abzeichen',
    names: {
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
    hints: {
      max_level: 'Höchstes FACEIT-Level',
      veteran: '1000+ Matches',
      headhunter: 'Headshots 55%+ insgesamt',
      clutch: 'Gewinnt 55%+ der 1v1-Clutches',
      opener: 'Geht in 20%+ der Runden ins Eröffnungsduell und gewinnt 55%+ davon',
      awp: '35%+ der Kills mit der AWP',
      flash: '55%+ der Flashes blenden einen Gegner',
      on_fire: 'K/D 1.3+ in den letzten Matches',
      streak: 'Aktuelle Siegesserie von 5 oder mehr',
      map_master: '50+ Matches auf der Map mit 60%+ Siegen',
    },
  },
  pl: {
    label: 'Odznaki gracza',
    names: {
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
    hints: {
      max_level: 'Najwyższy poziom FACEIT',
      veteran: '1000+ meczów',
      headhunter: 'HS 55%+ przez cały czas',
      clutch: 'Wygrywa 55%+ clutchy 1v1',
      opener: 'Otwiera 20%+ rund i wygrywa 55%+ takich pojedynków',
      awp: '35%+ zabójstw z AWP',
      flash: '55%+ flashy oślepia przeciwnika',
      on_fire: 'K/D 1.3+ w ostatnich meczach',
      streak: 'Obecna seria wygranych — 5 lub więcej',
      map_master: '50+ meczów na mapie i 60%+ wygranych',
    },
  },
  tr: {
    label: 'Oyuncu rozetleri',
    names: {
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
    hints: {
      max_level: 'En yüksek FACEIT seviyesi',
      veteran: '1000+ maç',
      headhunter: 'Tüm zamanlarda %55+ headshot',
      clutch: "1v1 clutch'ların %55+'ını kazanır",
      opener: "Raundların %20+'sinde ilk düelloya girer ve bunların %55+'ını kazanır",
      awp: "Öldürmelerin %35+'ı AWP ile",
      flash: "Flash'lerin %55+'ı rakibi kör eder",
      on_fire: 'Son maçlarda K/D 1.3+',
      streak: 'Şu anki galibiyet serisi: 5 veya daha fazla',
      map_master: 'Haritada 50+ maç ve %60+ galibiyet',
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
// Сразу показываем только первые SHOWN значков, остальные — по кнопке «+N»: иначе на телефоне
// значки занимают несколько строк и отодвигают статистику вниз.
const SHOWN = 3

export default function Badges({ badges }) {
  const t = useT(T)
  const [all, setAll] = useState(false)
  // неизвестный значок (сервер новее фронтенда) просто пропускаем;
  // «10 уровень» не показываем — уровень и так виден в кольце рядом
  const known = (badges ?? []).filter(b => t.names[b.id] && b.id !== 'max_level')
  if (known.length === 0) return null
  const hidden = all ? 0 : Math.max(0, known.length - SHOWN)

  return (
    <ul aria-label={t.label} className="flex flex-wrap items-center gap-2">
      {known.slice(0, known.length - hidden).map(b => {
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
      {hidden > 0 && (
        <li>
          <button type="button" onClick={() => setAll(true)} aria-label={`${t.label}: +${hidden}`}
            className="group inline-flex min-h-11 items-center text-sm font-semibold text-muted hover:text-white">
            {/* Кнопка высотой 44px (удобно попасть пальцем), а рамка — как у значков */}
            <span className="inline-flex min-h-8 items-center rounded-full border border-white/10 px-3 py-1 group-hover:border-white/25">+{hidden}</span>
          </button>
        </li>
      )}
    </ul>
  )
}
