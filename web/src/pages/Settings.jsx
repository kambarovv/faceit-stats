import { useState } from 'react'
import { useAuth } from '../useAuth'
import { Card } from '../components/ui'
import NickField from '../components/NickField'
import { go } from '../route'

const ERRORS = {
  'player not found': 'Такого игрока на FACEIT нет. Проверь ник',
  'wrong password': 'Неверный пароль',
  'password must be 8-72 characters': 'Новый пароль должен быть от 8 до 72 символов',
}

const inputClass =
  'h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none focus:border-accent/60 placeholder:text-[#8A93A6]'
const buttonClass =
  'h-12 self-start rounded-xl bg-accent px-6 text-[15px] font-semibold text-[#06110E] disabled:opacity-60'

// Состояние одной формы: идёт ли запрос и что показать под ней ({ ok, text }).
function useForm() {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  async function run(action, okText) {
    setBusy(true)
    setMsg(null)
    try {
      await action()
      if (okText) setMsg({ ok: true, text: okText })
    } catch (err) {
      setMsg({ ok: false, text: ERRORS[err.message] ?? err.message })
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
  const [nick, setNick] = useState(me?.faceit_nickname ?? '')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deletePass, setDeletePass] = useState('')
  const nickForm = useForm()
  const passForm = useForm()
  const deleteForm = useForm()

  function saveNick(e) {
    e.preventDefault()
    nickForm.run(async () => {
      const out = await authed('/api/me/nickname', { method: 'PUT', body: { faceit_nickname: nick.trim() } })
      setNick(out.faceit_nickname)
      await refreshMe()
    }, 'Ник сохранён')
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
    }, 'Пароль изменён. На других устройствах нужно будет войти заново')
  }

  function deleteAccount(e) {
    e.preventDefault()
    deleteForm.run(async () => {
      await authed('/api/me', { method: 'DELETE', body: { password: deletePass } })
      logout()
      go('') // на главную
    })
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Настройки</h1>
        <p className="text-muted">{me?.email}</p>
      </div>

      <Card className="p-7">
        <form onSubmit={saveNick} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">Ник на FACEIT</h2>
          <p className="text-sm text-muted">
            По нему тебя видно в рейтинге друзей, и с ним работает кнопка «Сравнить» в профилях. Пустое поле — без ника.
          </p>
          <NickField value={nick} onChange={setNick} aria-label="Ник на FACEIT" placeholder="Ник на FACEIT"
            className={inputClass} />
          <button type="submit" disabled={nickForm.busy} className={buttonClass}>
            {nickForm.busy ? 'Проверяю…' : 'Сохранить'}
          </button>
          <Message msg={nickForm.msg} />
        </form>
      </Card>

      <Card className="p-7">
        <form onSubmit={changePassword} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">Пароль</h2>
          <label className="flex flex-col gap-2 text-sm text-muted">
            Текущий пароль
            <input type="password" required autoComplete="current-password" value={current}
              onChange={e => setCurrent(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            Новый пароль (от 8 символов)
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={next}
              onChange={e => setNext(e.target.value)} className={inputClass} />
          </label>
          <button type="submit" disabled={passForm.busy} className={buttonClass}>
            {passForm.busy ? 'Сохраняю…' : 'Сменить пароль'}
          </button>
          <Message msg={passForm.msg} />
        </form>
      </Card>

      <Card className="border-loss/25 p-7">
        <form onSubmit={deleteAccount} className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-bold">Удалить аккаунт</h2>
          <p className="text-sm text-muted">
            Удалятся почта, пароль и список друзей. Вернуть их будет нельзя.
          </p>
          {!deleting ? (
            <button type="button" onClick={() => setDeleting(true)}
              className="h-12 self-start rounded-xl border border-loss/40 px-6 text-[15px] font-semibold text-loss hover:bg-loss/10">
              Удалить аккаунт
            </button>
          ) : (
            <>
              <label className="flex flex-col gap-2 text-sm text-muted">
                Введи пароль, чтобы подтвердить
                <input type="password" required autoComplete="current-password" value={deletePass}
                  onChange={e => setDeletePass(e.target.value)} className={inputClass} />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={deleteForm.busy}
                  className="h-12 rounded-xl bg-loss px-6 text-[15px] font-semibold text-[#1A0609] disabled:opacity-60">
                  {deleteForm.busy ? 'Удаляю…' : 'Удалить навсегда'}
                </button>
                <button type="button" onClick={() => { setDeleting(false); setDeletePass('') }}
                  className="h-12 rounded-xl border border-white/10 px-6 text-[15px] text-soft hover:text-white">
                  Отмена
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
