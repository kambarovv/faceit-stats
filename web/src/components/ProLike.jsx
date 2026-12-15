import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { useLang, useT } from '../lang'
import { drawProLikeCard } from '../proLikeCard'
import { playerHref } from '../route'
import { Avatar, Card } from './ui'

// «На какого про ты похож» — раздел профиля. Сравниваем стиль игры (не силу) с аккаунтами из раздела «Про».
// Сервер: GET /api/player/{nick}/pro-like (stats.StyleSimilarity).

const T = {
  ru: {
    title: 'На какого про ты похож',
    loading: 'Сравниваем стиль с про-игроками…',
    error: 'Не удалось загрузить — попробуй позже.',
    notEnough: 'Мало матчей: стиль ещё не сложился. Сыграй хотя бы 20 матчей.',
    none: 'Список про сейчас недоступен — попробуй позже.',
    similar: 'Сравниваем стиль, а не силу: AWP, хедшоты, первые дуэли, флешки и гранаты',
    you: 'Ты',
    image: 'Картинка',
    imageSaved: 'Картинка скачана',
    features: {
      awp: 'Убийства с AWP',
      headshots: 'Хедшоты',
      entry_rate: 'Первым в бой',
      entry_success: 'Выигрывает первую дуэль',
      flash_success: 'Флешки срабатывают',
      utility_damage: 'Урон гранатами за раунд',
    },
  },
  en: {
    title: 'Which pro do you play like',
    loading: 'Comparing your style with pro players…',
    error: "Couldn't load — try again later.",
    notEnough: 'Not enough matches yet: play at least 20 to get a style.',
    none: 'The pro list is unavailable right now — try again later.',
    similar: 'Style, not strength: AWP, headshots, opening duels, flashes and utility',
    you: 'You',
    image: 'Image',
    imageSaved: 'Image saved',
    features: {
      awp: 'AWP kills',
      headshots: 'Headshots',
      entry_rate: 'Opens the round',
      entry_success: 'Wins the opening duel',
      flash_success: 'Flashes that land',
      utility_damage: 'Utility damage per round',
    },
  },
  uz: {
    title: "Qaysi proga o'xshaysan",
    loading: "Uslubing pro o'yinchilar bilan solishtirilmoqda…",
    error: "Yuklab bo'lmadi — keyinroq urinib ko'r.",
    notEnough: "O'yinlar kam: uslub hali shakllanmagan. Kamida 20 ta o'yin o'yna.",
    none: "Pro ro'yxati hozir mavjud emas — keyinroq urinib ko'r.",
    similar: 'Kuch emas, uslub solishtiriladi: AWP, headshotlar, birinchi duellar, fleshlar va granatalar',
    you: 'Sen',
    image: 'Rasm',
    imageSaved: 'Rasm yuklab olindi',
    features: {
      awp: 'AWP bilan killar',
      headshots: 'Headshotlar',
      entry_rate: 'Jangni birinchi boshlaydi',
      entry_success: 'Birinchi duelni yutadi',
      flash_success: 'Fleshlar ishlaydi',
      utility_damage: 'Raund uchun granata zarari',
    },
  },
  uk: {
    title: 'На якого про ти схожий',
    loading: 'Порівнюємо стиль із про-гравцями…',
    error: 'Не вдалося завантажити — спробуй пізніше.',
    notEnough: 'Замало матчів: стиль ще не склався. Зіграй хоча б 20 матчів.',
    none: 'Список про зараз недоступний — спробуй пізніше.',
    similar: 'Порівнюємо стиль, а не силу: AWP, хедшоти, перші дуелі, флешки та гранати',
    you: 'Ти',
    image: 'Картинка',
    imageSaved: 'Картинку завантажено',
    features: {
      awp: 'Вбивства з AWP',
      headshots: 'Хедшоти',
      entry_rate: 'Першим у бій',
      entry_success: 'Виграє першу дуель',
      flash_success: 'Флешки спрацьовують',
      utility_damage: 'Шкода гранатами за раунд',
    },
  },
  pt: {
    title: 'Com qual pro você joga parecido',
    loading: 'Comparando seu estilo com jogadores pro…',
    error: 'Não foi possível carregar — tente mais tarde.',
    notEnough: 'Poucas partidas ainda: jogue pelo menos 20 para definir um estilo.',
    none: 'A lista de pros não está disponível agora — tente mais tarde.',
    similar: 'Estilo, não força: AWP, headshots, primeiros duelos, flashes e utilitárias',
    you: 'Você',
    image: 'Imagem',
    imageSaved: 'Imagem baixada',
    features: {
      awp: 'Kills de AWP',
      headshots: 'Headshots',
      entry_rate: 'Abre o round',
      entry_success: 'Vence o primeiro duelo',
      flash_success: 'Flashes eficazes',
      utility_damage: 'Dano de utilitária por round',
    },
  },
  es: {
    title: '¿A qué pro te pareces?',
    loading: 'Comparando tu estilo con jugadores pro…',
    error: 'No se pudo cargar — inténtalo más tarde.',
    notEnough: 'Aún hay pocas partidas: juega al menos 20 para definir tu estilo.',
    none: 'La lista de pros no está disponible ahora — inténtalo más tarde.',
    similar: 'Estilo, no fuerza: AWP, headshots, primeros duelos, flashes y utilidad',
    you: 'Tú',
    image: 'Imagen',
    imageSaved: 'Imagen descargada',
    features: {
      awp: 'Kills con AWP',
      headshots: 'Headshots',
      entry_rate: 'Abre la ronda',
      entry_success: 'Gana el primer duelo',
      flash_success: 'Flashes efectivas',
      utility_damage: 'Daño de utilidad por ronda',
    },
  },
  de: {
    title: 'Welchem Pro ähnelst du',
    loading: 'Vergleiche deinen Stil mit Profis…',
    error: 'Laden fehlgeschlagen — versuch es später nochmal.',
    notEnough: 'Noch zu wenige Spiele: Spiel mindestens 20, damit ein Stil erkennbar ist.',
    none: 'Die Pro-Liste ist gerade nicht verfügbar — versuch es später nochmal.',
    similar: 'Stil, nicht Stärke: AWP, Headshots, Opening-Duelle, Flashes und Utility',
    you: 'Du',
    image: 'Bild',
    imageSaved: 'Bild heruntergeladen',
    features: {
      awp: 'AWP-Kills',
      headshots: 'Headshots',
      entry_rate: 'Eröffnet die Runde',
      entry_success: 'Gewinnt das Opening-Duell',
      flash_success: 'Erfolgreiche Flashes',
      utility_damage: 'Utility-Schaden pro Runde',
    },
  },
  pl: {
    title: 'Do którego pro jesteś podobny',
    loading: 'Porównujemy twój styl z zawodowcami…',
    error: 'Nie udało się wczytać — spróbuj później.',
    notEnough: 'Za mało meczów: styl jeszcze się nie ukształtował. Zagraj co najmniej 20 meczów.',
    none: 'Lista pro jest teraz niedostępna — spróbuj później.',
    similar: 'Porównujemy styl, nie siłę: AWP, headshoty, pierwsze pojedynki, flashe i granaty',
    you: 'Ty',
    image: 'Obrazek',
    imageSaved: 'Obrazek pobrany',
    features: {
      awp: 'Kille z AWP',
      headshots: 'Headshoty',
      entry_rate: 'Otwiera rundę',
      entry_success: 'Wygrywa pierwszy pojedynek',
      flash_success: 'Skuteczne flashe',
      utility_damage: 'Obrażenia z granatów na rundę',
    },
  },
  tr: {
    title: 'Hangi pro oyuncuya benziyorsun',
    loading: 'Tarzın pro oyuncularla karşılaştırılıyor…',
    error: 'Yüklenemedi — daha sonra tekrar dene.',
    notEnough: 'Henüz yeterli maç yok: tarzının belirlenmesi için en az 20 maç oyna.',
    none: 'Pro listesi şu an kullanılamıyor — daha sonra tekrar dene.',
    similar: 'Güç değil, tarz: AWP, headshot, ilk düellolar, flaşlar ve utility',
    you: 'Sen',
    image: 'Görsel',
    imageSaved: 'Görsel indirildi',
    features: {
      awp: 'AWP killeri',
      headshots: 'Headshot',
      entry_rate: 'Raundu açar',
      entry_success: 'İlk düelloyu kazanır',
      flash_success: 'Başarılı flaşlar',
      utility_damage: 'Raund başına utility hasarı',
    },
  },
}

const FEATURES = ['awp', 'headshots', 'entry_rate', 'entry_success', 'flash_success', 'utility_damage']

// Доли (0.23) показываем процентами, хедшоты уже в процентах, урон гранатами — числом.
function fmt(id, v) {
  if (id === 'headshots') return `${Math.round(v)}%`
  if (id === 'utility_damage') return v.toFixed(1)
  return `${Math.round(v * 100)}%`
}

export default function ProLike({ nick }) {
  const t = useT(T)
  const { lang } = useLang()
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    let alive = true
    getJSON(`/api/player/${encodeURIComponent(nick)}/pro-like`)
      .then(d => alive && setData(d))
      .catch(() => alive && setError(true))
    return () => { alive = false }
  }, [nick])

  async function saveImage() {
    const blob = await drawProLikeCard(data.nickname, data.pros, t)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${data.nickname}-pro-cs2form.png`
    a.click()
    URL.revokeObjectURL(a.href)
    setNote(t.imageSaved)
  }

  let body
  if (error) body = <p className="text-soft">{t.error}</p>
  else if (!data) body = <p className="text-soft">{t.loading}</p>
  else if (!data.enough) body = <p className="text-soft">{t.notEnough}</p>
  else if (data.pros.length === 0) body = <p className="text-soft">{t.none}</p>
  else {
    const [best, ...rest] = data.pros
    body = (
      <>
        <a href={playerHref(best.nickname, lang)}
          className="flex items-center gap-4 rounded-2xl border border-accent/30 bg-accent/5 p-4 hover:bg-accent/10">
          <Avatar src={best.avatar} size={56} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-xl font-extrabold">{best.nickname}</div>
            <div className="text-sm text-soft">{best.team}</div>
          </div>
          <div className="font-display text-4xl font-extrabold text-accent">{best.similarity}%</div>
        </a>

        <table className="mt-5 w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-2 font-medium" />
              <th className="py-2 text-right font-medium">{t.you}</th>
              <th className="py-2 text-right font-medium">{best.nickname}</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map(id => (
              <tr key={id} className="border-t border-white/5">
                <td className="py-2.5 text-soft">{t.features[id]}</td>
                <td className="py-2.5 text-right font-semibold">{fmt(id, data.style[id])}</td>
                <td className="py-2.5 text-right font-semibold">{fmt(id, best.style[id])}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {rest.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-3">
            {rest.map(p => (
              <a key={p.nickname} href={playerHref(p.nickname, lang)}
                className="flex min-h-11 items-center gap-3 rounded-xl border border-white/10 px-3 py-2 hover:bg-white/5">
                <Avatar src={p.avatar} size={32} />
                <span className="font-semibold">{p.nickname}</span>
                <span className="text-sm text-soft">{p.team}</span>
                <span className="font-display font-extrabold text-accent">{p.similarity}%</span>
              </a>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={saveImage}
            className="h-11 rounded-xl border border-white/10 px-4 font-semibold hover:bg-white/5">{t.image}</button>
          {note && <span className="text-sm text-accent" role="status">{note}</span>}
        </div>
      </>
    )
  }

  return (
    <Card className="p-5 sm:p-7">
      <h2 className="font-display text-xl font-bold">{t.title}</h2>
      <p className="mb-4 mt-1 text-sm text-muted">{t.similar}</p>
      {body}
    </Card>
  )
}
