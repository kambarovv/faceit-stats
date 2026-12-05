import { useEffect, useState } from 'react'
import { getJSON } from '../api'
import { useLang, useT } from '../lang'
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
  },
  en: {
    title: 'FACEIT and CS2 guides',
    intro: 'Breakdowns for players who want to understand their stats and improve.',
    loading: 'Loading…',
    notFound: 'Guide not found.',
    back: 'All guides',
    ruOnly: 'Guides are available in Russian for now.',
  },
}

export function Guides() {
  const t = useT(T)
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
        <a key={g.slug} href={`/guides/${g.slug}`} className="group">
          <Card className="flex flex-col gap-2 p-7 transition-colors group-hover:border-accent/40">
            <h2 className="font-display text-xl font-bold group-hover:text-accent">{g.h1}</h2>
            <p className="text-sm text-soft">{g.description}</p>
          </Card>
        </a>
      ))}
    </div>
  )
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
      <a href="/guides" className="inline-flex h-11 items-center self-start text-sm font-semibold text-accent hover:underline">
        ← {t.back}
      </a>
      {lang === 'en' && <p className="text-sm text-soft">{T.en.ruOnly}</p>}
      <h1 className="font-display text-4xl font-extrabold tracking-tight">{guide.h1}</h1>
      {/* HTML статьи — наш собственный текст из internal/web/guides, вшитый в сервер при сборке,
          а не то, что прислал пользователь. Поэтому вставлять его как разметку безопасно. */}
      <Card className="article p-7 sm:p-9">
        <div dangerouslySetInnerHTML={{ __html: guide.html }} />
      </Card>
    </article>
  )
}
