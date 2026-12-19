import { useLang, useT } from '../lang'
import { pageHref } from '../route'

// Переключатель между соседними страницами (как вкладки, но это обычные ссылки).
// «Рейтинги» в меню — одна вкладка, а внутри две страницы: ТОП-100 и про-команды.

const T = {
  en: { label: 'Rankings', top: 'Top 100', pros: 'Pro teams' },
  ru: { label: 'Рейтинги', top: 'ТОП-100', pros: 'Про-команды' },
  uz: { label: 'Reytinglar', top: 'TOP-100', pros: 'Pro jamoalar' },
  uk: { label: 'Рейтинги', top: 'ТОП-100', pros: 'Про-команди' },
  pt: { label: 'Rankings', top: 'Top 100', pros: 'Times pro' },
  es: { label: 'Rankings', top: 'Top 100', pros: 'Equipos pro' },
  de: { label: 'Ranglisten', top: 'Top 100', pros: 'Pro-Teams' },
  pl: { label: 'Rankingi', top: 'TOP 100', pros: 'Drużyny pro' },
  tr: { label: 'Sıralamalar', top: 'Top 100', pros: 'Pro takımlar' },
}

export function RankingsSwitch({ active }) {
  const t = useT(T)
  const { lang } = useLang()
  return (
    <nav aria-label={t.label} className="inline-flex self-start rounded-xl border border-white/10 bg-white/[0.04] p-1">
      {['top', 'pros'].map(id => (
        <a key={id} href={pageHref(id, lang)} aria-current={active === id ? 'page' : undefined}
          className={`flex h-11 items-center whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors ${
            active === id ? 'bg-accent/15 text-accent' : 'text-muted hover:text-white'}`}>
          {t[id]}
        </a>
      ))}
    </nav>
  )
}
