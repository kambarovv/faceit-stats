import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { useLang, useT } from '../lang'
import { pageHref, withLang } from '../route'
import { Card } from '../components/ui'

// Статьи пишутся в internal/web/guides/*.html и приходят с сервера (/api/guides).
// Пока они только на русском.
const T = {
  ru: {
    title: 'Статьи о FACEIT и CS2',
    intro: 'Разборы для тех, кто хочет понимать свою статистику и расти.',
    infoTitle: "Справка для новичков",
    infoText: "Что значат K/D, ADR, HS%, роли и уровни FACEIT — коротко и с примерами.",
    loading: 'Загрузка…',
    notFound: 'Статья не найдена.',
    back: 'Все статьи',
    enOnly: "",
    ruOnlyArticle: '',
    enOnlyArticle: "Эта статья пока на английском — браузер может перевести страницу.",
    pairLink: "Эта статья есть на русском",
  },
  en: {
    title: 'FACEIT and CS2 guides',
    intro: 'Breakdowns for players who want to understand their stats and improve.',
    infoTitle: "Beginner's guide",
    infoText: "What K/D, ADR, HS%, roles and FACEIT levels mean — short, with examples.",
    loading: 'Loading…',
    notFound: 'Guide not found.',
    back: 'All guides',
    enOnly: "",
    ruOnlyArticle: 'This guide is in Russian for now — your browser can translate the page.',
    enOnlyArticle: "",
    pairLink: "This guide is also available in English",
  },
  uz: {
    title: 'FACEIT va CS2 haqida maqolalar',
    intro: "Statistikasini tushunib, o'sishni xohlaganlar uchun tahlillar.",
    infoTitle: "Yangi boshlovchilar uchun qo'llanma",
    infoText: "K/D, ADR, HS%, rollar va FACEIT darajalari nimani anglatadi — qisqa va misollar bilan.",
    loading: 'Yuklanmoqda…',
    notFound: 'Maqola topilmadi.',
    back: 'Barcha maqolalar',
    enOnly: "Hozircha maqolalar faqat ingliz tilida.",
    ruOnlyArticle: "Bu maqola hozircha rus tilida — brauzering sahifani tarjima qilib bera oladi.",
    enOnlyArticle: "Bu maqola hozircha ingliz tilida — brauzering sahifani tarjima qilib bera oladi.",
    pairLink: "",
  },
  uk: {
    title: 'Статті про FACEIT і CS2',
    intro: 'Розбори для тих, хто хоче розуміти свою статистику й рости.',
    infoTitle: "Довідка для новачків",
    infoText: "Що означають K/D, ADR, HS%, ролі та рівні FACEIT — коротко і з прикладами.",
    loading: 'Завантаження…',
    notFound: 'Статтю не знайдено.',
    back: 'Усі статті',
    enOnly: "Поки що статті є лише англійською.",
    ruOnlyArticle: 'Ця стаття поки що російською — браузер може перекласти сторінку.',
    enOnlyArticle: "Ця стаття поки що англійською — браузер може перекласти сторінку.",
    pairLink: "",
  },
  pt: {
    title: 'Guias de FACEIT e CS2',
    intro: 'Análises pra quem quer entender suas estatísticas e evoluir.',
    infoTitle: "Guia para iniciantes",
    infoText: "O que significam K/D, ADR, HS%, funções e níveis da FACEIT — curto e com exemplos.",
    loading: 'Carregando…',
    notFound: 'Guia não encontrado.',
    back: 'Todos os guias',
    enOnly: "Por enquanto os guias estão só em inglês.",
    ruOnlyArticle: 'Este guia está em russo por enquanto — seu navegador pode traduzir a página.',
    enOnlyArticle: "Este guia está em inglês por enquanto — seu navegador pode traduzir a página.",
    pairLink: "",
  },
  es: {
    title: 'Guías de FACEIT y CS2',
    intro: 'Análisis para quien quiere entender sus estadísticas y mejorar.',
    infoTitle: "Guía para principiantes",
    infoText: "Qué significan K/D, ADR, HS%, roles y niveles de FACEIT — breve y con ejemplos.",
    loading: 'Cargando…',
    notFound: 'Guía no encontrada.',
    back: 'Todas las guías',
    enOnly: "Por ahora las guías solo están en inglés.",
    ruOnlyArticle: 'Esta guía está en ruso por ahora — tu navegador puede traducir la página.',
    enOnlyArticle: "Esta guía está en inglés por ahora — tu navegador puede traducir la página.",
    pairLink: "",
  },
  de: {
    title: 'Guides zu FACEIT und CS2',
    intro: 'Analysen für alle, die ihre Stats verstehen und besser werden wollen.',
    infoTitle: "Einsteiger-Hilfe",
    infoText: "Was K/D, ADR, HS%, Rollen und FACEIT-Level bedeuten — kurz und mit Beispielen.",
    loading: 'Lädt…',
    notFound: 'Guide nicht gefunden.',
    back: 'Alle Guides',
    enOnly: "Die Guides gibt es vorerst nur auf Englisch.",
    ruOnlyArticle: 'Dieser Guide ist vorerst auf Russisch — dein Browser kann die Seite übersetzen.',
    enOnlyArticle: "Dieser Guide ist vorerst auf Englisch — dein Browser kann die Seite übersetzen.",
    pairLink: "",
  },
  pl: {
    title: 'Poradniki o FACEIT i CS2',
    intro: 'Analizy dla tych, którzy chcą rozumieć swoje staty i się rozwijać.',
    infoTitle: "Pomoc dla początkujących",
    infoText: "Co oznaczają K/D, ADR, HS%, role i poziomy FACEIT — krótko i z przykładami.",
    loading: 'Ładowanie…',
    notFound: 'Nie znaleziono poradnika.',
    back: 'Wszystkie poradniki',
    enOnly: "Na razie poradniki są tylko po angielsku.",
    ruOnlyArticle: 'Ten poradnik jest na razie po rosyjsku — przeglądarka może przetłumaczyć stronę.',
    enOnlyArticle: "Ten poradnik jest na razie po angielsku — przeglądarka może przetłumaczyć stronę.",
    pairLink: "",
  },
  tr: {
    title: 'FACEIT ve CS2 rehberleri',
    intro: 'İstatistiklerini anlamak ve gelişmek isteyenler için analizler.',
    infoTitle: "Yeni başlayanlar rehberi",
    infoText: "K/D, ADR, HS%, roller ve FACEIT seviyeleri ne demek — kısa ve örneklerle.",
    loading: 'Yükleniyor…',
    notFound: 'Rehber bulunamadı.',
    back: 'Tüm rehberler',
    enOnly: "Rehberler şimdilik sadece İngilizce.",
    ruOnlyArticle: 'Bu rehber şimdilik Rusça — tarayıcın sayfayı çevirebilir.',
    enOnlyArticle: "Bu rehber şimdilik İngilizce — tarayıcın sayfayı çevirebilir.",
    pairLink: "",
  },
}

export function Guides() {
  const t = useT(T)
  const { lang } = useLang()
  const [list, setList] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getJSON(`/api/guides?lang=${lang}`).then(setList).catch(e => setError(e.message))
  }, [lang])

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
        {t.enOnly && <p className="text-sm text-soft">{t.enOnly}</p>}
      </div>
      {/* Справка для новичков — бывший пункт меню, теперь первая «статья» в списке. */}
      <a href={pageHref('info', lang)} className="group">
        <Card className="flex flex-col gap-2 border-accent/25 p-5 transition-colors group-hover:border-accent/50 sm:p-7">
          <h2 className="font-display text-xl font-bold text-accent">{t.infoTitle}</h2>
          <p className="text-sm text-soft">{t.infoText}</p>
        </Card>
      </a>
      {error && <Card className="px-6 py-5 text-soft">{error}</Card>}
      {!list && !error && <Card className="px-6 py-10 text-center text-muted">{t.loading}</Card>}
      {list?.map(g => (
        <a key={g.slug} href={withLang(`/guides/${g.slug}`, lang)} className="group">
          <Card className="flex flex-col gap-2 p-5 sm:p-7 transition-colors group-hover:border-accent/40">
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
    <article lang={guide.lang} className="mx-auto flex max-w-3xl flex-col gap-6">
      <a href={withLang('/guides', lang)} className="inline-flex h-11 items-center self-start text-sm font-semibold text-accent hover:underline">
        ← {t.back}
      </a>
      {/* Текст статьи не на языке сайта: есть версия на нашем языке — ссылка на неё, нет — пометка */}
      {guide.lang !== lang && (guide.pair && t.pairLink && (lang === 'ru' || lang === 'en')
        ? <a href={withLang(`/guides/${guide.pair}`, lang)} className="text-sm font-semibold text-accent hover:underline">{t.pairLink} →</a>
        : <p className="text-sm text-soft">{guide.lang === 'ru' ? t.ruOnlyArticle : t.enOnlyArticle}</p>)}
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{guide.h1}</h1>
      {/* HTML статьи — наш собственный текст из internal/web/guides, вшитый в сервер при сборке,
          а не то, что прислал пользователь. Поэтому вставлять его как разметку безопасно. */}
      <Card className="article p-7 sm:p-9">
        <div dangerouslySetInnerHTML={{ __html: localizeLinks(guide.html, lang) }} />
      </Card>
    </article>
  )
}
