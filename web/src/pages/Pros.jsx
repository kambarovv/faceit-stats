import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { useT } from '../lang'
import { Avatar, Card } from '../components/ui'
import { compareHref, playerHref } from '../route'
import { useAuth } from '../useAuth'

// Про-команды и FACEIT-аккаунты их игроков. Список команд — internal/handlers/pros.json,
// показываем только подтверждённые аккаунты (галочка FACEIT).
const T = {
  ru: {
    title: 'Про-игроки на FACEIT',
    subtitle: 'Топовые команды CS2 и FACEIT-аккаунты их игроков',
    loading: 'Загрузка…',
    empty: 'Не удалось загрузить список. Попробуй чуть позже.',
    verdict: (team, elo) => `Самый высокий средний ELO — у ${team}: ${elo}`,
    avg: 'средний ELO',
    level: n => `${n} ур.`,
    partial: (n, total) => `Найдено аккаунтов: ${n} из ${total} — средний ELO по ним`,
    compare: nick => `Сравнить себя с ${nick}`,
    note: 'Показываем только подтверждённые аккаунты FACEIT. Составы команд меняются — список обновляем вручную.',
  },
  en: {
    title: 'Pro players on FACEIT',
    subtitle: 'Top CS2 teams and their players’ FACEIT accounts',
    loading: 'Loading…',
    empty: 'Couldn’t load the list. Try again a bit later.',
    verdict: (team, elo) => `Highest average ELO: ${team}, ${elo}`,
    avg: 'average ELO',
    level: n => `lvl ${n}`,
    partial: (n, total) => `${n} of ${total} accounts found — average is over them`,
    compare: nick => `Compare yourself with ${nick}`,
    note: 'Only verified FACEIT accounts are shown. Rosters change — the list is updated by hand.',
  },
  uz: {
    title: "FACEIT'dagi pro o'yinchilar",
    subtitle: "Eng kuchli CS2 jamoalari va ularning o'yinchilari FACEIT akkauntlari",
    loading: 'Yuklanmoqda…',
    empty: "Ro'yxatni yuklab bo'lmadi. Birozdan keyin urinib ko'r.",
    verdict: (team, elo) => `Eng yuqori o'rtacha ELO — ${team}: ${elo}`,
    avg: "o'rtacha ELO",
    level: n => `${n}-daraja`,
    partial: (n, total) => `Topilgan akkauntlar: ${n} / ${total} — o'rtacha ELO shular bo'yicha`,
    compare: nick => `O'zingni ${nick} bilan solishtir`,
    note: "Faqat tasdiqlangan FACEIT akkauntlari ko'rsatiladi. Jamoa tarkiblari o'zgaradi — ro'yxatni qo'lda yangilaymiz.",
  },
  uk: {
    title: 'Про-гравці на FACEIT',
    subtitle: 'Топові команди CS2 і FACEIT-акаунти їхніх гравців',
    loading: 'Завантаження…',
    empty: 'Не вдалося завантажити список. Спробуй трохи пізніше.',
    verdict: (team, elo) => `Найвищий середній ELO — у ${team}: ${elo}`,
    avg: 'середній ELO',
    level: n => `${n} рів.`,
    partial: (n, total) => `Знайдено акаунтів: ${n} з ${total} — середній ELO за ними`,
    compare: nick => `Порівняти себе з ${nick}`,
    note: 'Показуємо лише підтверджені акаунти FACEIT. Склади команд змінюються — список оновлюємо вручну.',
  },
  pt: {
    title: 'Jogadores pro na FACEIT',
    subtitle: 'Os melhores times de CS2 e as contas FACEIT dos seus jogadores',
    loading: 'Carregando…',
    empty: 'Não foi possível carregar a lista. Tente de novo daqui a pouco.',
    verdict: (team, elo) => `Maior ELO médio: ${team}, ${elo}`,
    avg: 'ELO médio',
    level: n => `nível ${n}`,
    partial: (n, total) => `${n} de ${total} contas encontradas — a média é sobre elas`,
    compare: nick => `Comparar você com ${nick}`,
    note: 'Só mostramos contas verificadas da FACEIT. Os elencos mudam — a lista é atualizada à mão.',
  },
  es: {
    title: 'Jugadores pro en FACEIT',
    subtitle: 'Los mejores equipos de CS2 y las cuentas de FACEIT de sus jugadores',
    loading: 'Cargando…',
    empty: 'No se pudo cargar la lista. Inténtalo de nuevo en un rato.',
    verdict: (team, elo) => `ELO medio más alto: ${team}, ${elo}`,
    avg: 'ELO medio',
    level: n => `nivel ${n}`,
    partial: (n, total) => `${n} de ${total} cuentas encontradas — la media es sobre ellas`,
    compare: nick => `Compararte con ${nick}`,
    note: 'Solo mostramos cuentas verificadas de FACEIT. Las plantillas cambian — la lista se actualiza a mano.',
  },
  de: {
    title: 'Pro-Spieler auf FACEIT',
    subtitle: 'Top-CS2-Teams und die FACEIT-Accounts ihrer Spieler',
    loading: 'Lädt…',
    empty: 'Die Liste konnte nicht geladen werden. Versuch es gleich nochmal.',
    verdict: (team, elo) => `Höchstes Durchschnitts-ELO: ${team}, ${elo}`,
    avg: 'Durchschnitts-ELO',
    level: n => `Lvl ${n}`,
    partial: (n, total) => `${n} von ${total} Accounts gefunden — der Durchschnitt bezieht sich auf sie`,
    compare: nick => `Dich mit ${nick} vergleichen`,
    note: 'Wir zeigen nur verifizierte FACEIT-Accounts. Lineups ändern sich — die Liste wird von Hand gepflegt.',
  },
  pl: {
    title: 'Pro gracze na FACEIT',
    subtitle: 'Topowe drużyny CS2 i konta FACEIT ich graczy',
    loading: 'Ładowanie…',
    empty: 'Nie udało się wczytać listy. Spróbuj za chwilę.',
    verdict: (team, elo) => `Najwyższe średnie ELO: ${team}, ${elo}`,
    avg: 'średnie ELO',
    level: n => `poz. ${n}`,
    partial: (n, total) => `Znaleziono kont: ${n} z ${total} — średnia z nich`,
    compare: nick => `Porównaj się z ${nick}`,
    note: 'Pokazujemy tylko zweryfikowane konta FACEIT. Składy się zmieniają — listę aktualizujemy ręcznie.',
  },
  tr: {
    title: "FACEIT'teki pro oyuncular",
    subtitle: 'En iyi CS2 takımları ve oyuncularının FACEIT hesapları',
    loading: 'Yükleniyor…',
    empty: 'Liste yüklenemedi. Biraz sonra tekrar dene.',
    verdict: (team, elo) => `En yüksek ortalama ELO: ${team}, ${elo}`,
    avg: 'ortalama ELO',
    level: n => `Svy ${n}`,
    partial: (n, total) => `${total} hesaptan ${n} tanesi bulundu — ortalama bunlara göre`,
    compare: nick => `Kendini ${nick} ile karşılaştır`,
    note: 'Sadece doğrulanmış FACEIT hesapları gösterilir. Kadrolar değişir — liste elle güncellenir.',
  },
}

export default function Pros() {
  const t = useT(T)
  const { me } = useAuth()
  const myNick = me?.faceit_nickname || ''
  const [teams, setTeams] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getJSON('/api/pros').then(d => setTeams(d.teams ?? [])).catch(e => setError(e.message))
  }, [])

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.subtitle}</p>
      </div>

      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}
      {!teams && !error && <Card className="px-6 py-10 text-center text-muted">{t.loading}</Card>}
      {teams?.length === 0 && <Card className="px-6 py-5 text-soft">{t.empty}</Card>}

      {teams?.length > 0 && (
        <>
          {/* Вывод сверху: команды уже отсортированы сервером по среднему ELO. */}
          <Card className="px-5 sm:px-7 py-6">
            <p className="font-display text-lg font-bold">{t.verdict(teams[0].team, teams[0].avg_elo)}</p>
          </Card>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(19rem,100%),1fr))] gap-4">
            {teams.map(team => (
              <Card key={team.team} className="flex flex-col gap-3 p-6">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-display text-xl font-extrabold">{team.team}</h2>
                  <span className="text-sm text-muted">
                    {t.avg} <span className="font-semibold tabular-nums text-white">{team.avg_elo}</span>
                  </span>
                </div>
                <ul className="flex flex-col">
                  {team.players.map(p => (
                    <li key={p.nickname} className="flex items-center gap-3 border-t border-white/5 py-1.5">
                      <Avatar src={p.avatar} size={32} />
                      <a href={playerHref(p.nickname)}
                        className="flex h-11 min-w-0 flex-1 items-center truncate font-semibold hover:text-accent">
                        {p.nickname}
                      </a>
                      {p.country && (
                        <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-xs font-semibold uppercase text-soft">
                          {p.country}
                        </span>
                      )}
                      <span className="w-12 text-right text-xs text-muted">{t.level(p.level)}</span>
                      <span className="w-12 text-right font-display font-bold tabular-nums">{p.elo}</span>
                      {myNick && (
                        <a href={compareHref(myNick, p.nickname)} aria-label={t.compare(p.nickname)} title={t.compare(p.nickname)}
                          className="inline-flex h-11 w-9 flex-none items-center justify-center text-muted hover:text-accent">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M7 4L3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />
                          </svg>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
                {team.players.length < team.roster && (
                  <p className="text-xs text-muted">{t.partial(team.players.length, team.roster)}</p>
                )}
              </Card>
            ))}
          </div>

          <p className="text-sm text-muted">{t.note}</p>
        </>
      )}
    </div>
  )
}
