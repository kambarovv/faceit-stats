import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { MATCH_WORDS, MATCH_WORDS_BY, MATCH_WORDS_IN, plural } from '../format'
import { enPlural, useT } from '../lang'
import { playerHref } from '../route'
import { Avatar, Card } from './ui'

const T = {
  ru: {
    title: 'С кем играет',
    bestDuo: 'Лучший дуэт —',
    bestDuoText: (pct, n) => `${pct}% побед в ${n} ${plural(n, ['матче', 'матчах', 'матчах'])} вместе`,
    noDuo: n => `Постоянного напарника нет — в последних ${n} ${plural(n, MATCH_WORDS_IN)} никто не набрал 5 игр вместе`,
    mates: 'Тиммейты',
    opponents: 'Частые соперники',
    matches: n => `${n} ${plural(n, MATCH_WORDS)}`,
    wins: 'побед:',
    footer: n => `По последним ${n} ${plural(n, MATCH_WORDS_BY)}`,
    loading: 'Ищем тиммейтов…',
    error: 'Не удалось загрузить тиммейтов.',
    empty: 'В последних матчах нет игроков, которые встречались бы чаще одного раза.',
    none: 'Никого',
    partyRate: (pct, n) => `С пати — ${pct}% побед (${n} ${plural(n, MATCH_WORDS)})`,
    soloRate: (pct, n) => `соло — ${pct}% (${n} ${plural(n, MATCH_WORDS)})`,
    partyBetter: 'С пати получается лучше.',
    soloBetter: 'Соло получается лучше.',
    same: 'С пати и соло — одинаково.',
    mostlyParty: 'Почти всегда играет в пати — сравнивать не с чем.',
    mostlySolo: 'Почти всегда играет соло — сравнивать не с чем.',
    partyHint: 'Пати — матч с напарником, с которым сыграно 3+ игры из последних 100 (FACEIT не говорит, кто был в пати).',
  },
  en: {
    title: 'Plays with',
    bestDuo: 'Best duo —',
    bestDuoText: (pct, n) => `${pct}% wins in ${n} ${enPlural(n, 'match', 'matches')} together`,
    noDuo: n => `No regular partner — nobody played 5 games together in the last ${n} ${enPlural(n, 'match', 'matches')}`,
    mates: 'Teammates',
    opponents: 'Frequent opponents',
    matches: n => `${n} ${enPlural(n, 'match', 'matches')}`,
    wins: 'wins:',
    footer: n => `Based on the last ${n} ${enPlural(n, 'match', 'matches')}`,
    loading: 'Looking for teammates…',
    error: "Couldn't load teammates.",
    empty: 'No players met more than once in recent matches.',
    none: 'Nobody',
    partyRate: (pct, n) => `In a party — ${pct}% wins (${n} ${enPlural(n, 'match', 'matches')})`,
    soloRate: (pct, n) => `solo — ${pct}% (${n} ${enPlural(n, 'match', 'matches')})`,
    partyBetter: 'Does better in a party.',
    soloBetter: 'Does better solo.',
    same: 'Party or solo — about the same.',
    mostlyParty: 'Almost always plays in a party — nothing to compare with.',
    mostlySolo: 'Almost always plays solo — nothing to compare with.',
    partyHint: "Party = a match with a teammate you've played 3+ of the last 100 games with (FACEIT doesn't say who was in the party).",
  },
}

// Цвет процента побед: много — бирюзовый, мало — красный (рядом всегда есть текст «побед:»).
function rateColor(rate) {
  if (rate >= 55) return 'text-accent'
  if (rate <= 45) return 'text-loss'
  return 'text-soft'
}

// Одна строка списка: аватарка, ник-ссылка, число матчей и процент побед.
function PersonRow({ p }) {
  const t = useT(T)
  const rate = Math.round(p.win_rate)
  return (
    <li className="flex items-center gap-3 border-t border-white/5 py-2 first:border-t-0">
      <Avatar src={p.avatar} size={28} />
      {/* min-w-0 + truncate — длинный ник не ломает строку на узком экране */}
      <div className="flex min-w-0 flex-1 flex-col">
        <a href={playerHref(p.nickname)}
          className="flex min-h-11 items-center truncate font-semibold hover:text-accent">
          <span className="truncate">{p.nickname}</span>
        </a>
      </div>
      <div className="flex flex-none flex-col items-end text-sm leading-tight">
        <span className="text-muted tabular-nums">{t.matches(p.matches)}</span>
        <span className="tabular-nums">
          <span className="text-muted">{t.wins}</span>{' '}
          <span className={`font-semibold ${rateColor(rate)}`}>{rate}%</span>
        </span>
      </div>
    </li>
  )
}

// Меньше стольких матчей с одной стороны — сравнивать пати и соло не с чем.
const PARTY_MIN_MATCHES = 5
// Разница меньше стольких процентных пунктов — считаем «одинаково».
const PARTY_SAME_DIFF = 3

// Вывод «пати или соло» одной строкой. Старый ответ сервера без party/solo — ничего не показываем.
function PartyVerdict({ party, solo }) {
  const t = useT(T)
  if (!party || !solo) return null
  const fewParty = party.matches < PARTY_MIN_MATCHES
  const fewSolo = solo.matches < PARTY_MIN_MATCHES
  if (fewParty && fewSolo) return null // матчей совсем мало — вывод был бы случайным

  let text
  if (fewSolo) {
    text = t.mostlyParty
  } else if (fewParty) {
    text = t.mostlySolo
  } else {
    const diff = party.win_rate - solo.win_rate
    let verdict = t.same
    if (diff >= PARTY_SAME_DIFF) verdict = t.partyBetter
    if (diff <= -PARTY_SAME_DIFF) verdict = t.soloBetter
    text = `${t.partyRate(Math.round(party.win_rate), party.matches)}, ${t.soloRate(Math.round(solo.win_rate), solo.matches)}. ${verdict}`
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="text-soft">{text}</p>
      <p className="text-xs text-muted">{t.partyHint}</p>
    </div>
  )
}

function PeopleList({ title, people }) {
  const t = useT(T)
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <h3 className="text-sm font-semibold text-soft">{title}</h3>
      {people.length > 0
        ? <ul className="flex flex-col">{people.map(p => <PersonRow key={p.nickname} p={p} />)}</ul>
        : <p className="py-2 text-sm text-muted">{t.none}</p>}
    </div>
  )
}

// Тиммейты и частые соперники игрока по его последним матчам.
// Сам загружает данные; nickname у одного экземпляра не меняется.
export default function Teammates({ nickname }) {
  const t = useT(T)
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let ignore = false // станет true, если компонент убрали со страницы до ответа
    getJSON(`/api/player/${encodeURIComponent(nickname)}/teammates`)
      .then(d => { if (!ignore) setData(d) })
      .catch(() => { if (!ignore) setError(true) })
    return () => { ignore = true }
  }, [nickname])

  // Ошибка или загрузка — одна тихая строка, чтобы не ломать профиль.
  if (error || !data) {
    return (
      <Card className="px-7 py-5">
        <p className="text-sm text-muted">{error ? t.error : t.loading}</p>
      </Card>
    )
  }

  const mates = data.mates ?? []
  const opponents = data.opponents ?? []
  const duo = data.best_duo

  return (
    <Card className="flex flex-col gap-5 p-7">
      <h2 className="font-display text-xl font-bold">{t.title}</h2>

      {mates.length === 0 && opponents.length === 0 ? (
        <p className="text-sm text-muted">{t.empty}</p>
      ) : (
        <>
          {/* Сначала вывод простыми словами, потом подробности */}
          {duo ? (
            <div className="flex items-center gap-3 rounded-2xl bg-accent/[0.06] px-5 py-4">
              <Avatar src={duo.avatar} size={40} />
              <p className="min-w-0">
                <span className="font-semibold">{t.bestDuo}</span>{' '}
                <a href={playerHref(duo.nickname)} className="break-all font-semibold text-accent hover:underline">
                  {duo.nickname}
                </a>
                <span className="block text-sm text-soft">{t.bestDuoText(Math.round(duo.win_rate), duo.matches)}</span>
              </p>
            </div>
          ) : (
            <p className="rounded-2xl bg-white/[0.03] px-5 py-4 text-sm text-soft">{t.noDuo(data.matches)}</p>
          )}

          <PartyVerdict party={data.party} solo={data.solo} />

          {/* На телефоне списки друг под другом, на широком экране — рядом */}
          <div className="flex flex-col gap-6 md:flex-row md:gap-8">
            <PeopleList title={t.mates} people={mates} />
            <PeopleList title={t.opponents} people={opponents} />
          </div>
        </>
      )}

      <p className="text-xs text-muted">{t.footer(data.matches)}</p>
    </Card>
  )
}
