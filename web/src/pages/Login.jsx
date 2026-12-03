import { useState } from 'react'
import { useAuth } from '../useAuth'
import { Card } from '../components/ui'

const ERRORS = {
  'invalid email or password': 'Неверный email или пароль',
  'email already registered': 'Этот email уже зарегистрирован',
  'password must be 8-72 characters': 'Пароль должен быть от 8 до 72 символов',
  'invalid email': 'Проверь email',
}

const inputClass =
  'h-12 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none focus:border-accent/60'

export default function Login() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(email, password, nickname)
      }
    } catch (err) {
      setError(ERRORS[err.message] ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </h1>
        <p className="text-muted">Чтобы добавлять друзей и сравнивать себя с ними</p>
      </div>

      <Card className="flex flex-col gap-5 p-7">
        <div role="tablist" className="flex gap-1 rounded-xl bg-white/[0.04] p-1">
          {[['login', 'Вход'], ['register', 'Регистрация']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={mode === id}
              onClick={() => { setMode(id); setError('') }}
              className={`h-10 flex-1 rounded-lg text-sm font-medium ${mode === id ? 'bg-white/10 text-white' : 'text-muted'}`}>
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm text-muted">
            Email
            <input type="email" required autoComplete="email" value={email}
              onChange={e => setEmail(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            Пароль
            <input type="password" required minLength={8} maxLength={72}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password} onChange={e => setPassword(e.target.value)} className={inputClass} />
          </label>
          {mode === 'register' && (
            <label className="flex flex-col gap-2 text-sm text-muted">
              Твой ник на FACEIT
              <input type="text" autoComplete="off" spellCheck={false} value={nickname} onChange={e => setNickname(e.target.value)}
                placeholder="чтобы видеть себя в рейтинге" className={`${inputClass} placeholder:text-[#8A93A6]`} />
            </label>
          )}

          {error && <p className="text-sm text-[#FF9B8A]" role="alert">{error}</p>}

          <button type="submit" disabled={loading}
            className="mt-1 h-12 rounded-xl bg-accent text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {loading ? 'Подожди…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>
      </Card>
    </div>
  )
}
