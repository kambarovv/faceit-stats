import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { Card, Segmented } from '../components/ui'
import { useT } from '../lang'
import { compareHref, go, pageHref, playerHref } from '../route'
import { useAuth } from '../useAuth'

// Регионы FACEIT. Порядок — как на кнопках.
const REGIONS = ['eu', 'na', 'sa', 'sea', 'oce']

// Страны: сначала наша аудитория, потом популярные остальные.
const COUNTRIES_MAIN = ['uz', 'ru', 'kz', 'ua', 'by', 'kg', 'az', 'ge', 'am', 'tj', 'tm']
const COUNTRIES_OTHER = ['tr', 'pl', 'de', 'fr', 'gb', 'se', 'dk', 'fi', 'br', 'us']

// Пороги уровней CS2 (минимальный ELO) — как в CLAUDE.md и ui.jsx.
const LEVEL_MIN = [100, 501, 751, 901, 1051, 1201, 1351, 1531, 1751, 2001]

// В рейтинге FACEIT уровень иногда приходит как 0 — тогда считаем его по ELO.
function levelOf(p) {
  if (p.skill_level > 0) return p.skill_level
  let level = 1
  LEVEL_MIN.forEach((min, i) => { if (p.faceit_elo >= min) level = i + 1 })
  return level
}

const T = {
  ru: {
    title: 'ТОП-100',
    subtitle: 'Лучшие игроки FACEIT CS2 по ELO — по регионам и странам',
    regionLabel: 'Регион',
    countryLabel: 'Страна',
    allCountries: 'Все страны',
    ourCountries: 'Наши страны',
    otherCountries: 'Другие страны',
    // name — именительный, of — родительный («Лидер Европы»), in — предложный («в Европе»)
    regions: {
      eu: { name: 'Европа', of: 'Европы', in: 'в Европе' },
      na: { name: 'Северная Америка', of: 'Северной Америки', in: 'в Северной Америке' },
      sa: { name: 'Южная Америка', of: 'Южной Америки', in: 'в Южной Америке' },
      sea: { name: 'Юго-Восточная Азия', of: 'Юго-Восточной Азии', in: 'в Юго-Восточной Азии' },
      oce: { name: 'Океания', of: 'Океании', in: 'в Океании' },
    },
    // [название, родительный падеж] — «Лучший игрок Узбекистана»
    countries: {
      uz: ['Узбекистан', 'Узбекистана'], ru: ['Россия', 'России'], kz: ['Казахстан', 'Казахстана'],
      ua: ['Украина', 'Украины'], by: ['Беларусь', 'Беларуси'], kg: ['Кыргызстан', 'Кыргызстана'],
      az: ['Азербайджан', 'Азербайджана'], ge: ['Грузия', 'Грузии'], am: ['Армения', 'Армении'],
      tj: ['Таджикистан', 'Таджикистана'], tm: ['Туркменистан', 'Туркменистана'],
      tr: ['Турция', 'Турции'], pl: ['Польша', 'Польши'], de: ['Германия', 'Германии'],
      fr: ['Франция', 'Франции'], gb: ['Великобритания', 'Великобритании'], se: ['Швеция', 'Швеции'],
      dk: ['Дания', 'Дании'], fi: ['Финляндия', 'Финляндии'], br: ['Бразилия', 'Бразилии'],
      us: ['США', 'США'],
    },
    leaderRegion: (region, nick, elo) => `Лидер ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Лучший игрок ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `Вы на ${pos}-м месте`,
    loading: 'Загружаю рейтинг…',
    empty: (country, region) => `В рейтинге ${region.of} нет игроков из страны «${country}». Попробуй другой регион.`,
    emptyRegion: 'Рейтинг пока пуст.',
    badFilter: 'Такого региона или страны нет в рейтинге FACEIT.',
    pos: '#',
    player: 'Игрок',
    country: 'Страна',
    level: 'Уровень',
    actions: 'Действия',
    you: 'вы',
    compareLabel: nick => `Сравнить себя с ${nick}`,
    compareTitle: 'Сравнить со мной',
  },
  en: {
    title: 'Top 100',
    subtitle: 'The best FACEIT CS2 players by ELO — by region and country',
    regionLabel: 'Region',
    countryLabel: 'Country',
    allCountries: 'All countries',
    ourCountries: 'Featured',
    otherCountries: 'Other countries',
    regions: {
      eu: { name: 'Europe', of: 'Europe', in: 'in Europe' },
      na: { name: 'North America', of: 'North America', in: 'in North America' },
      sa: { name: 'South America', of: 'South America', in: 'in South America' },
      sea: { name: 'Southeast Asia', of: 'Southeast Asia', in: 'in Southeast Asia' },
      oce: { name: 'Oceania', of: 'Oceania', in: 'in Oceania' },
    },
    countries: {
      uz: ['Uzbekistan', 'Uzbekistan'], ru: ['Russia', 'Russia'], kz: ['Kazakhstan', 'Kazakhstan'],
      ua: ['Ukraine', 'Ukraine'], by: ['Belarus', 'Belarus'], kg: ['Kyrgyzstan', 'Kyrgyzstan'],
      az: ['Azerbaijan', 'Azerbaijan'], ge: ['Georgia', 'Georgia'], am: ['Armenia', 'Armenia'],
      tj: ['Tajikistan', 'Tajikistan'], tm: ['Turkmenistan', 'Turkmenistan'],
      tr: ['Turkey', 'Turkey'], pl: ['Poland', 'Poland'], de: ['Germany', 'Germany'],
      fr: ['France', 'France'], gb: ['United Kingdom', 'the United Kingdom'], se: ['Sweden', 'Sweden'],
      dk: ['Denmark', 'Denmark'], fi: ['Finland', 'Finland'], br: ['Brazil', 'Brazil'],
      us: ['USA', 'the USA'],
    },
    leaderRegion: (region, nick, elo) => `Top player in ${region.of} — ${nick}, ${elo} ELO`,
    leaderCountry: (country, region, nick, elo) => `Best player from ${country} ${region.in} — ${nick}, ${elo} ELO`,
    youAre: pos => `You're #${pos}`,
    loading: 'Loading the leaderboard…',
    empty: (country, region) => `No players from ${country} in the ${region.name} leaderboard. Try another region.`,
    emptyRegion: 'The leaderboard is empty for now.',
    badFilter: 'FACEIT has no leaderboard for that region or country.',
    pos: '#',
    player: 'Player',
    country: 'Country',
    level: 'Level',
    actions: 'Actions',
    you: 'you',
    compareLabel: nick => `Compare yourself with ${nick}`,
    compareTitle: 'Compare with me',
  },
}

// Адрес страницы рейтинга: /top/eu, /top/eu?country=uz (на английском — /en/top/...).
function topHref(region, country) {
  return `${pageHref('top')}/${region}${country ? `?country=${country}` : ''}`
}

// region — регион из адреса ('eu', 'na'...), country — код страны или ''.
// Меняем фильтр — меняем адрес, а App создаёт страницу заново с новыми props.
export default function Top({ region: regionProp = 'eu', country: countryProp = '' }) {
  const t = useT(T)
  const { me } = useAuth() ?? {}
  const region = REGIONS.includes(regionProp?.toLowerCase()) ? regionProp.toLowerCase() : 'eu'
  const country = (countryProp || '').toLowerCase()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    const q = `region=${region.toUpperCase()}${country ? `&country=${encodeURIComponent(country)}` : ''}`
    getJSON(`/api/top?${q}`)
      .then(d => { if (!ignore) setData(d) })
      .catch(err => {
        if (ignore) return
        // 400 — регион или страна не подошли. Запоминаем ключ текста, остальное — как есть.
        setError(err.status === 400 ? 'badFilter' : err.message)
      })
      .finally(() => { if (!ignore) setLoading(false) })
    return () => { ignore = true }
  }, [region, country])

  const regionText = t.regions[region]
  // Название страны: из нашего списка, иначе просто код (страну могли вписать в адрес руками).
  const countryNames = t.countries[country] ?? [country.toUpperCase(), country.toUpperCase()]
  const players = data?.players ?? []
  const leader = players[0]
  const myNick = me?.faceit_nickname?.toLowerCase()
  const mine = myNick ? players.find(p => p.nickname.toLowerCase() === myNick) : null

  const selectClass = 'h-12 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none'

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="max-w-full overflow-x-auto">
          <Segmented label={t.regionLabel} value={region}
            onChange={r => go(topHref(r, country))}
            options={REGIONS.map(r => ({ value: r, label: r.toUpperCase() }))} />
        </div>
        <label className="flex flex-col gap-2 text-sm text-muted">
          {t.countryLabel}
          <select value={country} onChange={e => go(topHref(region, e.target.value))} className={selectClass}>
            <option value="" className="bg-ink">{t.allCountries}</option>
            <optgroup label={t.ourCountries} className="bg-ink">
              {COUNTRIES_MAIN.map(c => <option key={c} value={c} className="bg-ink">{t.countries[c][0]}</option>)}
            </optgroup>
            <optgroup label={t.otherCountries} className="bg-ink">
              {COUNTRIES_OTHER.map(c => <option key={c} value={c} className="bg-ink">{t.countries[c][0]}</option>)}
            </optgroup>
            {/* Страна из адреса, которой нет в списке, — добавляем, чтобы select её показал. */}
            {country && !t.countries[country] && <option value={country} className="bg-ink">{country.toUpperCase()}</option>}
          </select>
        </label>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{t[error] ?? error}</Card>}

      {loading && <p className="text-muted">{t.loading}</p>}

      {data && players.length === 0 && (
        <Card className="px-6 py-8 text-center text-muted">
          {country ? t.empty(countryNames[0], regionText) : t.emptyRegion}
        </Card>
      )}

      {leader && (
        <>
          {/* Сначала вывод одной строкой, потом таблица. */}
          <Card className="flex flex-col gap-1.5 p-6 sm:p-7">
            <p className="font-display text-xl font-bold">
              {country
                ? t.leaderCountry(countryNames[1], regionText, leader.nickname, leader.faceit_elo)
                : t.leaderRegion(regionText, leader.nickname, leader.faceit_elo)}
            </p>
            {mine && <p className="text-sm text-accent">{t.youAre(mine.position)}</p>}
          </Card>

          <Card className="p-4 sm:p-7">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th scope="col" className="w-10 px-2 py-3 font-medium">{t.pos}</th>
                    <th scope="col" className="px-2 py-3 font-medium">{t.player}</th>
                    <th scope="col" className="px-2 py-3 font-medium">{t.country}</th>
                    <th scope="col" className="px-2 py-3 font-medium">{t.level}</th>
                    <th scope="col" className="px-2 py-3 text-right font-medium">ELO</th>
                    {me?.faceit_nickname && (
                      <th scope="col" className="px-2 py-3"><span className="sr-only">{t.actions}</span></th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {players.map(p => {
                    const isMe = p.nickname.toLowerCase() === myNick
                    return (
                      <tr key={p.player_id} className={`border-t border-white/5 ${isMe ? 'bg-accent/10' : ''}`}>
                        <td className={`px-2 py-3 tabular-nums ${p.position <= 3 ? 'font-bold text-accent' : 'text-soft'}`}>
                          {p.position}
                        </td>
                        <td className="px-2 py-3">
                          <span className="inline-flex items-center gap-2.5">
                            <a href={playerHref(p.nickname)} className="font-semibold hover:text-accent">{p.nickname}</a>
                            {isMe && <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-soft">{t.you}</span>}
                          </span>
                        </td>
                        <td className="px-2 py-3">
                          <span title={t.countries[p.country]?.[0]}
                            className="rounded-md bg-white/5 px-2 py-0.5 text-xs font-semibold text-soft">
                            {(p.country || '').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-2 py-3 tabular-nums">{levelOf(p)}</td>
                        <td className="px-2 py-3 text-right font-display font-bold tabular-nums">{p.faceit_elo}</td>
                        {me?.faceit_nickname && (
                          <td className="px-2 py-1.5">
                            <div className="flex justify-end">
                              {!isMe && (
                                <a href={compareHref(me.faceit_nickname, p.nickname)}
                                  aria-label={t.compareLabel(p.nickname)} title={t.compareTitle}
                                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-muted hover:text-accent">
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                                  </svg>
                                </a>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
