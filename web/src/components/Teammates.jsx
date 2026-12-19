import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { MATCH_WORDS, MATCH_WORDS_BY, MATCH_WORDS_IN, plural } from '../format'
import { enPlural, pl, useT } from '../lang'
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
  uz: {
    title: "Kim bilan o'ynaydi",
    bestDuo: 'Eng yaxshi duet —',
    bestDuoText: (pct, n) => `Birga ${n} ta o'yinda ${pct}% g'alaba`,
    noDuo: n => `Doimiy sherik yo'q — so'nggi ${n} ta o'yinda hech kim birga 5 ta o'yin o'ynamagan`,
    mates: 'Jamoadoshlar',
    opponents: 'Tez-tez uchraydigan raqiblar',
    matches: n => `${n} ta o'yin`,
    wins: "g'alaba:",
    footer: n => `So'nggi ${n} ta o'yin bo'yicha`,
    loading: 'Jamoadoshlar qidirilmoqda…',
    error: "Jamoadoshlarni yuklab bo'lmadi.",
    empty: "So'nggi o'yinlarda bir martadan ko'p uchragan o'yinchilar yo'q.",
    none: 'Hech kim',
    partyRate: (pct, n) => `Party bilan — ${pct}% g'alaba (${n} ta o'yin)`,
    soloRate: (pct, n) => `solo — ${pct}% (${n} ta o'yin)`,
    partyBetter: 'Party bilan yaxshiroq chiqadi.',
    soloBetter: 'Solo yaxshiroq chiqadi.',
    same: 'Party va solo — bir xil.',
    mostlyParty: "Deyarli doim party'da o'ynaydi — solishtiradigan narsa yo'q.",
    mostlySolo: "Deyarli doim solo o'ynaydi — solishtiradigan narsa yo'q.",
    partyHint: "Party — so'nggi 100 ta o'yindan 3+ tasini birga o'ynagan sherik bilan o'yin (FACEIT party'da kim bo'lganini aytmaydi).",
  },
  uk: {
    title: 'З ким грає',
    bestDuo: 'Найкращий дует —',
    bestDuoText: (pct, n) => `${pct}% перемог у ${n} ${pl('uk', n, { one: 'матчі', other: 'матчах' })} разом`,
    noDuo: n => `Постійного напарника немає — в останніх ${n} ${pl('uk', n, { one: 'матчі', other: 'матчах' })} ніхто не набрав 5 ігор разом`,
    mates: 'Тімейти',
    opponents: 'Часті суперники',
    matches: n => `${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })}`,
    wins: 'перемог:',
    footer: n => `За останніми ${n} ${pl('uk', n, { one: 'матчем', other: 'матчами' })}`,
    loading: 'Шукаємо тімейтів…',
    error: 'Не вдалося завантажити тімейтів.',
    empty: 'В останніх матчах немає гравців, які траплялися б частіше одного разу.',
    none: 'Нікого',
    partyRate: (pct, n) => `З паті — ${pct}% перемог (${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })})`,
    soloRate: (pct, n) => `соло — ${pct}% (${n} ${pl('uk', n, { one: 'матч', few: 'матчі', many: 'матчів', other: 'матчу' })})`,
    partyBetter: 'З паті виходить краще.',
    soloBetter: 'Соло виходить краще.',
    same: 'З паті й соло — однаково.',
    mostlyParty: 'Майже завжди грає в паті — нема з чим порівнювати.',
    mostlySolo: 'Майже завжди грає соло — нема з чим порівнювати.',
    partyHint: 'Паті — матч із напарником, з яким зіграно 3+ гри з останніх 100 (FACEIT не каже, хто був у паті).',
  },
  pt: {
    title: 'Joga com',
    bestDuo: 'Melhor dupla —',
    bestDuoText: (pct, n) => `${pct}% de vitórias em ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })} juntos`,
    noDuo: n => `Sem parceiro fixo — ninguém jogou 5 partidas junto nas últimas ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    mates: 'Parceiros de time',
    opponents: 'Adversários frequentes',
    matches: n => `${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    wins: 'vitórias:',
    footer: n => `Com base nas últimas ${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })}`,
    loading: 'Procurando parceiros…',
    error: 'Não foi possível carregar os parceiros.',
    empty: 'Nenhum jogador apareceu mais de uma vez nas partidas recentes.',
    none: 'Ninguém',
    partyRate: (pct, n) => `Em party — ${pct}% de vitórias (${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })})`,
    soloRate: (pct, n) => `solo — ${pct}% (${n} ${pl('pt', n, { one: 'partida', other: 'partidas' })})`,
    partyBetter: 'Joga melhor em party.',
    soloBetter: 'Joga melhor solo.',
    same: 'Party ou solo — quase igual.',
    mostlyParty: 'Quase sempre joga em party — nada para comparar.',
    mostlySolo: 'Quase sempre joga solo — nada para comparar.',
    partyHint: 'Party = partida com um parceiro com quem o jogador jogou 3+ das últimas 100 partidas (a FACEIT não diz quem estava na party).',
  },
  es: {
    title: 'Juega con',
    bestDuo: 'Mejor dúo —',
    bestDuoText: (pct, n) => `${pct}% de victorias en ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })} juntos`,
    noDuo: n => `Sin compañero fijo — nadie jugó 5 partidas juntos en las últimas ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    mates: 'Compañeros',
    opponents: 'Rivales frecuentes',
    matches: n => `${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    wins: 'victorias:',
    footer: n => `Según las últimas ${n} ${pl('es', n, { one: 'partida', other: 'partidas' })}`,
    loading: 'Buscando compañeros…',
    error: 'No se pudieron cargar los compañeros.',
    empty: 'Ningún jugador coincidió más de una vez en las partidas recientes.',
    none: 'Nadie',
    partyRate: (pct, n) => `En party — ${pct}% de victorias (${n} ${pl('es', n, { one: 'partida', other: 'partidas' })})`,
    soloRate: (pct, n) => `solo — ${pct}% (${n} ${pl('es', n, { one: 'partida', other: 'partidas' })})`,
    partyBetter: 'Le va mejor en party.',
    soloBetter: 'Le va mejor solo.',
    same: 'En party o solo — más o menos igual.',
    mostlyParty: 'Casi siempre juega en party — no hay con qué comparar.',
    mostlySolo: 'Casi siempre juega solo — no hay con qué comparar.',
    partyHint: 'Party = partida con un compañero con quien jugó 3+ de las últimas 100 partidas (FACEIT no dice quién estaba en la party).',
  },
  de: {
    title: 'Spielt mit',
    bestDuo: 'Bestes Duo —',
    bestDuoText: (pct, n) => `${pct}% Siege in ${n} ${pl('de', n, { one: 'Match', other: 'Matches' })} zusammen`,
    noDuo: n => `Kein fester Partner — in den letzten ${n} ${pl('de', n, { one: 'Match', other: 'Matches' })} hat niemand 5 Spiele zusammen gespielt`,
    mates: 'Mitspieler',
    opponents: 'Häufige Gegner',
    matches: n => `${n} ${pl('de', n, { one: 'Match', other: 'Matches' })}`,
    wins: 'Siege:',
    footer: n => `Basierend auf den letzten ${n} ${pl('de', n, { one: 'Match', other: 'Matches' })}`,
    loading: 'Suche Teammates…',
    error: 'Teammates konnten nicht geladen werden.',
    empty: 'In den letzten Matches war kein Spieler öfter als einmal dabei.',
    none: 'Niemand',
    partyRate: (pct, n) => `In der Party — ${pct}% Siege (${n} ${pl('de', n, { one: 'Match', other: 'Matches' })})`,
    soloRate: (pct, n) => `solo — ${pct}% (${n} ${pl('de', n, { one: 'Match', other: 'Matches' })})`,
    partyBetter: 'In der Party läuft es besser.',
    soloBetter: 'Solo läuft es besser.',
    same: 'Party oder solo — etwa gleich.',
    mostlyParty: 'Spielt fast immer in der Party — nichts zum Vergleichen.',
    mostlySolo: 'Spielt fast immer solo — nichts zum Vergleichen.',
    partyHint: 'Party = ein Match mit einem Mitspieler, mit dem 3+ der letzten 100 Spiele gespielt wurden (FACEIT sagt nicht, wer in der Party war).',
  },
  pl: {
    title: 'Gra z',
    bestDuo: 'Najlepszy duet —',
    bestDuoText: (pct, n) => `${pct}% wygranych w ${n} ${pl('pl', n, { one: 'meczu', other: 'meczach' })} razem`,
    noDuo: n => `Brak stałego partnera — w ostatnich ${n} ${pl('pl', n, { one: 'meczu', other: 'meczach' })} nikt nie zagrał 5 gier razem`,
    mates: 'Współgracze',
    opponents: 'Najczęstsi rywale',
    matches: n => `${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })}`,
    wins: 'wygrane:',
    footer: n => `Na podstawie ostatnich ${n} ${pl('pl', n, { one: 'meczu', other: 'meczów' })}`,
    loading: 'Szukam współgraczy…',
    error: 'Nie udało się wczytać współgraczy.',
    empty: 'W ostatnich meczach nikt nie trafił się więcej niż raz.',
    none: 'Nikt',
    partyRate: (pct, n) => `W party — ${pct}% wygranych (${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })})`,
    soloRate: (pct, n) => `solo — ${pct}% (${n} ${pl('pl', n, { one: 'mecz', few: 'mecze', many: 'meczów', other: 'meczu' })})`,
    partyBetter: 'W party idzie lepiej.',
    soloBetter: 'Solo idzie lepiej.',
    same: 'W party i solo — tak samo.',
    mostlyParty: 'Prawie zawsze gra w party — nie ma z czym porównać.',
    mostlySolo: 'Prawie zawsze gra solo — nie ma z czym porównać.',
    partyHint: 'Party = mecz z partnerem, z którym zagrał 3+ z ostatnich 100 gier (FACEIT nie mówi, kto był w party).',
  },
  tr: {
    title: 'Kiminle oynuyor',
    bestDuo: 'En iyi ikili —',
    bestDuoText: (pct, n) => `Birlikte ${n} maçta %${pct} galibiyet`,
    noDuo: n => `Sabit partner yok — son ${n} maçta kimse birlikte 5 oyun oynamamış`,
    mates: 'Takım arkadaşları',
    opponents: 'Sık rakipler',
    matches: n => `${n} maç`,
    wins: 'galibiyet:',
    footer: n => `Son ${n} maça göre`,
    loading: 'Takım arkadaşları aranıyor…',
    error: 'Takım arkadaşları yüklenemedi.',
    empty: 'Son maçlarda birden fazla kez karşılaşılan oyuncu yok.',
    none: 'Kimse yok',
    partyRate: (pct, n) => `Party ile — %${pct} galibiyet (${n} maç)`,
    soloRate: (pct, n) => `solo — %${pct} (${n} maç)`,
    partyBetter: 'Party ile daha iyi oynuyor.',
    soloBetter: 'Solo daha iyi oynuyor.',
    same: 'Party ya da solo — aşağı yukarı aynı.',
    mostlyParty: 'Neredeyse hep party ile oynuyor — karşılaştıracak bir şey yok.',
    mostlySolo: 'Neredeyse hep solo oynuyor — karşılaştıracak bir şey yok.',
    partyHint: "Party = son 100 maçtan en az 3'ünü birlikte oynadığı bir arkadaşla maç (FACEIT party'de kimin olduğunu söylemiyor).",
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
      <Card className="px-5 sm:px-7 py-5">
        <p className="text-sm text-muted">{error ? t.error : t.loading}</p>
      </Card>
    )
  }

  const mates = data.mates ?? []
  const opponents = data.opponents ?? []
  const duo = data.best_duo

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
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
