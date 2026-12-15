import { useState } from 'react'
import { request } from '../api'
import { locale, pl, useLang, useT } from '../lang'
import { ELO_PER_WIN } from '../levels'
import { useAuth } from '../useAuth'

// Цель по ELO — в разделе ELO профиля. Свой профиль (вошёл и ник совпадает) — цель хранится на сервере
// (PUT /api/me/goal, и о ней напомнит еженедельное письмо). Чужой профиль — в localStorage этого браузера.
// Темп — по нашей истории ELO за последние 4 недели (она есть, если включено «Следить за ELO»).

const T = {
  ru: {
    title: 'Цель по ELO',
    placeholder: 'Например, 2000',
    set: 'Поставить цель',
    change: 'Изменить',
    remove: 'Убрать',
    save: 'Сохранить',
    cancel: 'Отмена',
    bad: 'Цель — от 100 до 10000 ELO',
    failed: 'Не удалось сохранить — попробуй ещё раз',
    none: 'Поставь цель — покажем, сколько осталось и когда ты до неё дойдёшь при текущем темпе.',
    reached: 'Цель достигнута! Поставь новую.',
    left: (n, wins) => `Осталось ${n} ELO — это примерно ${wins} ${pl('ru', wins, { one: 'победа', few: 'победы', many: 'побед' })} подряд`,
    pace: (perWeek, weeks, date) => `Темп: ${perWeek > 0 ? '+' : ''}${perWeek} ELO в неделю → цель примерно через ${weeks} ${pl('ru', weeks, { one: 'неделю', few: 'недели', many: 'недель' })} (к ${date})`,
    noGrowth: 'За последние недели ELO не растёт — прогноз не построить.',
    noHistory: 'Чтобы посчитать темп, включи «Следить за ELO»: через несколько дней появится прогноз.',
    mine: 'Цель сохранена в аккаунте — о ней напомнит еженедельное письмо.',
    local: 'Цель хранится только в этом браузере.',
  },
  en: {
    title: 'ELO goal',
    placeholder: 'For example, 2000',
    set: 'Set a goal',
    change: 'Change',
    remove: 'Remove',
    save: 'Save',
    cancel: 'Cancel',
    bad: 'The goal must be between 100 and 10000 ELO',
    failed: "Couldn't save — try again",
    none: "Set a goal and we'll show how much is left and when you'll get there at your current pace.",
    reached: 'Goal reached! Set a new one.',
    left: (n, wins) => `${n} ELO to go — about ${wins} ${wins === 1 ? 'win' : 'wins'} in a row`,
    pace: (perWeek, weeks, date) => `Pace: ${perWeek > 0 ? '+' : ''}${perWeek} ELO a week → goal in about ${weeks} ${weeks === 1 ? 'week' : 'weeks'} (by ${date})`,
    noGrowth: "Your ELO hasn't grown over the last weeks — no forecast yet.",
    noHistory: 'Turn on "Track ELO" to get your pace: a forecast appears in a few days.',
    mine: 'Saved to your account — the weekly email will remind you about it.',
    local: 'This goal is saved only in this browser.',
  },
  uz: {
    title: 'ELO maqsadi',
    placeholder: 'Masalan, 2000',
    set: "Maqsad qo'yish",
    change: "O'zgartirish",
    remove: 'Olib tashlash',
    save: 'Saqlash',
    cancel: 'Bekor qilish',
    bad: "Maqsad 100 dan 10000 ELO gacha bo'lishi kerak",
    failed: "Saqlab bo'lmadi — yana urinib ko'r",
    none: "Maqsad qo'y — qancha qolganini va hozirgi tempda unga qachon yetishingni ko'rsatamiz.",
    reached: "Maqsadga erishding! Yangisini qo'y.",
    left: (n, wins) => `${n} ELO qoldi — bu taxminan ketma-ket ${wins} ta g'alaba`,
    pace: (perWeek, weeks, date) => `Temp: haftasiga ${perWeek > 0 ? '+' : ''}${perWeek} ELO → maqsadgacha taxminan ${weeks} hafta (${date} gacha)`,
    noGrowth: "So'nggi haftalarda ELO o'smayapti — prognoz qilib bo'lmaydi.",
    noHistory: "Tempni hisoblash uchun «ELO'ni kuzatish» ni yoq: bir necha kundan keyin prognoz paydo bo'ladi.",
    mine: 'Maqsad akkauntda saqlandi — haftalik xat bu haqda eslatib turadi.',
    local: 'Maqsad faqat shu brauzerda saqlanadi.',
  },
  uk: {
    title: 'Ціль за ELO',
    placeholder: 'Наприклад, 2000',
    set: 'Поставити ціль',
    change: 'Змінити',
    remove: 'Прибрати',
    save: 'Зберегти',
    cancel: 'Скасувати',
    bad: 'Ціль — від 100 до 10000 ELO',
    failed: 'Не вдалося зберегти — спробуй ще раз',
    none: 'Постав ціль — покажемо, скільки лишилося і коли ти до неї дійдеш у поточному темпі.',
    reached: 'Ціль досягнуто! Постав нову.',
    left: (n, wins) => `Лишилося ${n} ELO — це приблизно ${wins} ${pl('uk', wins, { one: 'перемога', few: 'перемоги', many: 'перемог', other: 'перемоги' })} поспіль`,
    pace: (perWeek, weeks, date) => `Темп: ${perWeek > 0 ? '+' : ''}${perWeek} ELO на тиждень → ціль приблизно через ${weeks} ${pl('uk', weeks, { one: 'тиждень', few: 'тижні', many: 'тижнів', other: 'тижня' })} (до ${date})`,
    noGrowth: 'Останніми тижнями ELO не росте — прогноз не побудувати.',
    noHistory: 'Щоб порахувати темп, увімкни «Стежити за ELO»: за кілька днів з’явиться прогноз.',
    mine: 'Ціль збережено в акаунті — про неї нагадає щотижневий лист.',
    local: 'Ціль зберігається лише в цьому браузері.',
  },
  pt: {
    title: 'Meta de ELO',
    placeholder: 'Por exemplo, 2000',
    set: 'Definir meta',
    change: 'Alterar',
    remove: 'Remover',
    save: 'Salvar',
    cancel: 'Cancelar',
    bad: 'A meta deve ficar entre 100 e 10000 ELO',
    failed: 'Não foi possível salvar — tente de novo',
    none: 'Defina uma meta e mostraremos quanto falta e quando você chega lá no ritmo atual.',
    reached: 'Meta alcançada! Defina uma nova.',
    left: (n, wins) => `Faltam ${n} ELO — cerca de ${wins} ${pl('pt', wins, { one: 'vitória seguida', other: 'vitórias seguidas' })}`,
    pace: (perWeek, weeks, date) => `Ritmo: ${perWeek > 0 ? '+' : ''}${perWeek} ELO por semana → meta em cerca de ${weeks} ${pl('pt', weeks, { one: 'semana', other: 'semanas' })} (até ${date})`,
    noGrowth: 'Seu ELO não subiu nas últimas semanas — ainda sem previsão.',
    noHistory: 'Ative "Acompanhar ELO" para calcular o ritmo: a previsão aparece em alguns dias.',
    mine: 'Meta salva na sua conta — o e-mail semanal vai te lembrar dela.',
    local: 'Esta meta fica salva só neste navegador.',
  },
  es: {
    title: 'Objetivo de ELO',
    placeholder: 'Por ejemplo, 2000',
    set: 'Fijar objetivo',
    change: 'Cambiar',
    remove: 'Quitar',
    save: 'Guardar',
    cancel: 'Cancelar',
    bad: 'El objetivo debe estar entre 100 y 10000 ELO',
    failed: 'No se pudo guardar — inténtalo de nuevo',
    none: 'Fija un objetivo y te mostraremos cuánto falta y cuándo llegarás a tu ritmo actual.',
    reached: '¡Objetivo cumplido! Fija uno nuevo.',
    left: (n, wins) => `Faltan ${n} ELO — aproximadamente ${wins} ${pl('es', wins, { one: 'victoria seguida', other: 'victorias seguidas' })}`,
    pace: (perWeek, weeks, date) => `Ritmo: ${perWeek > 0 ? '+' : ''}${perWeek} ELO por semana → objetivo en unas ${weeks} ${pl('es', weeks, { one: 'semana', other: 'semanas' })} (hacia el ${date})`,
    noGrowth: 'Tu ELO no ha subido en las últimas semanas — aún no hay pronóstico.',
    noHistory: 'Activa «Seguir ELO» para calcular tu ritmo: el pronóstico aparecerá en unos días.',
    mine: 'Guardado en tu cuenta — el correo semanal te lo recordará.',
    local: 'Este objetivo solo se guarda en este navegador.',
  },
  de: {
    title: 'ELO-Ziel',
    placeholder: 'Zum Beispiel 2000',
    set: 'Ziel setzen',
    change: 'Ändern',
    remove: 'Entfernen',
    save: 'Speichern',
    cancel: 'Abbrechen',
    bad: 'Das Ziel muss zwischen 100 und 10000 ELO liegen',
    failed: 'Speichern fehlgeschlagen — versuch es nochmal',
    none: 'Setz dir ein Ziel — wir zeigen, wie viel noch fehlt und wann du es bei deinem aktuellen Tempo erreichst.',
    reached: 'Ziel erreicht! Setz dir ein neues.',
    left: (n, wins) => `Noch ${n} ELO — etwa ${wins} ${pl('de', wins, { one: 'Sieg', other: 'Siege' })} in Folge`,
    pace: (perWeek, weeks, date) => `Tempo: ${perWeek > 0 ? '+' : ''}${perWeek} ELO pro Woche → Ziel in etwa ${weeks} ${pl('de', weeks, { one: 'Woche', other: 'Wochen' })} (bis ${date})`,
    noGrowth: 'Dein ELO ist in den letzten Wochen nicht gestiegen — noch keine Prognose.',
    noHistory: 'Aktiviere „ELO verfolgen“, um dein Tempo zu sehen: In ein paar Tagen erscheint eine Prognose.',
    mine: 'In deinem Account gespeichert — die wöchentliche E-Mail erinnert dich daran.',
    local: 'Dieses Ziel ist nur in diesem Browser gespeichert.',
  },
  pl: {
    title: 'Cel ELO',
    placeholder: 'Na przykład 2000',
    set: 'Ustaw cel',
    change: 'Zmień',
    remove: 'Usuń',
    save: 'Zapisz',
    cancel: 'Anuluj',
    bad: 'Cel musi wynosić od 100 do 10000 ELO',
    failed: 'Nie udało się zapisać — spróbuj ponownie',
    none: 'Ustaw cel — pokażemy, ile zostało i kiedy go osiągniesz w obecnym tempie.',
    reached: 'Cel osiągnięty! Ustaw nowy.',
    left: (n, wins) => `Zostało ${n} ELO — to około ${wins} ${pl('pl', wins, { one: 'wygrana', few: 'wygrane', many: 'wygranych', other: 'wygranej' })} z rzędu`,
    pace: (perWeek, weeks, date) => `Tempo: ${perWeek > 0 ? '+' : ''}${perWeek} ELO tygodniowo → cel za około ${weeks} ${pl('pl', weeks, { one: 'tydzień', few: 'tygodnie', many: 'tygodni', other: 'tygodnia' })} (do ${date})`,
    noGrowth: 'Przez ostatnie tygodnie ELO nie rośnie — nie da się zrobić prognozy.',
    noHistory: 'Aby policzyć tempo, włącz „Śledź ELO”: prognoza pojawi się za kilka dni.',
    mine: 'Cel zapisany na koncie — przypomni o nim cotygodniowy e-mail.',
    local: 'Cel jest zapisany tylko w tej przeglądarce.',
  },
  tr: {
    title: 'ELO hedefi',
    placeholder: 'Örneğin 2000',
    set: 'Hedef koy',
    change: 'Değiştir',
    remove: 'Kaldır',
    save: 'Kaydet',
    cancel: 'İptal',
    bad: 'Hedef 100 ile 10000 ELO arasında olmalı',
    failed: 'Kaydedilemedi — tekrar dene',
    none: 'Bir hedef koy; ne kadar kaldığını ve mevcut hızınla oraya ne zaman ulaşacağını gösterelim.',
    reached: 'Hedefe ulaştın! Yeni bir hedef koy.',
    left: (n, wins) => `${n} ELO kaldı — yaklaşık üst üste ${wins} galibiyet`,
    pace: (perWeek, weeks, date) => `Hız: haftada ${perWeek > 0 ? '+' : ''}${perWeek} ELO → hedefe yaklaşık ${weeks} hafta (${date} civarı)`,
    noGrowth: 'Son haftalarda ELO yükselmiyor — tahmin yapılamıyor.',
    noHistory: `Hızını hesaplamak için "ELO'yu takip et" seçeneğini aç: birkaç gün içinde tahmin görünür.`,
    mine: 'Hedef hesabına kaydedildi — haftalık e-posta sana hatırlatacak.',
    local: 'Bu hedef sadece bu tarayıcıda kayıtlı.',
  },
}

const PACE_DAYS = 28 // темп считаем по последним 4 неделям
const MIN_PACE_DAYS = 3 // меньше 3 дней истории — темп ещё не о чём

const goalKey = nick => `elo-goal:${nick.toLowerCase()}`

function readLocal(nick) {
  try {
    const v = Number(localStorage.getItem(goalKey(nick)))
    return v > 0 ? v : null
  } catch {
    return null
  }
}

// Темп в ELO за неделю по истории (точки { elo, recorded_at }); null — истории мало.
function weeklyPace(history, now) {
  const since = now - PACE_DAYS * 86400_000
  const pts = history.filter(p => new Date(p.recorded_at).getTime() >= since && p.elo > 0)
  if (pts.length < 2) return null
  const first = pts[0]
  const last = pts[pts.length - 1]
  const days = (new Date(last.recorded_at) - new Date(first.recorded_at)) / 86400_000
  if (days < MIN_PACE_DAYS) return null
  return Math.round(((last.elo - first.elo) / days) * 7)
}

export default function EloGoal({ nickname, elo, history, isMe }) {
  const t = useT(T)
  const { lang } = useLang()
  const { me, token, refreshMe } = useAuth()
  const [localGoal, setLocalGoal] = useState(() => readLocal(nickname))
  const goal = isMe ? (me?.elo_goal ?? null) : localGoal
  const [editing, setEditing] = useState(false)
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [now] = useState(() => Date.now()) // «сейчас» — один раз при открытии раздела

  async function save(value) {
    if (value !== null && !(value >= 100 && value <= 10000)) {
      setError(t.bad)
      return
    }
    setError('')
    if (isMe) {
      setSaving(true)
      try {
        await request('/api/me/goal', { method: 'PUT', body: { goal: value }, token })
        await refreshMe()
      } catch {
        setError(t.failed)
        setSaving(false)
        return
      }
      setSaving(false)
    } else {
      try {
        if (value === null) localStorage.removeItem(goalKey(nickname))
        else localStorage.setItem(goalKey(nickname), String(value))
      } catch {
        // localStorage выключен — цель проживёт до перезагрузки страницы
      }
      setLocalGoal(value)
    }
    setEditing(false)
  }

  function startEdit() {
    setInput(goal ? String(goal) : '')
    setError('')
    setEditing(true)
  }

  let status = null
  if (goal) {
    const left = goal - elo
    if (left <= 0) {
      status = <p className="text-sm font-semibold text-accent">{t.reached}</p>
    } else {
      const pace = weeklyPace(history, now)
      let forecast = t.noHistory
      if (pace !== null && pace <= 0) forecast = t.noGrowth
      if (pace > 0) {
        const weeks = Math.max(1, Math.ceil(left / pace))
        const date = new Date(now + weeks * 7 * 86400_000)
          .toLocaleDateString(locale(lang), { day: 'numeric', month: 'long' })
        forecast = t.pace(pace, weeks, date)
      }
      status = (
        <>
          <p className="text-sm">{t.left(left, Math.ceil(left / ELO_PER_WIN))}</p>
          <p className="text-sm text-muted">{forecast}</p>
        </>
      )
    }
  }
  const progress = goal ? Math.min(1, Math.max(0, elo / goal)) : 0

  return (
    <div className="flex flex-col gap-3 border-t border-white/5 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold">
          {t.title}{goal ? <span className="text-accent"> · {goal}</span> : null}
        </h3>
        {!editing && (
          <div className="flex gap-2">
            <button type="button" onClick={startEdit}
              className="h-11 rounded-xl border border-white/10 px-4 text-sm font-semibold hover:bg-white/5">
              {goal ? t.change : t.set}
            </button>
            {goal && (
              <button type="button" onClick={() => save(null)} disabled={saving}
                className="h-11 rounded-xl px-3 text-sm font-semibold text-soft hover:text-white">{t.remove}</button>
            )}
          </div>
        )}
      </div>

      {editing && (
        <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); save(Number(input)) }}>
          <input type="number" inputMode="numeric" min="100" max="10000" value={input} autoFocus
            onChange={e => setInput(e.target.value)} placeholder={t.placeholder} aria-label={t.title}
            className="h-11 w-40 rounded-xl border border-white/10 bg-white/5 px-3 outline-none focus:border-accent/60" />
          <button type="submit" disabled={saving}
            className="h-11 rounded-xl bg-accent px-4 text-sm font-bold text-ink disabled:opacity-60">{t.save}</button>
          <button type="button" onClick={() => setEditing(false)}
            className="h-11 rounded-xl px-3 text-sm font-semibold text-soft hover:text-white">{t.cancel}</button>
        </form>
      )}
      {error && <p className="text-sm text-loss" role="alert">{error}</p>}

      {goal ? (
        <>
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar"
            aria-valuemin={0} aria-valuemax={goal} aria-valuenow={elo} aria-label={t.title}>
            <div className="h-full rounded-full bg-accent" style={{ width: `${progress * 100}%` }} />
          </div>
          {status}
          <p className="text-xs text-muted">{isMe ? t.mine : t.local}</p>
        </>
      ) : !editing && <p className="text-sm text-muted">{t.none}</p>}
    </div>
  )
}
