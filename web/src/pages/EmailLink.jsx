import { useEffect, useRef, useState } from 'react'
import { request } from '../api'
import { Card } from '../components/ui'
import { useAuth } from '../useAuth'

// Код из ссылки письма не должен оставаться в адресной строке и истории браузера.
// Адрес очищаем целиком: replaceState не вызывает hashchange, поэтому экран не сменится,
// а ссылка «#friends» потом сработает (адрес действительно изменится).
function hideTokenFromURL() {
  window.history.replaceState(null, '', window.location.pathname)
}

const inputClass =
  'h-12 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none focus:border-accent/60'

function Done({ title, text, action, failed = false }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
      <Card className="flex flex-col items-center gap-4 p-8 text-center">
        <h1 className={`font-display text-2xl font-extrabold ${failed ? 'text-loss' : ''}`}>{title}</h1>
        <p className="text-soft">{text}</p>
        <a href="#friends" className="flex h-12 items-center rounded-xl bg-accent px-6 text-[15px] font-semibold text-[#06110E]">
          {action}
        </a>
      </Card>
    </div>
  )
}

// #verify/<код> — подтверждение почты. Сервер сразу выдаёт токен входа.
export function VerifyEmail({ token }) {
  const { signIn } = useAuth()
  const [state, setState] = useState('loading')
  // Код одноразовый. В режиме разработки React запускает эффект дважды — второй запрос
  // «сжёг» бы уже использованный код и показал ошибку. useRef помнит, что запрос уже ушёл.
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    request('/api/verify-email', { method: 'POST', body: { token } })
      .then(d => { signIn(d.token); setState('ok') })
      .catch(() => setState('error'))
      .finally(hideTokenFromURL)
  }, [token, signIn])

  if (state === 'loading') return <p className="pt-6 text-center text-muted">Подтверждаю почту…</p>
  if (state === 'error') {
    return <Done failed action="Ко входу" title="Ссылка не сработала"
      text="Она устарела или уже использована. Войди с паролем — если почта ещё не подтверждена, сайт предложит отправить письмо ещё раз." />
  }
  return <Done action="Перейти к друзьям" title="Почта подтверждена" text="Готово, ты вошёл в аккаунт. Добавляй друзей и сравнивай статистику." />
}

// #reset/<код> — форма нового пароля.
export function ResetPassword({ token }) {
  const { token: session, logout } = useAuth()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    if (password !== repeat) {
      setError('Пароли не совпадают')
      return
    }
    setError('')
    setLoading(true)
    try {
      await request('/api/reset-password', { method: 'POST', body: { token, password } })
      if (session) logout() // старый вход после смены пароля всё равно больше не действует
      hideTokenFromURL()
      setDone(true)
    } catch (err) {
      setError(err.message === 'link invalid or expired'
        ? 'Ссылка устарела или уже использована. Запроси новую через «Забыли пароль?».'
        : err.message === 'password must be 8-72 characters' ? 'Пароль должен быть от 8 до 72 символов' : err.message)
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return <Done action="Ко входу" title="Пароль изменён"
      text="Теперь войди с новым паролем. Старые входы на других устройствах завершены." />
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Новый пароль</h1>
        <p className="text-muted">От 8 до 72 символов</p>
      </div>
      <Card className="p-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm text-muted">
            Новый пароль
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password"
              value={password} onChange={e => setPassword(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            Ещё раз
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password"
              value={repeat} onChange={e => setRepeat(e.target.value)} className={inputClass} />
          </label>
          {error && <p className="text-sm text-loss" role="alert">{error}</p>}
          <button type="submit" disabled={loading}
            className="mt-1 h-12 rounded-xl bg-accent text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {loading ? 'Сохраняю…' : 'Сохранить пароль'}
          </button>
        </form>
      </Card>
    </div>
  )
}
