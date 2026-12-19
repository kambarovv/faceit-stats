import { useLang, useT } from '../lang'
import { pageHref, playerHref, wrappedHref } from '../route'
import { useAuth } from '../useAuth'
import { Avatar, Card } from './ui'

// Главная (профиль без ника): что это за сайт, примеры игроков и что тут можно сделать.
// Вошедшему с ником — сразу ссылки на свой профиль.

const YEAR = new Date().getFullYear()
// «Итоги года» показываем в декабре и январе — остальное время баннер был бы не к месту.
const WRAPPED_SEASON = [11, 0].includes(new Date().getMonth())

// Примеры — известные игроки с проверенными аккаунтами FACEIT (они же есть в «Про»).
const EXAMPLES = ['donk666', 'm0NESY', 'ZywOo']

const T = {
  en: {
    title: 'Your FACEIT CS2 stats — clear and honest',
    subtitle: 'Your role, form and progress, and a fair comparison with friends that accounts for opponent level.',
    try: 'Try:',
    features: [
      ['Role and style', 'Rifler, sniper, entry or support — from your matches. Plus which pro you play like.'],
      ['Progress', 'A calendar of your games, you now vs a few months ago, and an ELO goal.'],
      ['Fair comparison', 'Players from different levels compared in the same lobby — 1v1 and 5v5.'],
      ['Friends', 'Your squad ranked by role, and a notification when a friend passes you.'],
    ],
    wrapped: `${YEAR} Wrapped`,
    wrappedText: 'Your year on FACEIT in a few cards — ready to share.',
    welcome: nick => `Welcome back, ${nick}`,
    myProfile: 'My profile', myProgress: 'Progress', friends: 'Friends', compare: 'Compare',
    noNick: 'Add your FACEIT nickname in settings, and this page will open with your stats.',
    settings: 'Open settings',
  },
  ru: {
    title: 'Статистика FACEIT CS2 — понятно и честно',
    subtitle: 'Твоя роль, форма и прогресс, и честное сравнение с друзьями с учётом уровня соперников.',
    try: 'Попробуй:',
    features: [
      ['Роль и стиль', 'Райфлер, снайпер, энтри или саппорт — по твоим матчам. И на какого про ты похож.'],
      ['Прогресс', 'Календарь игр, ты сейчас и несколько месяцев назад, цель по ELO.'],
      ['Честное сравнение', 'Игроков разных уровней сравниваем в одном лобби — 1 на 1 и 5 на 5.'],
      ['Друзья', 'Рейтинг компании по ролям и уведомление, когда друг тебя обогнал.'],
    ],
    wrapped: `Итоги ${YEAR}`,
    wrappedText: 'Твой год на FACEIT в нескольких карточках — можно сразу поделиться.',
    welcome: nick => `С возвращением, ${nick}`,
    myProfile: 'Мой профиль', myProgress: 'Прогресс', friends: 'Друзья', compare: 'Сравнить',
    noNick: 'Укажи свой ник FACEIT в настройках — и эта страница будет открываться с твоей статистикой.',
    settings: 'Открыть настройки',
  },
  uz: {
    title: "FACEIT CS2 statistikasi — tushunarli va adolatli",
    subtitle: "Roling, formang va rivojlanishing, hamda raqiblar darajasini hisobga olgan holda do'stlar bilan adolatli taqqoslash.",
    try: "Sinab ko'r:",
    features: [
      ['Rol va uslub', "Rifler, snayper, entry yoki support — o'yinlaringga qarab. Va qaysi proga o'xshashing."],
      ['Rivojlanish', "O'yinlar taqvimi, hozirgi sen va bir necha oy oldingi sen, ELO maqsadi."],
      ['Adolatli taqqoslash', "Turli darajadagi o'yinchilarni bitta lobbida solishtiramiz — 1 ga 1 va 5 ga 5."],
      ["Do'stlar", "Jamoa reytingi rollar bo'yicha va do'sting sendan o'tib ketganda bildirishnoma."],
    ],
    wrapped: `${YEAR} yakuni`,
    wrappedText: "FACEIT'dagi yiling bir necha kartada — darhol ulashish mumkin.",
    welcome: nick => `Xush kelibsan, ${nick}`,
    myProfile: 'Mening profilim', myProgress: 'Rivojlanish', friends: "Do'stlar", compare: 'Taqqoslash',
    noNick: "Sozlamalarda FACEIT nikingni kiriting — bu sahifa sening statistikang bilan ochiladi.",
    settings: 'Sozlamalarni ochish',
  },
  uk: {
    title: 'Статистика FACEIT CS2 — зрозуміло і чесно',
    subtitle: 'Твоя роль, форма і прогрес, і чесне порівняння з друзями з урахуванням рівня суперників.',
    try: 'Спробуй:',
    features: [
      ['Роль і стиль', 'Райфлер, снайпер, ентрі чи сапорт — за твоїми матчами. І на якого про ти схожий.'],
      ['Прогрес', 'Календар ігор, ти зараз і кілька місяців тому, ціль по ELO.'],
      ['Чесне порівняння', 'Гравців різних рівнів порівнюємо в одному лобі — 1 на 1 і 5 на 5.'],
      ['Друзі', 'Рейтинг компанії за ролями і сповіщення, коли друг тебе обігнав.'],
    ],
    wrapped: `Підсумки ${YEAR}`,
    wrappedText: 'Твій рік на FACEIT у кількох картках — можна одразу поділитися.',
    welcome: nick => `З поверненням, ${nick}`,
    myProfile: 'Мій профіль', myProgress: 'Прогрес', friends: 'Друзі', compare: 'Порівняти',
    noNick: 'Вкажи свій нік FACEIT у налаштуваннях — і ця сторінка відкриватиметься з твоєю статистикою.',
    settings: 'Відкрити налаштування',
  },
  pt: {
    title: 'Suas estatísticas FACEIT CS2 — claras e justas',
    subtitle: 'Sua função, forma e progresso, e uma comparação justa com amigos que considera o nível dos adversários.',
    try: 'Experimente:',
    features: [
      ['Função e estilo', 'Rifler, sniper, entry ou suporte — pelas suas partidas. E com qual pro você joga parecido.'],
      ['Progresso', 'Um calendário dos seus jogos, você agora vs alguns meses atrás, e uma meta de ELO.'],
      ['Comparação justa', 'Jogadores de níveis diferentes comparados no mesmo lobby — 1v1 e 5v5.'],
      ['Amigos', 'Ranking do seu time por função e um aviso quando um amigo passar você.'],
    ],
    wrapped: `Resumo ${YEAR}`,
    wrappedText: 'Seu ano na FACEIT em alguns cards — pronto para compartilhar.',
    welcome: nick => `Bem-vindo de volta, ${nick}`,
    myProfile: 'Meu perfil', myProgress: 'Progresso', friends: 'Amigos', compare: 'Comparar',
    noNick: 'Adicione seu nick da FACEIT nas configurações, e esta página abrirá com suas estatísticas.',
    settings: 'Abrir configurações',
  },
  es: {
    title: 'Tus estadísticas de FACEIT CS2 — claras y justas',
    subtitle: 'Tu rol, forma y progreso, y una comparación justa con amigos que tiene en cuenta el nivel de los rivales.',
    try: 'Prueba:',
    features: [
      ['Rol y estilo', 'Rifler, francotirador, entry o support — según tus partidas. Y a qué pro te pareces.'],
      ['Progreso', 'Un calendario de tus partidas, tú ahora vs hace unos meses, y una meta de ELO.'],
      ['Comparación justa', 'Jugadores de distintos niveles comparados en el mismo lobby — 1v1 y 5v5.'],
      ['Amigos', 'Ranking de tu grupo por rol y un aviso cuando un amigo te supera.'],
    ],
    wrapped: `Resumen ${YEAR}`,
    wrappedText: 'Tu año en FACEIT en unas pocas tarjetas — listo para compartir.',
    welcome: nick => `Bienvenido de nuevo, ${nick}`,
    myProfile: 'Mi perfil', myProgress: 'Progreso', friends: 'Amigos', compare: 'Comparar',
    noNick: 'Añade tu nick de FACEIT en ajustes y esta página se abrirá con tus estadísticas.',
    settings: 'Abrir ajustes',
  },
  de: {
    title: 'Deine FACEIT-CS2-Stats — klar und fair',
    subtitle: 'Deine Rolle, Form und Fortschritt, und ein fairer Vergleich mit Freunden, der das Gegnerniveau berücksichtigt.',
    try: 'Probier:',
    features: [
      ['Rolle und Stil', 'Rifler, Sniper, Entry oder Support — aus deinen Matches. Plus: welchem Pro du ähnelst.'],
      ['Fortschritt', 'Ein Kalender deiner Matches, du jetzt vs vor ein paar Monaten, und ein ELO-Ziel.'],
      ['Fairer Vergleich', 'Spieler verschiedener Level in derselben Lobby verglichen — 1v1 und 5v5.'],
      ['Freunde', 'Rangliste deines Teams nach Rollen und eine Benachrichtigung, wenn dich ein Freund überholt.'],
    ],
    wrapped: `Rückblick ${YEAR}`,
    wrappedText: 'Dein Jahr auf FACEIT in ein paar Karten — bereit zum Teilen.',
    welcome: nick => `Willkommen zurück, ${nick}`,
    myProfile: 'Mein Profil', myProgress: 'Fortschritt', friends: 'Freunde', compare: 'Vergleichen',
    noNick: 'Trag deinen FACEIT-Nickname in den Einstellungen ein, dann öffnet sich diese Seite mit deinen Stats.',
    settings: 'Einstellungen öffnen',
  },
  pl: {
    title: 'Twoje staty FACEIT CS2 — jasno i uczciwie',
    subtitle: 'Twoja rola, forma i postępy oraz uczciwe porównanie ze znajomymi, uwzględniające poziom rywali.',
    try: 'Sprawdź:',
    features: [
      ['Rola i styl', 'Rifler, snajper, entry czy support — na podstawie twoich meczów. I do którego pro jesteś podobny.'],
      ['Postępy', 'Kalendarz gier, ty teraz vs kilka miesięcy temu i cel ELO.'],
      ['Uczciwe porównanie', 'Gracze z różnych poziomów porównani w tym samym lobby — 1v1 i 5v5.'],
      ['Znajomi', 'Ranking ekipy według ról i powiadomienie, gdy znajomy cię wyprzedzi.'],
    ],
    wrapped: `Wrapped ${YEAR}`,
    wrappedText: 'Twój rok na FACEIT w kilku kartach — gotowy do udostępnienia.',
    welcome: nick => `Witaj ponownie, ${nick}`,
    myProfile: 'Mój profil', myProgress: 'Postępy', friends: 'Znajomi', compare: 'Porównaj',
    noNick: 'Dodaj swój nick FACEIT w ustawieniach, a ta strona otworzy się z twoimi statystykami.',
    settings: 'Otwórz ustawienia',
  },
  tr: {
    title: 'FACEIT CS2 istatistiklerin — net ve adil',
    subtitle: 'Rolün, formun ve gelişimin; rakip seviyesini hesaba katan adil bir arkadaş karşılaştırması.',
    try: 'Dene:',
    features: [
      ['Rol ve stil', 'Rifler, sniper, entry ya da support — maçlarına göre. Ve hangi profesyonele benzediğin.'],
      ['Gelişim', 'Maç takvimin, şimdiki sen ve birkaç ay önceki sen, ELO hedefi.'],
      ['Adil karşılaştırma', 'Farklı seviyedeki oyuncular aynı lobide karşılaştırılır — 1v1 ve 5v5.'],
      ['Arkadaşlar', 'Ekibinin rollere göre sıralaması ve bir arkadaşın seni geçtiğinde bildirim.'],
    ],
    wrapped: `${YEAR} Özeti`,
    wrappedText: "FACEIT'teki yılın birkaç kartta — paylaşmaya hazır.",
    welcome: nick => `Tekrar hoş geldin, ${nick}`,
    myProfile: 'Profilim', myProgress: 'Gelişim', friends: 'Arkadaşlar', compare: 'Karşılaştır',
    noNick: 'Ayarlardan FACEIT nickini ekle, bu sayfa senin istatistiklerinle açılsın.',
    settings: 'Ayarları aç',
  },
}

// Иконки карточек (SVG, как везде на сайте).
const ICONS = [
  <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>, // роль
  <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />, // прогресс
  <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />, // сравнение
  <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>, // друзья
]

// Заголовок — над поиском.
export function HomeHero() {
  const t = useT(T)
  return (
    <div className="flex flex-col gap-3">
      <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{t.title}</h1>
      <p className="max-w-2xl text-soft sm:text-lg">{t.subtitle}</p>
    </div>
  )
}

// Всё остальное — под поиском.
export function HomeBody() {
  const t = useT(T)
  const { lang } = useLang()
  const { token, me } = useAuth()
  const myNick = me?.faceit_nickname || ''
  const example = EXAMPLES[0]
  // Куда ведёт каждая карточка: раздел профиля (свой — если вошёл с ником, иначе пример) или страница.
  const who = myNick || example
  const links = [
    `${playerHref(who, lang)}?tab=style`,
    `${playerHref(who, lang)}?tab=progress`,
    pageHref('compare', lang),
    pageHref('friends', lang),
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>{t.try}</span>
        {EXAMPLES.map(n => (
          <a key={n} href={playerHref(n, lang)}
            className="inline-flex h-11 items-center rounded-xl border border-white/10 px-3.5 font-semibold text-soft hover:border-accent/40 hover:text-accent">
            {n}
          </a>
        ))}
      </div>

      {token && myNick && (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar src={me.avatar} size={56} />
            <p className="min-w-0 truncate font-display text-xl font-bold">{t.welcome(myNick)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={playerHref(myNick, lang)}
              className="inline-flex h-11 items-center rounded-xl bg-accent px-4 text-sm font-semibold text-[#06110E]">{t.myProfile}</a>
            <a href={`${playerHref(myNick, lang)}?tab=progress`}
              className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-soft hover:text-white">{t.myProgress}</a>
            <a href={pageHref('friends', lang)}
              className="inline-flex h-11 items-center rounded-xl border border-white/10 px-4 text-sm font-semibold text-soft hover:text-white">{t.friends}</a>
          </div>
        </Card>
      )}
      {token && me && !myNick && (
        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <p className="text-soft">{t.noNick}</p>
          <a href={pageHref('settings', lang)}
            className="inline-flex h-11 flex-none items-center self-start rounded-xl bg-accent px-4 text-sm font-semibold text-[#06110E] sm:self-auto">{t.settings}</a>
        </Card>
      )}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-4">
        {t.features.map(([title, text], i) => (
          <a key={title} href={links[i]} className="group">
            <Card className="flex h-full flex-col gap-3 p-5 transition-colors group-hover:border-accent/40 sm:p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[i]}</svg>
              </span>
              <h2 className="font-display text-lg font-bold group-hover:text-accent">{title}</h2>
              <p className="text-sm text-soft">{text}</p>
            </Card>
          </a>
        ))}
      </div>

      {WRAPPED_SEASON && (
        <a href={myNick ? wrappedHref(myNick, lang) : pageHref('wrapped', lang)} className="group">
          <Card className="flex flex-col gap-1 border-accent/25 bg-accent/[0.06] p-5 transition-colors group-hover:border-accent/50 sm:p-7">
            <span className="font-display text-xl font-bold text-accent">{t.wrapped}</span>
            <span className="text-sm text-soft">{t.wrappedText}</span>
          </Card>
        </a>
      )}
    </div>
  )
}
