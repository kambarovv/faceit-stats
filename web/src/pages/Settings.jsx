import { useState } from 'react'
import { useAuth } from '../useAuth'
import { useT } from '../lang'
import { Card } from '../components/ui'
import NickField from '../components/NickField'
import { go, pageHref } from '../route'

const T = {
  ru: {
    title: 'Настройки',
    errors: {
      'player not found': 'Такого игрока на FACEIT нет. Проверь ник (большие и маленькие буквы важны)',
      'wrong password': 'Неверный пароль',
      'password must be 8-72 characters': 'Новый пароль должен быть от 8 до 72 символов',
      'nickname required': 'Сначала укажи ник на FACEIT — письмо будет про твою игру',
    },
    nickTitle: 'Ник на FACEIT',
    nickText: 'По нему тебя видно в рейтинге друзей, и с ним работает кнопка «Сравнить» в профилях. Пустое поле — без ника.',
    nickSaving: 'Проверяю…',
    save: 'Сохранить',
    nickSaved: 'Ник сохранён',
    digestTitle: 'Еженедельное письмо',
    digestText: 'Каждый понедельник: ELO за неделю, сколько матчей сыграл и выиграл, K/D, ADR и лучшая карта недели. Отписаться можно в один клик из письма.',
    digestLabel: 'Присылать письмо по понедельникам',
    digestOn: 'Готово: первое письмо придёт в понедельник',
    digestOff: 'Письма выключены',
    passTitle: 'Пароль',
    current: 'Текущий пароль',
    next: 'Новый пароль (от 8 символов)',
    passSaving: 'Сохраняю…',
    passChange: 'Сменить пароль',
    passChanged: 'Пароль изменён. На других устройствах нужно будет войти заново',
    deleteTitle: 'Удалить аккаунт',
    deleteText: 'Удалятся почта, пароль и список друзей. Вернуть их будет нельзя.',
    deleteConfirm: 'Введи пароль, чтобы подтвердить',
    deleting: 'Удаляю…',
    deleteForever: 'Удалить навсегда',
    cancel: 'Отмена',
  },
  en: {
    title: 'Settings',
    errors: {
      'player not found': "There's no such player on FACEIT. Check the nickname (it's case-sensitive)",
      'wrong password': 'Wrong password',
      'password must be 8-72 characters': 'The new password must be 8 to 72 characters',
      'nickname required': 'Add your FACEIT nickname first — the email is about your games',
    },
    nickTitle: 'FACEIT nickname',
    nickText: 'Friends see you by it in the leaderboard, and the "Compare" button on profiles uses it. Leave empty for no nickname.',
    nickSaving: 'Checking…',
    save: 'Save',
    nickSaved: 'Nickname saved',
    digestTitle: 'Weekly email',
    digestText: 'Every Monday: your ELO change for the week, matches played and won, K/D, ADR and best map of the week. Unsubscribe in one click from the email.',
    digestLabel: 'Send me the email on Mondays',
    digestOn: 'Done: the first email arrives on Monday',
    digestOff: 'Emails turned off',
    passTitle: 'Password',
    current: 'Current password',
    next: 'New password (8+ characters)',
    passSaving: 'Saving…',
    passChange: 'Change password',
    passChanged: "Password changed. You'll need to sign in again on other devices",
    deleteTitle: 'Delete account',
    deleteText: "Your email, password and friends list will be deleted. This can't be undone.",
    deleteConfirm: 'Enter your password to confirm',
    deleting: 'Deleting…',
    deleteForever: 'Delete forever',
    cancel: 'Cancel',
  },
}

const inputClass =
  'h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none focus:border-accent/60 placeholder:text-[#8A93A6]'
const buttonClass =
  'h-12 self-start rounded-xl bg-accent px-6 text-[15px] font-semibold text-[#06110E] disabled:opacity-60'

// Состояние одной формы: идёт ли запрос и что показать под ней ({ ok, text }).
function useForm(errors) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  async function run(action, okText) {
    setBusy(true)
    setMsg(null)
    try {
      const text = await action()
      if (text ?? okText) setMsg({ ok: true, text: text ?? okText })
    } catch (err) {
      setMsg({ ok: false, text: errors[err.message] ?? err.message })
    } finally {
      setBusy(false)
    }
  }
  return { busy, msg, run }
}

function Message({ msg }) {
  if (!msg) return null
  return <p role="status" className={`text-sm ${msg.ok ? 'text-accent' : 'text-loss'}`}>{msg.text}</p>
}

export default function Settings() {
  const { me, authed, signIn, refreshMe, logout } = useAuth()
  const t = useT(T)
  const [nick, setNick] = useState(me?.faceit_nickname ?? '')
  const [digest, setDigest] = useState(Boolean(me?.weekly_digest))
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deletePass, setDeletePass] = useState('')
  const nickForm = useForm(t.errors)
  const digestForm = useForm(t.errors)
  const passForm = useForm(t.errors)
  const deleteForm = useForm(t.errors)

  function saveNick(e) {
    e.preventDefault()
    nickForm.run(async () => {
      const out = await authed('/api/me/nickname', { method: 'PUT', body: { faceit_nickname: nick.trim() } })
      setNick(out.faceit_nickname)
      await refreshMe()
    }, t.nickSaved)
  }

  // Галочку меняем сразу, а если сервер отказал — возвращаем как было.
  function toggleDigest(on) {
    setDigest(on)
    digestForm.run(async () => {
      try {
        await authed('/api/me/digest', { method: 'PUT', body: { enabled: on } })
      } catch (err) {
        setDigest(!on)
        throw err
      }
      return on ? t.digestOn : t.digestOff
    })
  }

  function changePassword(e) {
    e.preventDefault()
    passForm.run(async () => {
      const out = await authed('/api/me/password', {
        method: 'POST', body: { current_password: current, new_password: next },
      })
      signIn(out.token) // старый токен больше не действует — сохраняем новый
      setCurrent('')
      setNext('')
    }, t.passChanged)
  }

  function deleteAccount(e) {
    e.preventDefault()
    deleteForm.run(async () => {
      await authed('/api/me', { method: 'DELETE', body: { password: deletePass } })
      logout()
      go(pageHref('profile')) // на главную
    })
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-muted">{me?.email}</p>
      </div>

      <Card className="p-7">
        <form onSubmit={saveNick} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">{t.nickTitle}</h2>
          <p className="text-sm text-muted">{t.nickText}</p>
          <NickField value={nick} onChange={setNick} aria-label={t.nickTitle} placeholder={t.nickTitle}
            className={inputClass} />
          <button type="submit" disabled={nickForm.busy} className={buttonClass}>
            {nickForm.busy ? t.nickSaving : t.save}
          </button>
          <Message msg={nickForm.msg} />
        </form>
      </Card>

      <Card className="flex flex-col gap-4 p-7">
        <h2 className="font-display text-xl font-bold">{t.digestTitle}</h2>
        <p className="text-sm text-muted">{t.digestText}</p>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="checkbox" checked={digest} disabled={digestForm.busy}
            onChange={e => toggleDigest(e.target.checked)}
            className="h-5 w-5 flex-none cursor-pointer accent-[#3DF5D0]" />
          {t.digestLabel}
        </label>
        <Message msg={digestForm.msg} />
      </Card>

      <Card className="p-7">
        <form onSubmit={changePassword} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">{t.passTitle}</h2>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {t.current}
            <input type="password" required autoComplete="current-password" value={current}
              onChange={e => setCurrent(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {t.next}
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={next}
              onChange={e => setNext(e.target.value)} className={inputClass} />
          </label>
          <button type="submit" disabled={passForm.busy} className={buttonClass}>
            {passForm.busy ? t.passSaving : t.passChange}
          </button>
          <Message msg={passForm.msg} />
        </form>
      </Card>

      <Card className="border-loss/25 p-7">
        <form onSubmit={deleteAccount} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">{t.deleteTitle}</h2>
          <p className="text-sm text-muted">{t.deleteText}</p>
          {!deleting ? (
            <button type="button" onClick={() => setDeleting(true)}
              className="h-12 self-start rounded-xl border border-loss/40 px-6 text-[15px] font-semibold text-loss hover:bg-loss/10">
              {t.deleteTitle}
            </button>
          ) : (
            <>
              <label className="flex flex-col gap-2 text-sm text-muted">
                {t.deleteConfirm}
                <input type="password" required autoComplete="current-password" value={deletePass}
                  onChange={e => setDeletePass(e.target.value)} className={inputClass} />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={deleteForm.busy}
                  className="h-12 rounded-xl bg-loss px-6 text-[15px] font-semibold text-[#1A0609] disabled:opacity-60">
                  {deleteForm.busy ? t.deleting : t.deleteForever}
                </button>
                <button type="button" onClick={() => { setDeleting(false); setDeletePass('') }}
                  className="h-12 rounded-xl border border-white/10 px-6 text-[15px] text-soft hover:text-white">
                  {t.cancel}
                </button>
              </div>
            </>
          )}
          <Message msg={deleteForm.msg} />
        </form>
      </Card>
    </div>
  )
}
