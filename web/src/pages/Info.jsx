import { Card } from '../components/ui'
import { useT } from '../lang'

// Справка для новичков. Тексты — данные, разметка одна на всех.
// Тексты на двух языках: T.ru и T.en с одинаковыми ключами.
// Роли — правила те же, что в internal/stats/roles.go. Меняешь там — поменяй и здесь (в обоих языках).
const T = {
  ru: {
    title: 'Справка',
    intro: 'Что значат цифры на сайте и как понять, хорошо ли играет игрок. Ориентиры примерные — на разных уровнях они разные.',
    basicsTitle: 'Основные показатели',
    example: 'Пример: ',
    levelsTitle: 'Уровни FACEIT',
    levelsIntro: 'Уровень зависит только от ELO. Ниже — минимальный ELO каждого уровня в CS2.',
    level: 'Уровень',
    eloFrom: 'ELO от',
    styleTitle: 'Стиль игры',
    styleIntro: 'Эти показатели FACEIT считает только за всё время — в данных последних матчей их нет.',
    rolesTitle: 'Роли',
    rolesIntro: 'Сайт определяет основную роль игрока по его статистике. Проверяем по порядку: снайпер, энтри, саппорт, иначе — райфлер.',
    howRule: 'Как определяем: ',
    readingTitle: 'Как читать сайт',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — убийства на одну смерть',
        text: 'Сколько врагов игрок убивает, пока умирает сам один раз. Считаем как FACEIT: K/D каждого матча, потом среднее по матчам.',
        example: '20 убийств и 16 смертей за матч — K/D 1.25.',
        scale: 'Меньше 0.9 — чаще умирает, чем убивает · около 1.0 — средне · от 1.2 — сильно',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round — средний урон за раунд',
        text: 'Сколько урона игрок наносит за раунд. Честнее K/D: учитывает и урон без добивания, когда добил кто-то другой.',
        example: '1800 урона за матч из 24 раундов — ADR 75.',
        scale: 'До 65 — мало · 70–80 — средне · от 85 — много',
      },
      {
        term: 'HS%',
        full: 'Headshots — доля убийств в голову',
        text: 'Какая часть убийств сделана выстрелом в голову. Показывает стиль и прицел, но не «лучше/хуже» сама по себе: у снайперов HS% обычно ниже.',
        example: '10 убийств, из них 5 в голову — HS% 50.',
        scale: 'У большинства игроков 40–55%',
      },
      {
        term: 'Винрейт',
        full: 'Win rate — процент побед',
        text: 'Сколько матчей из всех игрок выиграл. При честном подборе соперников он держится около 50%: чем лучше играешь, тем сильнее соперники.',
        example: '11 побед из 20 матчей — винрейт 55%.',
        scale: 'Около 50% — нормально · заметно выше 50% за много матчей — игрок растёт',
      },
      {
        term: 'ELO',
        full: 'Рейтинг игрока на FACEIT',
        text: 'Победа добавляет ELO, поражение отнимает — обычно около 25 за матч. По ELO определяется уровень (1–10) и подбираются соперники.',
        example: '1141 ELO — 5-й уровень. До 6-го нужно 1201.',
        scale: 'В профиле видно, сколько осталось до следующего уровня и какой запас до понижения',
      },
    ],
    style: [
      { term: 'Первым в бой', text: 'В какой доле раундов игрок первым вступает в перестрелку. Высокое значение — игрок открывает раунды.' },
      { term: 'Выигрывает первую дуэль', text: 'Как часто первая перестрелка раунда заканчивается в пользу игрока. Выигранная первая дуэль даёт команде 5 на 4.' },
      { term: 'Убийства с AWP', text: 'Какая доля всех убийств сделана из снайперской винтовки AWP.' },
      { term: 'Флешки срабатывают', text: 'Какая доля брошенных светошумовых гранат ослепила хотя бы одного врага.' },
      { term: 'Урон гранатами', text: 'Сколько урона за раунд игрок наносит гранатами (HE и молотов). Признак игрока, который помогает команде утилити.' },
      { term: 'Клатчи 1 на 1', text: 'Клатч — когда игрок остался последним в команде. Здесь — какую долю ситуаций «один на один» он выиграл.' },
    ],
    roles: [
      {
        name: 'Райфлер',
        what: 'Основа команды: играет с автоматами (AK-47, M4), держит позиции, добивает и выигрывает перестрелки.',
        rule: 'Все, кто не подошёл под другие роли.',
      },
      {
        name: 'Снайпер',
        what: 'Играет с AWP: держит длинные линии и забирает первое убийство издалека.',
        rule: 'Не меньше 35% всех убийств — с AWP.',
      },
      {
        name: 'Энтри',
        what: 'Первым заходит на точку и открывает раунд. Рискует больше всех, зато создаёт команде преимущество.',
        rule: 'Первым в бой не меньше чем в 25% раундов и выигрывает хотя бы половину первых дуэлей.',
      },
      {
        name: 'Саппорт',
        what: 'Помогает команде гранатами: ослепляет врагов, закрывает обзор, наносит урон утилити.',
        rule: 'Не меньше половины флешек срабатывают и от 5 урона гранатами за раунд.',
      },
    ],
    reading: [
      { term: 'Последние матчи и всё время', text: '«Всё время» — вся история игрока, включая старые матчи CS:GO. «Последние матчи» — до 20 последних матчей CS2: это текущая форма. Если игрок давно не играл, сайт предупредит, что форма устарела.' },
      { term: 'Стрелки у цифр', text: 'Сравнивают последние матчи со «всем временем». Бирюзовая стрелка вверх — игрок сейчас играет лучше, чем обычно. У HS% стрелка серая: больше или меньше — не значит лучше.' },
      { term: 'Лучшая и худшая карта', text: 'По винрейту. Карту с 1–2 матчами не называем лучшей: 100% побед за один матч — случайность. Нужно от 3 матчей за последние 10 и от 10 — за всё время.' },
      { term: 'История ELO', text: 'Сайт записывает ELO, когда кто-то открывает профиль, и раз в час — для игроков, за которыми кто-то из вошедших включил «Следить за ELO». График появится, когда ELO изменится.' },
      { term: 'Роль игрока', text: 'Определяется по статистике за всё время по правилам выше. Это подсказка о стиле, а не приговор: многие игроки совмещают роли.' },
    ],
  },
  en: {
    title: 'Guide',
    intro: 'What the numbers on the site mean and how to tell if a player is good. The benchmarks are rough — they differ between levels.',
    basicsTitle: 'Key stats',
    example: 'Example: ',
    levelsTitle: 'FACEIT levels',
    levelsIntro: 'Your level depends only on ELO. Below is the minimum ELO for each CS2 level.',
    level: 'Level',
    eloFrom: 'ELO from',
    styleTitle: 'Playstyle',
    styleIntro: 'FACEIT only provides these stats for all time — they aren\'t in recent match data.',
    rolesTitle: 'Roles',
    rolesIntro: 'The site picks a player\'s main role from their stats. We check in order: sniper, entry, support, otherwise rifler.',
    howRule: 'How we decide: ',
    readingTitle: 'How to read the site',
    basics: [
      {
        term: 'K/D',
        full: 'Kills / Deaths — kills per death',
        text: 'How many enemies a player kills for every time they die. We calculate it like FACEIT does: K/D for each match, then the average across matches.',
        example: '20 kills and 16 deaths in a match — K/D 1.25.',
        scale: 'Below 0.9 — dies more than kills · around 1.0 — average · 1.2+ — strong',
      },
      {
        term: 'ADR',
        full: 'Average Damage per Round',
        text: 'How much damage a player deals per round. Fairer than K/D: it also counts damage when a teammate got the kill.',
        example: '1800 damage in a 24-round match — ADR 75.',
        scale: 'Under 65 — low · 70–80 — average · 85+ — high',
      },
      {
        term: 'HS%',
        full: 'Headshots — share of kills to the head',
        text: 'What share of kills were headshots. Shows playstyle and aim, but isn\'t "better/worse" on its own: snipers usually have a lower HS%.',
        example: '10 kills, 5 of them headshots — HS% 50.',
        scale: 'Most players are at 40–55%',
      },
      {
        term: 'Win rate',
        full: 'Win rate — percentage of matches won',
        text: 'How many of their matches a player has won. With fair matchmaking it stays around 50%: the better you play, the stronger your opponents.',
        example: '11 wins out of 20 matches — 55% win rate.',
        scale: 'Around 50% — normal · well above 50% over many matches — the player is improving',
      },
      {
        term: 'ELO',
        full: 'A player\'s FACEIT rating',
        text: 'A win adds ELO, a loss takes it away — usually about 25 per match. ELO sets your level (1–10) and who you get matched against.',
        example: '1141 ELO — level 5. Level 6 starts at 1201.',
        scale: 'The profile shows how much is left to the next level and your buffer before dropping a level',
      },
    ],
    style: [
      { term: 'Opens the round', text: 'In what share of rounds the player takes the first duel. A high value means the player opens rounds.' },
      { term: 'Wins the opening duel', text: 'How often the round\'s first duel goes the player\'s way. Winning the opening duel gives the team a 5v4.' },
      { term: 'AWP kills', text: 'What share of all kills were made with the AWP sniper rifle.' },
      { term: 'Flashes that land', text: 'What share of thrown flashbangs blinded at least one enemy.' },
      { term: 'Utility damage', text: 'How much damage per round the player deals with grenades (HE and molotovs). A sign of a player who helps the team with utility.' },
      { term: '1v1 clutches', text: 'A clutch is when a player is the last one alive on their team. Here — what share of 1v1 situations they won.' },
    ],
    roles: [
      {
        name: 'Rifler',
        what: 'The backbone of the team: plays rifles (AK-47, M4), holds positions, trades and wins gunfights.',
        rule: 'Everyone who doesn\'t fit the other roles.',
      },
      {
        name: 'Sniper',
        what: 'Plays the AWP: holds long angles and picks up the opening kill from range.',
        rule: 'At least 35% of all kills are with the AWP.',
      },
      {
        name: 'Entry',
        what: 'First onto the site, opens the round. Takes the most risk but creates an advantage for the team.',
        rule: 'Takes the first duel in at least 25% of rounds and wins at least half of opening duels.',
      },
      {
        name: 'Support',
        what: 'Helps the team with utility: blinds enemies, blocks vision, deals grenade damage.',
        rule: 'At least half of flashes land and 5+ utility damage per round.',
      },
    ],
    reading: [
      { term: 'Recent matches and all time', text: '"All time" is the player\'s whole history, including old CS:GO matches. "Recent matches" means up to the last 20 CS2 matches: current form. If the player hasn\'t played for a while, the site will warn that the form is outdated.' },
      { term: 'Arrows next to numbers', text: 'They compare recent matches with "all time". A teal up arrow means the player is doing better than usual right now. For HS% the arrow is grey: higher or lower doesn\'t mean better.' },
      { term: 'Best and worst map', text: 'By win rate. A map with 1–2 matches isn\'t called the best: 100% wins in one match is luck. It takes 3+ matches in the last 10, or 10+ over all time.' },
      { term: 'ELO history', text: 'The site records ELO when someone opens a profile, and every hour for players that a signed-in user is tracking with "Track ELO". The chart appears once the ELO changes.' },
      { term: 'Player role', text: 'Based on all-time stats using the rules above. It\'s a hint about playstyle, not a verdict: many players mix roles.' },
    ],
  },
}

const LEVELS = [[1, 100], [2, 501], [3, 751], [4, 901], [5, 1051], [6, 1201], [7, 1351], [8, 1531], [9, 1751], [10, 2001]]

function Section({ title, intro, children }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-bold">{title}</h2>
        {intro && <p className="text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  )
}

export default function Info() {
  const t = useT(T)
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="max-w-2xl text-muted">
          {t.intro}
        </p>
      </div>

      <Section title={t.basicsTitle}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-4">
          {t.basics.map(b => (
            <Card key={b.term} className="flex flex-col gap-3 p-6">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-display text-2xl font-extrabold text-accent">{b.term}</h3>
                <span className="text-sm text-soft">{b.full}</span>
              </div>
              <p className="text-sm leading-relaxed">{b.text}</p>
              <p className="text-sm text-soft"><span className="text-muted">{t.example}</span>{b.example}</p>
              <p className="mt-auto rounded-xl bg-white/[0.04] px-3 py-2.5 text-sm text-soft">{b.scale}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title={t.levelsTitle} intro={t.levelsIntro}>
        <Card className="overflow-x-auto p-5">
          <table className="w-full min-w-140 border-collapse text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th scope="col" className="px-2 py-2 font-medium">{t.level}</th>
                {LEVELS.map(([lvl]) => (
                  <th key={lvl} scope="col" className="px-2 py-2 text-center font-display text-base font-bold text-white">{lvl}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-white/5">
                <th scope="row" className="px-2 py-3 text-left font-medium text-muted">{t.eloFrom}</th>
                {LEVELS.map(([lvl, elo]) => (
                  <td key={lvl} className="px-2 py-3 text-center tabular-nums">{elo}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </Card>
      </Section>

      <Section title={t.styleTitle} intro={t.styleIntro}>
        <Card className="flex flex-col p-2">
          {t.style.map(s => (
            <div key={s.term} className="flex flex-col gap-1 border-b border-white/5 px-4 py-4 last:border-0 sm:flex-row sm:gap-6">
              <h3 className="flex-none font-semibold sm:w-56">{s.term}</h3>
              <p className="text-sm leading-relaxed text-soft">{s.text}</p>
            </div>
          ))}
        </Card>
      </Section>

      <Section title={t.rolesTitle} intro={t.rolesIntro}>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
          {t.roles.map(r => (
            <Card key={r.name} className="flex flex-col gap-3 p-6">
              <span className="self-start rounded-full border border-accent/35 bg-accent/10 px-3.5 py-1.5 text-sm font-semibold text-accent">
                {r.name}
              </span>
              <p className="text-sm leading-relaxed">{r.what}</p>
              <p className="mt-auto text-sm text-soft"><span className="text-muted">{t.howRule}</span>{r.rule}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title={t.readingTitle}>
        <Card className="flex flex-col p-2">
          {t.reading.map(s => (
            <div key={s.term} className="flex flex-col gap-1 border-b border-white/5 px-4 py-4 last:border-0 sm:flex-row sm:gap-6">
              <h3 className="flex-none font-semibold sm:w-56">{s.term}</h3>
              <p className="text-sm leading-relaxed text-soft">{s.text}</p>
            </div>
          ))}
        </Card>
      </Section>
    </div>
  )
}
