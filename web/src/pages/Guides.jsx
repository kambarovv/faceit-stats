import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { useLang, useT } from '../lang'
import { withLang } from '../route'
import { Card } from '../components/ui'

// Статьи пишутся в internal/web/guides/*.html и приходят с сервера (/api/guides).
// Пока они только на русском.
const T = {
  ru: {
    title: 'Статьи о FACEIT и CS2',
    intro: 'Разборы для тех, кто хочет понимать свою статистику и расти.',
    loading: 'Загрузка…',
    notFound: 'Статья не найдена.',
    back: 'Все статьи',
    ruOnly: '',
    ruOnlyArticle: '',
  },
  en: {
    title: 'FACEIT and CS2 guides',
    intro: 'Breakdowns for players who want to understand their stats and improve.',
    loading: 'Loading…',
    notFound: 'Guide not found.',
    back: 'All guides',
    ruOnly: 'Guides are available in Russian for now.',
    ruOnlyArticle: 'This guide is in Russian for now — your browser can translate the page.',
  },
  uz: {
    title: 'FACEIT va CS2 haqida maqolalar',
    intro: "Statistikasini tushunib, o'sishni xohlaganlar uchun tahlillar.",
    loading: 'Yuklanmoqda…',
    notFound: 'Maqola topilmadi.',
    back: 'Barcha maqolalar',
    ruOnly: 'Hozircha maqolalar faqat rus tilida.',
    ruOnlyArticle: "Bu maqola hozircha rus tilida — brauzering sahifani tarjima qilib bera oladi.",
  },
  uk: {
    title: 'Статті про FACEIT і CS2',
    intro: 'Розбори для тих, хто хоче розуміти свою статистику й рости.',
    loading: 'Завантаження…',
    notFound: 'Статтю не знайдено.',
    back: 'Усі статті',
    ruOnly: 'Поки що статті є лише російською.',
    ruOnlyArticle: 'Ця стаття поки що російською — браузер може перекласти сторінку.',
  },
  pt: {
    title: 'Guias de FACEIT e CS2',
    intro: 'Análises pra quem quer entender suas estatísticas e evoluir.',
    loading: 'Carregando…',
    notFound: 'Guia não encontrado.',
    back: 'Todos os guias',
    ruOnly: 'Por enquanto os guias estão só em russo.',
    ruOnlyArticle: 'Este guia está em russo por enquanto — seu navegador pode traduzir a página.',
  },
  es: {
    title: 'Guías de FACEIT y CS2',
    intro: 'Análisis para quien quiere entender sus estadísticas y mejorar.',
    loading: 'Cargando…',
    notFound: 'Guía no encontrada.',
    back: 'Todas las guías',
    ruOnly: 'Por ahora las guías solo están en ruso.',
    ruOnlyArticle: 'Esta guía está en ruso por ahora — tu navegador puede traducir la página.',
  },
  de: {
    title: 'Guides zu FACEIT und CS2',
    intro: 'Analysen für alle, die ihre Stats verstehen und besser werden wollen.',
    loading: 'Lädt…',
    notFound: 'Guide nicht gefunden.',
    back: 'Alle Guides',
    ruOnly: 'Die Guides gibt es vorerst nur auf Russisch.',
    ruOnlyArticle: 'Dieser Guide ist vorerst auf Russisch — dein Browser kann die Seite übersetzen.',
  },
  pl: {
    title: 'Poradniki o FACEIT i CS2',
    intro: 'Analizy dla tych, którzy chcą rozumieć swoje staty i się rozwijać.',
    loading: 'Ładowanie…',
    notFound: 'Nie znaleziono poradnika.',
    back: 'Wszystkie poradniki',
    ruOnly: 'Na razie poradniki są tylko po rosyjsku.',
    ruOnlyArticle: 'Ten poradnik jest na razie po rosyjsku — przeglądarka może przetłumaczyć stronę.',
  },
  tr: {
    title: 'FACEIT ve CS2 rehberleri',
    intro: 'İstatistiklerini anlamak ve gelişmek isteyenler için analizler.',
    loading: 'Yükleniyor…',
    notFound: 'Rehber bulunamadı.',
    back: 'Tüm rehberler',
    ruOnly: 'Rehberler şimdilik sadece Rusça.',
    ruOnlyArticle: 'Bu rehber şimdilik Rusça — tarayıcın sayfayı çevirebilir.',
  },
}

export function Guides() {
  const t = useT(T)
  const { lang } = useLang()
  const [list, setList] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getJSON('/api/guides').then(setList).catch(e => setError(e.message))
  }, [])

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
        {t.ruOnly && <p className="text-sm text-soft">{t.ruOnly}</p>}
      </div>
      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}
      {!list && !error && <Card className="px-6 py-10 text-center text-muted">{t.loading}</Card>}
      {list?.map(g => (
        <a key={g.slug} href={withLang(`/guides/${g.slug}`, lang)} className="group">
          <Card className="flex flex-col gap-2 p-7 transition-colors group-hover:border-accent/40">
            <h2 className="font-display text-xl font-bold group-hover:text-accent">{g.h1}</h2>
            <p className="text-sm text-soft">{g.description}</p>
          </Card>
        </a>
      ))}
    </div>
  )
}

// Ссылки внутри статьи написаны для английской версии (href="/compare").
// Читатель на /de/guides/... должен остаться на немецком: добавляем приставку его языка.
function localizeLinks(html, lang) {
  return html.replace(/href="(\/[^"]*)"/g, (_, path) => `href="${withLang(path, lang)}"`)
}

export function Guide({ slug }) {
  const t = useT(T)
  const { lang } = useLang()
  const [guide, setGuide] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    getJSON(`/api/guides/${encodeURIComponent(slug)}`)
      .then(g => { if (!ignore) setGuide(g) })
      .catch(e => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [slug])

  if (error) return <Card className="mx-auto max-w-3xl px-6 py-5 text-soft">{error.includes('not found') ? t.notFound : error}</Card>
  if (!guide) return <Card className="mx-auto max-w-3xl px-6 py-10 text-center text-muted">{t.loading}</Card>

  return (
    <article lang="ru" className="mx-auto flex max-w-3xl flex-col gap-6">
      <a href={withLang('/guides', lang)} className="inline-flex h-11 items-center self-start text-sm font-semibold text-accent hover:underline">
        ← {t.back}
      </a>
      {t.ruOnlyArticle && <p className="text-sm text-soft">{t.ruOnlyArticle}</p>}
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{guide.h1}</h1>
      {/* HTML статьи — наш собственный текст из internal/web/guides, вшитый в сервер при сборке,
          а не то, что прислал пользователь. Поэтому вставлять его как разметку безопасно. */}
      <Card className="article p-7 sm:p-9">
        <div dangerouslySetInnerHTML={{ __html: localizeLinks(guide.html, lang) }} />
      </Card>
    </article>
  )
}
