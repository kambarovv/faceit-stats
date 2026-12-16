import { useState } from 'react'
import { getJSON } from '../api'
import { plural } from '../format'
import { enPlural, locale, pl, useLang, useT } from '../lang'
import { Card } from './ui'

const ITEM_WORDS = ['предмет', 'предмета', 'предметов']

const T = {
  ru: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% за ${days} ${pl('ru', days, { one: 'день', few: 'дня', many: 'дней' })}`,
    historyAria: 'График стоимости инвентаря по дням',
    historyNote: 'Стоимость записывается раз в день, пока инвентарь открывают на сайте.',
    title: 'Инвентарь',
    intro: 'Скины из Steam и сколько они стоят.',
    show: 'Показать инвентарь',
    loading: 'Загружаем инвентарь из Steam…',
    total: 'Стоимость',
    items: n => `${n} ${plural(n, ITEM_WORDS)}`,
    showAll: n => `Показать все (${n})`,
    showLess: 'Свернуть',
    noPrice: 'нет цены',
    pricesOff: 'Цены сейчас не загрузились — показываем только предметы.',
    truncated: 'В инвентаре больше 1000 предметов — посчитаны первые 1000.',
    private: 'Инвентарь скрыт в настройках приватности Steam.',
    noSteam: 'К аккаунту FACEIT не привязан Steam.',
    busy: 'Steam просит подождать. Попробуй через минуту.',
    error: 'Не удалось загрузить инвентарь.',
    retry: 'Ещё раз',
    empty: 'В инвентаре CS2 пусто.',
    steam: 'Открыть в Steam',
    note: 'Цены — Skinport, обновляются раз в час. Инвентарь обновляется раз в 6 часов.',
  },
  en: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% in ${days} ${days === 1 ? 'day' : 'days'}`,
    historyAria: 'Inventory value by day',
    historyNote: 'The value is recorded once a day while people open this inventory on the site.',
    title: 'Inventory',
    intro: 'Steam skins and what they are worth.',
    show: 'Show inventory',
    loading: 'Loading the inventory from Steam…',
    total: 'Value',
    items: n => `${n} ${enPlural(n, 'item', 'items')}`,
    showAll: n => `Show all (${n})`,
    showLess: 'Show less',
    noPrice: 'no price',
    pricesOff: "Prices didn't load right now — showing items only.",
    truncated: 'The inventory has more than 1000 items — only the first 1000 are counted.',
    private: 'The inventory is hidden in Steam privacy settings.',
    noSteam: 'No Steam account is linked to this FACEIT account.',
    busy: 'Steam asks us to wait. Try again in a minute.',
    error: "Couldn't load the inventory.",
    retry: 'Try again',
    empty: 'The CS2 inventory is empty.',
    steam: 'Open in Steam',
    note: 'Prices from Skinport, updated hourly. The inventory refreshes every 6 hours.',
  },
  uz: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% ${days} kunda`,
    historyAria: 'Inventar qiymati kunlar bo\'yicha',
    historyNote: "Qiymat kuniga bir marta yoziladi — inventar saytda ochilgan kunlari.",
    title: 'Inventar',
    intro: 'Steam skinlari va ularning narxi.',
    show: "Inventarni ko'rsatish",
    loading: 'Inventar Steam dan yuklanmoqda…',
    total: 'Qiymati',
    items: n => `${n} ta predmet`,
    showAll: n => `Hammasini ko'rsatish (${n})`,
    showLess: "Yig'ish",
    noPrice: "narx yo'q",
    pricesOff: "Narxlar hozir yuklanmadi — faqat predmetlarni ko'rsatyapmiz.",
    truncated: "Inventarda 1000 dan ortiq predmet bor — birinchi 1000 tasi hisoblandi.",
    private: 'Inventar Steam maxfiylik sozlamalarida yashirilgan.',
    noSteam: 'FACEIT akkauntiga Steam ulanmagan.',
    busy: "Steam kutishni so'rayapti. Bir daqiqadan keyin urinib ko'r.",
    error: "Inventarni yuklab bo'lmadi.",
    retry: 'Yana urinish',
    empty: "CS2 inventari bo'sh.",
    steam: 'Steam da ochish',
    note: 'Narxlar — Skinport, har soatda yangilanadi. Inventar har 6 soatda yangilanadi.',
  },
  uk: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% за ${days} ${pl('uk', days, { one: 'день', few: 'дні', many: 'днів', other: 'дня' })}`,
    historyAria: 'Графік вартості інвентарю по днях',
    historyNote: 'Вартість записується раз на день, поки інвентар відкривають на сайті.',
    title: 'Інвентар',
    intro: 'Скіни зі Steam і скільки вони коштують.',
    show: 'Показати інвентар',
    loading: 'Завантажуємо інвентар зі Steam…',
    total: 'Вартість',
    items: n => `${n} ${pl('uk', n, { one: 'предмет', few: 'предмети', many: 'предметів', other: 'предмета' })}`,
    showAll: n => `Показати всі (${n})`,
    showLess: 'Згорнути',
    noPrice: 'немає ціни',
    pricesOff: 'Ціни зараз не завантажилися — показуємо лише предмети.',
    truncated: 'В інвентарі понад 1000 предметів — пораховано перші 1000.',
    private: 'Інвентар приховано в налаштуваннях приватності Steam.',
    noSteam: 'До акаунта FACEIT не прив’язано Steam.',
    busy: 'Steam просить зачекати. Спробуй за хвилину.',
    error: 'Не вдалося завантажити інвентар.',
    retry: 'Ще раз',
    empty: 'Інвентар CS2 порожній.',
    steam: 'Відкрити в Steam',
    note: 'Ціни — Skinport, оновлюються щогодини. Інвентар оновлюється раз на 6 годин.',
  },
  pt: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% em ${days} ${pl('pt', days, { one: 'dia', other: 'dias' })}`,
    historyAria: 'Valor do inventário por dia',
    historyNote: 'O valor é registrado uma vez por dia, enquanto o inventário é aberto no site.',
    title: 'Inventário',
    intro: 'Skins da Steam e quanto elas valem.',
    show: 'Mostrar inventário',
    loading: 'Carregando o inventário da Steam…',
    total: 'Valor',
    items: n => `${n} ${pl('pt', n, { one: 'item', other: 'itens' })}`,
    showAll: n => `Mostrar todos (${n})`,
    showLess: 'Mostrar menos',
    noPrice: 'sem preço',
    pricesOff: 'Os preços não carregaram agora — mostrando só os itens.',
    truncated: 'O inventário tem mais de 1000 itens — só os primeiros 1000 foram contados.',
    private: 'O inventário está oculto nas configurações de privacidade da Steam.',
    noSteam: 'Nenhuma conta Steam vinculada a esta conta FACEIT.',
    busy: 'A Steam pediu para esperar. Tente de novo em um minuto.',
    error: 'Não foi possível carregar o inventário.',
    retry: 'Tentar de novo',
    empty: 'O inventário de CS2 está vazio.',
    steam: 'Abrir na Steam',
    note: 'Preços da Skinport, atualizados a cada hora. O inventário é atualizado a cada 6 horas.',
  },
  es: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% en ${days} ${pl('es', days, { one: 'día', other: 'días' })}`,
    historyAria: 'Valor del inventario por día',
    historyNote: 'El valor se registra una vez al día mientras alguien abre este inventario en el sitio.',
    title: 'Inventario',
    intro: 'Skins de Steam y cuánto valen.',
    show: 'Mostrar inventario',
    loading: 'Cargando el inventario de Steam…',
    total: 'Valor',
    items: n => `${n} ${pl('es', n, { one: 'objeto', other: 'objetos' })}`,
    showAll: n => `Mostrar todos (${n})`,
    showLess: 'Mostrar menos',
    noPrice: 'sin precio',
    pricesOff: 'Los precios no se han cargado ahora — mostramos solo los objetos.',
    truncated: 'El inventario tiene más de 1000 objetos — solo se han contado los primeros 1000.',
    private: 'El inventario está oculto en la configuración de privacidad de Steam.',
    noSteam: 'No hay ninguna cuenta de Steam vinculada a esta cuenta de FACEIT.',
    busy: 'Steam pide esperar. Inténtalo de nuevo en un minuto.',
    error: 'No se pudo cargar el inventario.',
    retry: 'Reintentar',
    empty: 'El inventario de CS2 está vacío.',
    steam: 'Abrir en Steam',
    note: 'Precios de Skinport, actualizados cada hora. El inventario se actualiza cada 6 horas.',
  },
  de: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% in ${days} ${pl('de', days, { one: 'Tag', other: 'Tagen' })}`,
    historyAria: 'Inventarwert nach Tagen',
    historyNote: 'Der Wert wird einmal am Tag gespeichert, solange jemand dieses Inventar auf der Seite öffnet.',
    title: 'Inventar',
    intro: 'Steam-Skins und was sie wert sind.',
    show: 'Inventar anzeigen',
    loading: 'Lade das Inventar von Steam…',
    total: 'Wert',
    items: n => `${n} ${pl('de', n, { one: 'Item', other: 'Items' })}`,
    showAll: n => `Alle anzeigen (${n})`,
    showLess: 'Weniger anzeigen',
    noPrice: 'kein Preis',
    pricesOff: 'Die Preise haben gerade nicht geladen — wir zeigen nur die Items.',
    truncated: 'Das Inventar hat mehr als 1000 Items — nur die ersten 1000 wurden gezählt.',
    private: 'Das Inventar ist in den Steam-Privatsphäre-Einstellungen verborgen.',
    noSteam: 'Mit diesem FACEIT-Account ist kein Steam-Account verknüpft.',
    busy: 'Steam bittet um etwas Geduld. Versuch es in einer Minute nochmal.',
    error: 'Das Inventar konnte nicht geladen werden.',
    retry: 'Nochmal versuchen',
    empty: 'Das CS2-Inventar ist leer.',
    steam: 'In Steam öffnen',
    note: 'Preise von Skinport, stündlich aktualisiert. Das Inventar wird alle 6 Stunden aktualisiert.',
  },
  pl: {
    historyChange: (pct, days) => `${pct > 0 ? '+' : ''}${pct}% w ${days} ${pl('pl', days, { one: 'dzień', few: 'dni', many: 'dni', other: 'dnia' })}`,
    historyAria: 'Wartość ekwipunku w kolejnych dniach',
    historyNote: 'Wartość zapisujemy raz dziennie, dopóki ktoś otwiera ten ekwipunek na stronie.',
    title: 'Ekwipunek',
    intro: 'Skiny ze Steama i ile są warte.',
    show: 'Pokaż ekwipunek',
    loading: 'Wczytuję ekwipunek ze Steama…',
    total: 'Wartość',
    items: n => `${n} ${pl('pl', n, { one: 'przedmiot', few: 'przedmioty', many: 'przedmiotów', other: 'przedmiotu' })}`,
    showAll: n => `Pokaż wszystkie (${n})`,
    showLess: 'Zwiń',
    noPrice: 'brak ceny',
    pricesOff: 'Ceny się teraz nie wczytały — pokazujemy tylko przedmioty.',
    truncated: 'Ekwipunek ma ponad 1000 przedmiotów — policzyliśmy pierwsze 1000.',
    private: 'Ekwipunek jest ukryty w ustawieniach prywatności Steama.',
    noSteam: 'Do konta FACEIT nie jest podpięty Steam.',
    busy: 'Steam prosi o chwilę cierpliwości. Spróbuj za minutę.',
    error: 'Nie udało się wczytać ekwipunku.',
    retry: 'Spróbuj ponownie',
    empty: 'Ekwipunek CS2 jest pusty.',
    steam: 'Otwórz w Steam',
    note: 'Ceny ze Skinport, aktualizowane co godzinę. Ekwipunek odświeża się co 6 godzin.',
  },
  tr: {
    historyChange: (pct, days) => `${days} günde ${pct > 0 ? '+' : pct < 0 ? '-' : ''}%${Math.abs(pct)}`,
    historyAria: 'Günlere göre envanter değeri',
    historyNote: 'Değer, envanter sitede açıldığı sürece günde bir kez kaydedilir.',
    title: 'Envanter',
    intro: "Steam skinleri ve ne kadar ettikleri.",
    show: 'Envanteri göster',
    loading: "Envanter Steam'den yükleniyor…",
    total: 'Değer',
    items: n => `${n} eşya`,
    showAll: n => `Tümünü göster (${n})`,
    showLess: 'Daha az göster',
    noPrice: 'fiyat yok',
    pricesOff: 'Fiyatlar şu an yüklenemedi — sadece eşyalar gösteriliyor.',
    truncated: "Envanterde 1000'den fazla eşya var — sadece ilk 1000 tanesi sayıldı.",
    private: 'Envanter Steam gizlilik ayarlarında gizlenmiş.',
    noSteam: 'Bu FACEIT hesabına bağlı bir Steam hesabı yok.',
    busy: 'Steam beklememizi istiyor. Bir dakika sonra tekrar dene.',
    error: 'Envanter yüklenemedi.',
    retry: 'Tekrar dene',
    empty: 'CS2 envanteri boş.',
    steam: "Steam'de aç",
    note: 'Fiyatlar Skinport’tan, saatte bir güncellenir. Envanter 6 saatte bir yenilenir.',
  },
}

// Сколько предметов показываем сразу (самые дорогие).
const TOP = 12

// График стоимости по дням (история из нашей базы). Меньше двух точек — нечего рисовать.
function ValueHistory({ points, t }) {
  if (points.length < 2) return <p className="text-xs text-muted">{t.historyNote}</p>
  const w = 640, h = 120, pad = 8
  const values = points.map(p => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const xy = values.map((v, i) => [
    pad + (i * (w - 2 * pad)) / (values.length - 1),
    pad + (1 - (v - min) / span) * (h - 2 * pad),
  ])
  const first = values[0]
  const last = values[values.length - 1]
  const pct = first > 0 ? Math.round(((last - first) / first) * 100) : 0
  const days = Math.round((new Date(points[points.length - 1].day) - new Date(points[0].day)) / 86400_000)
  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="120" preserveAspectRatio="none" role="img" aria-label={t.historyAria}>
        <polyline points={xy.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="var(--color-accent)"
          strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className={`text-sm font-semibold ${pct < 0 ? 'text-loss' : 'text-accent'}`}>{t.historyChange(pct, days)}</span>
    </div>
  )
}

function money(value, lang) {
  return new Intl.NumberFormat(locale(lang), { style: 'currency', currency: 'USD', maximumFractionDigits: value >= 100 ? 0 : 2 }).format(value)
}

function ItemTile({ item }) {
  const t = useT(T)
  const { lang } = useLang()
  // Цвет редкости — полоска снизу; сервер пропускает только hex, так что в стиль его ставить безопасно.
  const color = item.color ? `#${item.color}` : 'rgba(255,255,255,0.1)'
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-2xl bg-white/[0.03] p-3" style={{ boxShadow: `inset 0 -3px 0 ${color}` }}>
      <div className="flex h-20 items-center justify-center">
        {item.icon
          ? <img src={item.icon} alt="" loading="lazy" width={96} height={72} className="max-h-20 object-contain" />
          : <div className="h-14 w-14 rounded-xl bg-white/5" />}
      </div>
      <p className="line-clamp-2 h-8 text-xs leading-4 text-soft" title={item.name}>
        {item.count > 1 && <span className="font-semibold text-white">{item.count}× </span>}
        {item.name}
      </p>
      <p className="text-sm font-semibold tabular-nums">
        {item.price > 0 ? money(item.price, lang) : <span className="font-normal text-muted">{t.noPrice}</span>}
      </p>
    </li>
  )
}

// Инвентарь CS2 в профиле. Грузим только по кнопке: у Steam жёсткий лимит запросов,
// и тратить его на каждого, кто просто открыл профиль, незачем.
export default function Inventory({ nickname }) {
  const t = useT(T)
  const { lang } = useLang()
  const [state, setState] = useState('idle') // idle | loading | ready | busy | error
  const [data, setData] = useState(null)
  const [all, setAll] = useState(false)

  function load() {
    setState('loading')
    getJSON(`/api/player/${encodeURIComponent(nickname)}/inventory`)
      .then(d => { setData(d); setState('ready') })
      .catch(err => setState(err?.status === 503 ? 'busy' : 'error'))
  }

  let body
  if (state === 'idle') {
    body = (
      <button type="button" onClick={load}
        className="min-h-11 self-start rounded-xl bg-accent px-5 font-semibold text-ink hover:brightness-110">
        {t.show}
      </button>
    )
  } else if (state === 'loading') {
    body = <p className="text-sm text-muted">{t.loading}</p>
  } else if (state === 'busy' || state === 'error') {
    body = (
      <div className="flex flex-wrap items-center gap-4">
        <p className="text-sm text-soft">{state === 'busy' ? t.busy : t.error}</p>
        <button type="button" onClick={load}
          className="min-h-11 rounded-xl border border-white/10 px-4 text-sm font-semibold hover:border-accent hover:text-accent">
          {t.retry}
        </button>
      </div>
    )
  } else if (data.status === 'private' || data.status === 'no_steam') {
    body = <p className="text-sm text-soft">{data.status === 'private' ? t.private : t.noSteam}</p>
  } else if (data.items.length === 0) {
    body = <p className="text-sm text-soft">{t.empty}</p>
  } else {
    const items = all ? data.items : data.items.slice(0, TOP)
    body = (
      <>
        {/* Сначала главное — сколько стоит весь инвентарь */}
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-accent/[0.06] px-5 py-4">
          <div>
            <p className="text-sm text-soft">{t.total}</p>
            <p className="font-display text-3xl font-bold text-accent tabular-nums">
              {data.priced ? money(data.total, lang) : '—'}
            </p>
          </div>
          <p className="text-soft">{t.items(data.count)}</p>
        </div>
        {data.priced && <ValueHistory points={data.history ?? []} t={t} />}
        {!data.priced && <p className="text-sm text-muted">{t.pricesOff}</p>}
        {data.truncated && <p className="text-sm text-muted">{t.truncated}</p>}

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {items.map(item => <ItemTile key={item.name} item={item} />)}
        </ul>

        <div className="flex flex-wrap items-center gap-4">
          {data.items.length > TOP && (
            <button type="button" onClick={() => setAll(v => !v)}
              className="min-h-11 rounded-xl border border-white/10 px-4 text-sm font-semibold hover:border-accent hover:text-accent">
              {all ? t.showLess : t.showAll(data.items.length)}
            </button>
          )}
          {data.steam_url && (
            <a href={data.steam_url} target="_blank" rel="noopener noreferrer"
              className="flex min-h-11 items-center text-sm text-soft hover:text-accent">
              {t.steam}
            </a>
          )}
        </div>
      </>
    )
  }

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-bold">{t.title}</h2>
        {state === 'idle' && <p className="text-sm text-muted">{t.intro}</p>}
      </div>
      {body}
      {state === 'ready' && data.status === 'ok' && <p className="text-xs text-muted">{t.note}</p>}
    </Card>
  )
}
