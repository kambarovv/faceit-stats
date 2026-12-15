import { useState } from 'react'
import { useSuggestions } from '../useSuggestions'
import { useT } from '../lang'
import { Avatar } from './ui'

const T = {
  ru: { suggestions: 'Подсказки' },
  en: { suggestions: 'Suggestions' },
  uz: { suggestions: 'Takliflar' },
  uk: { suggestions: 'Підказки' },
  pt: { suggestions: 'Sugestões' },
  es: { suggestions: 'Sugerencias' },
  de: { suggestions: 'Vorschläge' },
  pl: { suggestions: 'Podpowiedzi' },
  tr: { suggestions: 'Öneriler' },
}

// Поле ника с подсказками от FACEIT. onPick(nick) — выбрали вариант из списка.
// Остальные свойства (aria-label, placeholder, className...) уходят в сам <input>.
export default function NickField({ value, onChange, onPick, className = '', wrapperClassName = 'w-full', ...inputProps }) {
  const t = useT(T)
  const [open, setOpen] = useState(false)
  const players = useSuggestions(value, open)

  function pick(nick) {
    setOpen(false)
    onChange(nick)
    onPick?.(nick)
  }

  return (
    <span className={`relative block ${wrapperClassName}`}>
      <input {...inputProps} value={value} autoComplete="off" spellCheck={false}
        // Открываем, только если человек печатает в этом поле (оно в фокусе).
        onChange={e => { onChange(e.target.value); setOpen(e.target === document.activeElement) }}
        // Enter отправляет форму — подсказки больше не нужны (иначе список закроет найденный профиль).
        onKeyDown={e => { if (e.key === 'Escape' || e.key === 'Enter') setOpen(false) }}
        onBlur={() => setOpen(false)}
        className={className} />
      {players.length > 0 && (
        <ul aria-label={t.suggestions} className="absolute left-0 right-0 top-full z-20 mt-2 flex flex-col gap-0.5 rounded-2xl border border-white/10 bg-[#12151C] p-1.5 shadow-2xl">
          {players.map(p => (
            <li key={p.nickname}>
              {/* onMouseDown + preventDefault: иначе поле потеряет фокус и список закроется раньше клика */}
              <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => pick(p.nickname)}
                className="flex h-11 w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm text-white hover:bg-white/5 focus:bg-white/5">
                <Avatar src={p.avatar} size={28} />
                <span className="min-w-0 flex-1 truncate font-semibold">{p.nickname}</span>
                {p.country && <span className="text-xs uppercase text-muted">{p.country}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}
