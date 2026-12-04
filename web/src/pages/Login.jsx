import { useState } from 'react'
import { request } from '../api'
import { useAuth } from '../useAuth'
import { Card } from '../components/ui'
import { useT, useLang } from '../lang'

const T = {
  ru: {
    errors: {
      'invalid email or password': 'Неверный email или пароль',
      'email already registered': 'Этот email уже зарегистрирован',
      'password must be 8-72 characters': 'Пароль должен быть от 8 до 72 символов',
      'invalid email': 'Проверь email',
      'email domain does not accept mail': 'На этот адрес нельзя отправить письмо. Проверь, нет ли опечатки в почте',
    },
    resent: 'Отправили ещё раз. Если письма нет — проверь «Спам». Повторить можно через минуту.',
    checkMail: 'Проверь почту',
    checkSent: email => <>Мы отправили письмо на <span className="font-semibold text-white">{email}</span>. Открой ссылку из письма, чтобы подтвердить почту и войти. Ссылка действует 24 часа.</>,
    forgotSent: email => <>Если аккаунт с адресом <span className="font-semibold text-white">{email}</span> есть, мы отправили на него ссылку для нового пароля. Она действует 1 час.</>,
    noMail: 'Письма нет? Проверь папку «Спам».',
    resend: 'Отправить ещё раз',
    toLogin: 'Ко входу',
    titles: { login: 'Вход', register: 'Регистрация', forgot: 'Новый пароль' },
    buttons: { login: 'Войти', register: 'Создать аккаунт', forgot: 'Отправить ссылку' },
    forgotHint: 'Пришлём на почту ссылку, по которой можно задать новый пароль',
    loginHint: 'Чтобы добавлять друзей и сравнивать себя с ними',
    password: 'Пароль',
    realEmail: 'На почту придёт письмо — укажи настоящий адрес.',
    yourNick: 'Твой ник на FACEIT',
    nickPlaceholder: 'чтобы видеть себя в рейтинге',
    wait: 'Подожди…',
    forgot: 'Забыли пароль?',
    remembered: 'Вспомнил — ко входу',
  },
  en: {
    errors: {
      'invalid email or password': 'Wrong email or password',
      'email already registered': 'This email is already registered',
      'password must be 8-72 characters': 'Password must be 8–72 characters',
      'invalid email': 'Check your email',
      'email domain does not accept mail': 'We can’t send mail to this address. Check it for typos',
    },
    resent: 'Sent again. No email? Check your spam folder. You can retry in a minute.',
    checkMail: 'Check your inbox',
    checkSent: email => <>We sent an email to <span className="font-semibold text-white">{email}</span>. Open the link in it to verify your email and sign in. The link is valid for 24 hours.</>,
    forgotSent: email => <>If there’s an account for <span className="font-semibold text-white">{email}</span>, we’ve sent it a link to set a new password. It’s valid for 1 hour.</>,
    noMail: 'No email? Check your spam folder.',
    resend: 'Resend',
    toLogin: 'Back to sign in',
    titles: { login: 'Sign in', register: 'Sign up', forgot: 'New password' },
    buttons: { login: 'Sign in', register: 'Create account', forgot: 'Send link' },
    forgotHint: 'We’ll email you a link to set a new password',
    loginHint: 'To add friends and compare yourself with them',
    password: 'Password',
    realEmail: 'We’ll send you an email — use a real address.',
    yourNick: 'Your FACEIT nickname',
    nickPlaceholder: 'to see yourself on the leaderboard',
    wait: 'Please wait…',
    forgot: 'Forgot password?',
    remembered: 'Remembered it — back to sign in',
  },
}

const inputClass =
  'h-12 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none focus:border-accent/60'
const linkButton = 'inline-flex h-11 items-center text-sm font-semibold text-accent hover:underline'

// Экраны: login, register, forgot («Забыли пароль?»), check («Проверь почту»), forgot-sent.
export default function Login() {
  const { login, register } = useAuth()
  const t = useT(T)
  const { lang } = useLang()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  function go(next) {
    setMode(next)
    setError('')
    setNotice('')
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else if (mode === 'register') {
        await register(email, password, nickname, lang)
        go('check')
      } else if (mode === 'forgot') {
        await request('/api/forgot-password', { method: 'POST', body: { email } })
        go('forgot-sent')
      }
    } catch (err) {
      if (err.message === 'email not verified') {
        go('check') // пароль верный, но почта не подтверждена
      } else {
        setError(t.errors[err.message] ?? err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  async function resend() {
    setError('')
    setLoading(true)
    try {
      await request('/api/resend-verification', { method: 'POST', body: { email } })
      setNotice(t.resent)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (mode === 'check' || mode === 'forgot-sent') {
    const check = mode === 'check'
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
        <Card className="flex flex-col items-center gap-4 p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" />
            </svg>
          </span>
          <h1 className="font-display text-2xl font-extrabold">{t.checkMail}</h1>
          <p className="text-soft">
            {check ? t.checkSent(email) : t.forgotSent(email)}
          </p>
          <p className="text-sm text-muted">{t.noMail}</p>
          {notice && <p className="text-sm text-accent" role="status">{notice}</p>}
          {error && <p className="text-sm text-loss" role="alert">{error}</p>}
          <div className="flex flex-wrap justify-center gap-x-6">
            {check && (
              <button type="button" onClick={resend} disabled={loading} className={`${linkButton} disabled:opacity-60`}>
                {t.resend}
              </button>
            )}
            <button type="button" onClick={() => go('login')} className={linkButton}>{t.toLogin}</button>
          </div>
        </Card>
      </div>
    )
  }

  const titles = t.titles
  const buttons = t.buttons

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{titles[mode]}</h1>
        <p className="text-muted">
          {mode === 'forgot'
            ? t.forgotHint
            : t.loginHint}
        </p>
      </div>

      <Card className="flex flex-col gap-5 p-7">
        {mode !== 'forgot' && (
          <div role="tablist" className="flex gap-1 rounded-xl bg-white/[0.04] p-1">
            {[['login', titles.login], ['register', titles.register]].map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={mode === id}
                onClick={() => go(id)}
                className={`h-10 flex-1 rounded-lg text-sm font-medium ${mode === id ? 'bg-white/10 text-white' : 'text-muted'}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm text-muted">
            Email
            <input type="email" required autoComplete="email" value={email}
              onChange={e => setEmail(e.target.value)} className={inputClass} />
          </label>
          {mode !== 'forgot' && (
            <label className="flex flex-col gap-2 text-sm text-muted">
              {t.password}
              <input type="password" required minLength={8} maxLength={72}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password} onChange={e => setPassword(e.target.value)} className={inputClass} />
            </label>
          )}
          {mode === 'register' && (
            <>
              <p className="-mt-2 text-xs text-muted">{t.realEmail}</p>
              <label className="flex flex-col gap-2 text-sm text-muted">
                {t.yourNick}
                <input type="text" autoComplete="off" spellCheck={false} value={nickname} onChange={e => setNickname(e.target.value)}
                  placeholder={t.nickPlaceholder} className={`${inputClass} placeholder:text-[#8A93A6]`} />
              </label>
            </>
          )}

          {error && <p className="text-sm text-loss" role="alert">{error}</p>}

          <button type="submit" disabled={loading}
            className="mt-1 h-12 rounded-xl bg-accent text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {loading ? t.wait : buttons[mode]}
          </button>
        </form>

        {mode === 'login' && (
          <button type="button" onClick={() => go('forgot')} className={`${linkButton} self-center`}>{t.forgot}</button>
        )}
        {mode === 'forgot' && (
          <button type="button" onClick={() => go('login')} className={`${linkButton} self-center`}>{t.remembered}</button>
        )}
      </Card>
    </div>
  )
}
