import { useState } from 'react'
import { useLang, useT } from '../lang'
import { overlayHref } from '../route'

// Карточка «Виджет для стрима» в разделе ELO: ссылка на /overlay/<ник> для OBS.

const T = {
  ru: {
    title: 'Виджет для стрима',
    text: 'ELO, уровень, счёт за сегодня и изменение ELO за стрим — поверх игры. Обновляется раз в минуту.',
    how: 'OBS → Источники → + → «Браузер» → вставь ссылку, ширина 640, высота 140.',
    copy: 'Скопировать ссылку',
    copied: 'Ссылка скопирована',
    open: 'Открыть',
  },
  en: {
    title: 'Stream overlay',
    text: "ELO, level, today's record and ELO change this stream — on top of your game. Updates every minute.",
    how: 'OBS → Sources → + → "Browser" → paste the link, width 640, height 140.',
    copy: 'Copy link',
    copied: 'Link copied',
    open: 'Open',
  },
  uz: {
    title: 'Strim uchun vidjet',
    text: "ELO, daraja, bugungi hisob va strim davomidagi ELO o'zgarishi — o'yin ustida. Har daqiqada yangilanadi.",
    how: `OBS → Sources → + → "Browser" → havolani qo'y, kengligi 640, balandligi 140.`,
    copy: 'Havolani nusxalash',
    copied: 'Havola nusxalandi',
    open: 'Ochish',
  },
  uk: {
    title: 'Віджет для стріму',
    text: 'ELO, рівень, рахунок за сьогодні та зміна ELO за стрім — поверх гри. Оновлюється щохвилини.',
    how: 'OBS → Джерела → + → «Браузер» → встав посилання, ширина 640, висота 140.',
    copy: 'Скопіювати посилання',
    copied: 'Посилання скопійовано',
    open: 'Відкрити',
  },
  pt: {
    title: 'Overlay para stream',
    text: 'ELO, nível, placar de hoje e variação de ELO na live — por cima do jogo. Atualiza a cada minuto.',
    how: 'OBS → Fontes → + → "Navegador" → cole o link, largura 640, altura 140.',
    copy: 'Copiar link',
    copied: 'Link copiado',
    open: 'Abrir',
  },
  es: {
    title: 'Overlay para stream',
    text: 'ELO, nivel, balance de hoy y cambio de ELO en el directo — encima del juego. Se actualiza cada minuto.',
    how: 'OBS → Fuentes → + → «Navegador» → pega el enlace, ancho 640, alto 140.',
    copy: 'Copiar enlace',
    copied: 'Enlace copiado',
    open: 'Abrir',
  },
  de: {
    title: 'Stream-Overlay',
    text: 'ELO, Level, heutige Bilanz und ELO-Änderung im Stream — direkt über dem Spiel. Aktualisiert sich jede Minute.',
    how: 'OBS → Quellen → + → „Browser“ → Link einfügen, Breite 640, Höhe 140.',
    copy: 'Link kopieren',
    copied: 'Link kopiert',
    open: 'Öffnen',
  },
  pl: {
    title: 'Nakładka na stream',
    text: 'ELO, poziom, dzisiejszy bilans i zmiana ELO w trakcie streama — na ekranie gry. Odświeża się co minutę.',
    how: 'OBS → Źródła → + → „Przeglądarka” → wklej link, szerokość 640, wysokość 140.',
    copy: 'Skopiuj link',
    copied: 'Link skopiowany',
    open: 'Otwórz',
  },
  tr: {
    title: "Yayın overlay'i",
    text: 'ELO, seviye, bugünkü skor ve yayın boyunca ELO değişimi — oyunun üstünde. Her dakika güncellenir.',
    how: 'OBS → Kaynaklar → + → "Tarayıcı" → linki yapıştır, genişlik 640, yükseklik 140.',
    copy: 'Linki kopyala',
    copied: 'Link kopyalandı',
    open: 'Aç',
  },
}

export default function OverlayLink({ nickname }) {
  const t = useT(T)
  const { lang } = useLang()
  const [copied, setCopied] = useState(false)
  const url = window.location.origin + overlayHref(nickname, lang)

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // нет доступа к буферу — ссылка видна в поле, её можно выделить вручную
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-white/5 pt-5">
      <h3 className="font-display text-lg font-bold">{t.title}</h3>
      <p className="text-sm text-soft">{t.text}</p>
      <div className="flex flex-wrap items-center gap-2">
        <input readOnly value={url} onFocus={e => e.target.select()} aria-label={t.title}
          className="h-11 min-w-0 flex-1 basis-64 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-soft" />
        <button type="button" onClick={copy}
          className="h-11 rounded-xl border border-accent/40 px-4 text-sm font-semibold text-accent hover:bg-accent/10">
          {copied ? t.copied : t.copy}
        </button>
        <a href={overlayHref(nickname, lang)} target="_blank" rel="noopener"
          className="inline-flex h-11 items-center rounded-xl px-3 text-sm font-semibold text-soft hover:text-white">{t.open}</a>
      </div>
      <p className="text-xs text-muted">{t.how}</p>
    </div>
  )
}
