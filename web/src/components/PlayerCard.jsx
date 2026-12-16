import { useT } from '../lang'
import { ROLES } from '../roles'
import { Avatar, Card } from './ui'
import { TIER_COLOR, tierOf } from '../card'

const T = {
  ru: {
    title: 'Карточка игрока',
    overall: 'Общий рейтинг',
    // подписи на самой карточке — короткие, заглавными
    labels: { aim: 'АИМ', impact: 'УРОН', entry: 'ЭНТРИ', clutch: 'КЛАТЧ', utility: 'ГРАНАТЫ', form: 'ФОРМА' },
    // те же показатели внутри предложения
    words: { aim: 'стрельба', impact: 'урон', entry: 'вход в раунд', clutch: 'клатчи', utility: 'гранаты', form: 'форма' },
    tiers: { bronze: 'Бронза', silver: 'Серебро', gold: 'Золото' },
    tierHint: { bronze: 'бронза — до 65', silver: 'серебро — 65–79', gold: 'золото — от 80' },
    level: n => `уровень ${n}`,
    verdict: (best, worst) => `Сильнее всего — ${best}, слабее — ${worst}.`,
    even: n => `Все показатели ровные — около ${n}.`,
    tierLine: n => `общий рейтинг ${n}.`,
    tiersAll: 'Ступени:',
    note: 'Общий рейтинг: 60% — игра, 40% — ELO. Это игра, а не официальная оценка FACEIT.',
  },
  en: {
    title: 'Player card',
    overall: 'Overall rating',
    labels: { aim: 'AIM', impact: 'DMG', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORM' },
    words: { aim: 'aim', impact: 'damage', entry: 'entry', clutch: 'clutches', utility: 'utility', form: 'form' },
    tiers: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' },
    tierHint: { bronze: 'bronze — below 65', silver: 'silver — 65–79', gold: 'gold — 80+' },
    level: n => `level ${n}`,
    verdict: (best, worst) => `Strongest: ${best}. Weakest: ${worst}.`,
    even: n => `All attributes are even — around ${n}.`,
    tierLine: n => `overall rating ${n}.`,
    tiersAll: 'Tiers:',
    note: 'Overall rating: 60% play, 40% ELO. Just for fun, not an official FACEIT rating.',
  },
  uz: {
    title: "O'yinchi kartasi",
    overall: 'Umumiy reyting',
    labels: { aim: 'AIM', impact: 'ZARAR', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'GRANATA', form: 'FORMA' },
    words: { aim: 'otish', impact: 'zarar', entry: 'raundga kirish', clutch: 'clutchlar', utility: 'granatalar', form: 'forma' },
    tiers: { bronze: 'Bronza', silver: 'Kumush', gold: 'Oltin' },
    tierHint: { bronze: 'bronza — 65 gacha', silver: 'kumush — 65–79', gold: 'oltin — 80 dan' },
    level: n => `${n}-daraja`,
    verdict: (best, worst) => `Eng kuchlisi — ${best}, eng zaifi — ${worst}.`,
    even: n => `Barcha ko'rsatkichlar teng — taxminan ${n}.`,
    tierLine: n => `umumiy reyting ${n}.`,
    tiersAll: 'Bosqichlar:',
    note: "Umumiy reyting: 60% — o'yin, 40% — ELO. Bu shunchaki o'yin, FACEIT'ning rasmiy bahosi emas.",
  },
  uk: {
    title: 'Картка гравця',
    overall: 'Загальний рейтинг',
    labels: { aim: 'АІМ', impact: 'ШКОДА', entry: 'ЕНТРІ', clutch: 'КЛАТЧ', utility: 'ГРАНАТИ', form: 'ФОРМА' },
    words: { aim: 'стрільба', impact: 'шкода', entry: 'вхід у раунд', clutch: 'клатчі', utility: 'гранати', form: 'форма' },
    tiers: { bronze: 'Бронза', silver: 'Срібло', gold: 'Золото' },
    tierHint: { bronze: 'бронза — до 65', silver: 'срібло — 65–79', gold: 'золото — від 80' },
    level: n => `рівень ${n}`,
    verdict: (best, worst) => `Найсильніше — ${best}, найслабше — ${worst}.`,
    even: n => `Усі показники рівні — близько ${n}.`,
    tierLine: n => `загальний рейтинг ${n}.`,
    tiersAll: 'Ступені:',
    note: 'Загальний рейтинг: 60% — гра, 40% — ELO. Це гра, а не офіційна оцінка FACEIT.',
  },
  pt: {
    title: 'Carta do jogador',
    overall: 'Nota geral',
    labels: { aim: 'MIRA', impact: 'DANO', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORMA' },
    words: { aim: 'mira', impact: 'dano', entry: 'entry', clutch: 'clutches', utility: 'utilitárias', form: 'forma' },
    tiers: { bronze: 'Bronze', silver: 'Prata', gold: 'Ouro' },
    tierHint: { bronze: 'bronze — abaixo de 65', silver: 'prata — 65–79', gold: 'ouro — 80+' },
    level: n => `nível ${n}`,
    verdict: (best, worst) => `Ponto forte: ${best}. Ponto fraco: ${worst}.`,
    even: n => `Todos os atributos estão parelhos — perto de ${n}.`,
    tierLine: n => `nota geral ${n}.`,
    tiersAll: 'Níveis:',
    note: 'Nota geral: 60% jogo, 40% ELO. É só diversão, não é uma nota oficial da FACEIT.',
  },
  es: {
    title: 'Carta del jugador',
    overall: 'Media general',
    labels: { aim: 'AIM', impact: 'DAÑO', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORMA' },
    words: { aim: 'puntería', impact: 'daño', entry: 'entry', clutch: 'clutches', utility: 'utilidad', form: 'forma' },
    tiers: { bronze: 'Bronce', silver: 'Plata', gold: 'Oro' },
    tierHint: { bronze: 'bronce — menos de 65', silver: 'plata — 65–79', gold: 'oro — 80+' },
    level: n => `nivel ${n}`,
    verdict: (best, worst) => `Lo mejor: ${best}. Lo peor: ${worst}.`,
    even: n => `Todos los atributos están parejos — alrededor de ${n}.`,
    tierLine: n => `media general ${n}.`,
    tiersAll: 'Niveles:',
    note: 'Media general: 60% juego, 40% ELO. Es solo por diversión, no es una valoración oficial de FACEIT.',
  },
  de: {
    title: 'Spielerkarte',
    overall: 'Gesamtwertung',
    labels: { aim: 'AIM', impact: 'DMG', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORM' },
    words: { aim: 'Aim', impact: 'Schaden', entry: 'Entry', clutch: 'Clutches', utility: 'Utility', form: 'Form' },
    tiers: { bronze: 'Bronze', silver: 'Silber', gold: 'Gold' },
    tierHint: { bronze: 'Bronze — unter 65', silver: 'Silber — 65–79', gold: 'Gold — ab 80' },
    level: n => `Level ${n}`,
    verdict: (best, worst) => `Am stärksten: ${best}. Am schwächsten: ${worst}.`,
    even: n => `Alle Werte sind ausgeglichen — etwa ${n}.`,
    tierLine: n => `Gesamtwertung ${n}.`,
    tiersAll: 'Stufen:',
    note: 'Gesamtwertung: 60 % Spiel, 40 % ELO. Nur zum Spaß, keine offizielle FACEIT-Wertung.',
  },
  pl: {
    title: 'Karta gracza',
    overall: 'Ocena ogólna',
    labels: { aim: 'AIM', impact: 'DMG', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'GRANATY', form: 'FORMA' },
    words: { aim: 'celowanie', impact: 'obrażenia', entry: 'wejście w rundę', clutch: 'clutche', utility: 'granaty', form: 'forma' },
    tiers: { bronze: 'Brąz', silver: 'Srebro', gold: 'Złoto' },
    tierHint: { bronze: 'brąz — poniżej 65', silver: 'srebro — 65–79', gold: 'złoto — od 80' },
    level: n => `poziom ${n}`,
    verdict: (best, worst) => `Najmocniejsza strona — ${best}, najsłabsza — ${worst}.`,
    even: n => `Wszystkie atrybuty są równe — około ${n}.`,
    tierLine: n => `ocena ogólna ${n}.`,
    tiersAll: 'Progi:',
    note: 'Ocena ogólna: 60% gra, 40% ELO. To zabawa, a nie oficjalna ocena FACEIT.',
  },
  tr: {
    title: 'Oyuncu kartı',
    overall: 'Genel puan',
    labels: { aim: 'AIM', impact: 'HASAR', entry: 'ENTRY', clutch: 'CLUTCH', utility: 'UTIL', form: 'FORM' },
    words: { aim: 'aim', impact: 'hasar', entry: 'entry', clutch: 'clutch', utility: 'utility', form: 'form' },
    tiers: { bronze: 'Bronz', silver: 'Gümüş', gold: 'Altın' },
    tierHint: { bronze: 'bronz — 65 altı', silver: 'gümüş — 65–79', gold: 'altın — 80+' },
    level: n => `seviye ${n}`,
    verdict: (best, worst) => `En güçlü: ${best}. En zayıf: ${worst}.`,
    even: n => `Tüm özellikler dengeli — yaklaşık ${n}.`,
    tierLine: n => `genel puan ${n}.`,
    tiersAll: 'Kademeler:',
    note: 'Genel puan: %60 oyun, %40 ELO. Sadece eğlence için, resmî bir FACEIT puanı değil.',
  },
}

// Порядок атрибутов: левая колонка — первые три, правая — последние три.
const ATTRS = ['aim', 'impact', 'entry', 'clutch', 'utility', 'form']

// Ступень карточки по общему рейтингу и её цвет (цвет — только для рамки и подписи).


// Самый сильный и самый слабый атрибут. При равенстве берём тот, что раньше в списке.
function bestAndWorst(card) {
  let best = ATTRS[0]
  let worst = ATTRS[0]
  for (const key of ATTRS) {
    if (card[key] > card[best]) best = key
    if (card[key] < card[worst]) worst = key
  }
  return { best, worst }
}

// player — весь профиль из /api/player/{nick}: nickname, avatar, country, level, role, card.
export default function PlayerCard({ player }) {
  const t = useT(T)
  const roles = useT(ROLES)
  const card = player?.card
  if (!card) return null // старый ответ сервера без карточки — ничего не показываем

  const tier = tierOf(card.overall)
  const color = TIER_COLOR[tier]
  const { best, worst } = bestAndWorst(card)
  const even = card[best] === card[worst]

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
      <h2 className="font-display text-xl font-bold">{t.title}</h2>

      <div className="flex flex-wrap items-center gap-8">
        {/* Сама карточка. Цвет ступени — в рамке, лёгкой заливке сверху и подписи. */}
        <div
          className="relative mx-auto w-full max-w-[300px] flex-none overflow-hidden rounded-[28px] border-2 px-6 pb-6 pt-5"
          style={{
            borderColor: `${color}99`, // 99 — прозрачность 60% в шестнадцатеричной записи цвета
            background: `linear-gradient(165deg, ${color}2E 0%, rgba(255,255,255,0.035) 42%, rgba(61,245,208,0.06) 100%)`,
            boxShadow: `0 0 40px ${color}1F, inset 0 1px 0 rgba(255,255,255,0.08)`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-display text-6xl font-extrabold leading-none tabular-nums"
                aria-label={`${t.overall}: ${card.overall}`}>
                {card.overall}
              </span>
              <span className="mt-1.5 text-sm font-bold uppercase tracking-wider text-accent">
                {roles[player.role] ?? player.role}
              </span>
            </div>
            <span className="rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider"
              style={{ borderColor: `${color}66`, color }}>
              {t.tiers[tier]}
            </span>
          </div>

          <div className="mt-2 flex flex-col items-center gap-3 text-center">
            <Avatar src={player.avatar} size={112} glow />
            <div className="flex w-full min-w-0 flex-col items-center gap-1">
              <span className="w-full truncate font-display text-2xl font-extrabold tracking-tight">
                {player.nickname}
              </span>
              <span className="text-sm text-muted">
                {player.country && <span className="font-semibold uppercase text-soft">{player.country}</span>}
                {player.country && ' · '}
                {t.level(player.level)}
              </span>
            </div>
          </div>

          {/* разделитель цвета ступени */}
          <div className="my-4 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}99, transparent)` }} />

          {/* 6 атрибутов в две колонки: grid-flow-col заполняет сначала левую колонку сверху вниз */}
          <dl className="grid grid-flow-col grid-cols-2 grid-rows-3 gap-x-6 gap-y-2">
            {ATTRS.map(key => (
              <div key={key} className="flex items-baseline gap-2.5">
                {/* в разметке подпись идёт первой (так её прочитает экранный диктор),
                    а order-last ставит её на экране после цифры */}
                <dt className="order-last text-xs font-bold tracking-wider text-muted">{t.labels[key]}</dt>
                <dd className={`w-9 font-display text-2xl font-extrabold tabular-nums ${
                  key === best && !even ? 'text-accent' : ''}`}>
                  {card[key]}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Объяснение: сначала вывод, потом мелкие подробности */}
        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-3">
          <p className="font-display text-lg font-bold leading-snug">
            {even
              ? t.even(card[best])
              : t.verdict(`${t.words[best]} (${card[best]})`, `${t.words[worst]} (${card[worst]})`)}
          </p>
          <p className="text-soft">
            <span style={{ color }} className="font-semibold">{t.tiers[tier]}</span>
            {' '}— {t.tierLine(card.overall)}
          </p>
          <p className="text-sm text-muted">
            {t.tiersAll} {t.tierHint.bronze}, {t.tierHint.silver}, {t.tierHint.gold}.
          </p>
          <p className="text-sm text-muted">{t.note}</p>
        </div>
      </div>
    </Card>
  )
}
