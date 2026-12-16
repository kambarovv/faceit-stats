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
  uz: {
    errors: {
      'invalid email or password': "Email yoki parol noto'g'ri",
      'email already registered': "Bu email allaqachon ro'yxatdan o'tgan",
      'password must be 8-72 characters': "Parol 8 tadan 72 tagacha belgidan iborat bo'lishi kerak",
      'invalid email': 'Emailni tekshir',
      'email domain does not accept mail': "Bu manzilga xat yuborib bo'lmaydi. Pochtada xato yo'qligini tekshir",
    },
    resent: "Yana yubordik. Xat bo'lmasa — «Spam» papkasini tekshir. Bir daqiqadan keyin yana yuborish mumkin.",
    checkMail: 'Pochtangni tekshir',
    checkSent: email => <><span className="font-semibold text-white">{email}</span> manziliga xat yubordik. Pochtani tasdiqlash va kirish uchun xatdagi havolani och. Havola 24 soat amal qiladi.</>,
    forgotSent: email => <>Agar <span className="font-semibold text-white">{email}</span> manzilli akkaunt bor bo'lsa, unga yangi parol uchun havola yubordik. U 1 soat amal qiladi.</>,
    noMail: "Xat yo'qmi? «Spam» papkasini tekshir.",
    resend: 'Yana yuborish',
    toLogin: 'Kirishga qaytish',
    titles: { login: 'Kirish', register: "Ro'yxatdan o'tish", forgot: 'Yangi parol' },
    buttons: { login: 'Kirish', register: 'Akkaunt yaratish', forgot: 'Havola yuborish' },
    forgotHint: "Pochtangga yangi parol o'rnatish uchun havola yuboramiz",
    loginHint: "Do'st qo'shish va o'zingni ular bilan solishtirish uchun",
    password: 'Parol',
    realEmail: 'Pochtaga xat keladi — haqiqiy manzilni kirit.',
    yourNick: 'FACEIT dagi niking',
    nickPlaceholder: "o'zingni reytingda ko'rish uchun",
    wait: 'Biroz kut…',
    forgot: 'Parolni unutdingmi?',
    remembered: 'Esladim — kirishga',
  },
  uk: {
    errors: {
      'invalid email or password': 'Невірний email або пароль',
      'email already registered': 'Цей email уже зареєстровано',
      'password must be 8-72 characters': 'Пароль має бути від 8 до 72 символів',
      'invalid email': 'Перевір email',
      'email domain does not accept mail': 'На цю адресу не можна надіслати лист. Перевір, чи немає помилки в пошті',
    },
    resent: 'Надіслали ще раз. Якщо листа немає — перевір «Спам». Повторити можна за хвилину.',
    checkMail: 'Перевір пошту',
    checkSent: email => <>Ми надіслали лист на <span className="font-semibold text-white">{email}</span>. Відкрий посилання з листа, щоб підтвердити пошту й увійти. Посилання діє 24 години.</>,
    forgotSent: email => <>Якщо акаунт з адресою <span className="font-semibold text-white">{email}</span> існує, ми надіслали на нього посилання для нового пароля. Воно діє 1 годину.</>,
    noMail: 'Листа немає? Перевір папку «Спам».',
    resend: 'Надіслати ще раз',
    toLogin: 'До входу',
    titles: { login: 'Вхід', register: 'Реєстрація', forgot: 'Новий пароль' },
    buttons: { login: 'Увійти', register: 'Створити акаунт', forgot: 'Надіслати посилання' },
    forgotHint: 'Надішлемо на пошту посилання, за яким можна задати новий пароль',
    loginHint: 'Щоб додавати друзів і порівнювати себе з ними',
    password: 'Пароль',
    realEmail: 'На пошту прийде лист — вкажи справжню адресу.',
    yourNick: 'Твій нік на FACEIT',
    nickPlaceholder: 'щоб бачити себе в рейтингу',
    wait: 'Зачекай…',
    forgot: 'Забули пароль?',
    remembered: 'Згадав — до входу',
  },
  pt: {
    errors: {
      'invalid email or password': 'E-mail ou senha incorretos',
      'email already registered': 'Este e-mail já está cadastrado',
      'password must be 8-72 characters': 'A senha precisa ter de 8 a 72 caracteres',
      'invalid email': 'Confira seu e-mail',
      'email domain does not accept mail': 'Não dá pra enviar e-mail para esse endereço. Confira se não tem erro de digitação',
    },
    resent: 'Enviado de novo. Não chegou? Confira a pasta de spam. Dá pra tentar de novo em um minuto.',
    checkMail: 'Confira sua caixa de entrada',
    checkSent: email => <>Enviamos um e-mail para <span className="font-semibold text-white">{email}</span>. Abra o link dele para confirmar seu e-mail e entrar. O link vale por 24 horas.</>,
    forgotSent: email => <>Se existir uma conta com <span className="font-semibold text-white">{email}</span>, enviamos para ela um link para criar uma nova senha. Ele vale por 1 hora.</>,
    noMail: 'Não chegou? Confira a pasta de spam.',
    resend: 'Reenviar',
    toLogin: 'Voltar para o login',
    titles: { login: 'Entrar', register: 'Cadastro', forgot: 'Nova senha' },
    buttons: { login: 'Entrar', register: 'Criar conta', forgot: 'Enviar link' },
    forgotHint: 'Vamos te mandar por e-mail um link para criar uma nova senha',
    loginHint: 'Para adicionar amigos e se comparar com eles',
    password: 'Senha',
    realEmail: 'Você vai receber um e-mail — use um endereço real.',
    yourNick: 'Seu nick no FACEIT',
    nickPlaceholder: 'pra se ver no ranking',
    wait: 'Aguarde…',
    forgot: 'Esqueceu a senha?',
    remembered: 'Lembrei — voltar para o login',
  },
  es: {
    errors: {
      'invalid email or password': 'Email o contraseña incorrectos',
      'email already registered': 'Este email ya está registrado',
      'password must be 8-72 characters': 'La contraseña debe tener entre 8 y 72 caracteres',
      'invalid email': 'Revisa tu email',
      'email domain does not accept mail': 'No se puede enviar correo a esta dirección. Revisa si hay alguna errata',
    },
    resent: 'Enviado otra vez. ¿No llega? Revisa la carpeta de spam. Puedes reintentarlo en un minuto.',
    checkMail: 'Revisa tu correo',
    checkSent: email => <>Te enviamos un correo a <span className="font-semibold text-white">{email}</span>. Abre el enlace para confirmar tu email e iniciar sesión. El enlace es válido durante 24 horas.</>,
    forgotSent: email => <>Si existe una cuenta con <span className="font-semibold text-white">{email}</span>, le hemos enviado un enlace para crear una nueva contraseña. Es válido durante 1 hora.</>,
    noMail: '¿No llega el correo? Revisa la carpeta de spam.',
    resend: 'Reenviar',
    toLogin: 'Volver a iniciar sesión',
    titles: { login: 'Iniciar sesión', register: 'Registro', forgot: 'Nueva contraseña' },
    buttons: { login: 'Entrar', register: 'Crear cuenta', forgot: 'Enviar enlace' },
    forgotHint: 'Te enviaremos por correo un enlace para crear una nueva contraseña',
    loginHint: 'Para añadir amigos y compararte con ellos',
    password: 'Contraseña',
    realEmail: 'Te llegará un correo — usa una dirección real.',
    yourNick: 'Tu nick de FACEIT',
    nickPlaceholder: 'para verte en el ranking',
    wait: 'Espera…',
    forgot: '¿Olvidaste tu contraseña?',
    remembered: 'Ya me acuerdo — volver a iniciar sesión',
  },
  de: {
    errors: {
      'invalid email or password': 'Falsche E-Mail oder falsches Passwort',
      'email already registered': 'Diese E-Mail ist bereits registriert',
      'password must be 8-72 characters': 'Das Passwort muss 8 bis 72 Zeichen lang sein',
      'invalid email': 'Prüf deine E-Mail',
      'email domain does not accept mail': 'An diese Adresse kann keine Mail gesendet werden. Prüf sie auf Tippfehler',
    },
    resent: 'Nochmal gesendet. Keine Mail? Schau im Spam-Ordner nach. Erneut versuchen kannst du in einer Minute.',
    checkMail: 'Schau in dein Postfach',
    checkSent: email => <>Wir haben eine E-Mail an <span className="font-semibold text-white">{email}</span> geschickt. Öffne den Link darin, um deine E-Mail zu bestätigen und dich anzumelden. Der Link ist 24 Stunden gültig.</>,
    forgotSent: email => <>Falls es ein Konto mit <span className="font-semibold text-white">{email}</span> gibt, haben wir dorthin einen Link für ein neues Passwort geschickt. Er ist 1 Stunde gültig.</>,
    noMail: 'Keine Mail? Schau im Spam-Ordner nach.',
    resend: 'Erneut senden',
    toLogin: 'Zurück zur Anmeldung',
    titles: { login: 'Anmelden', register: 'Registrieren', forgot: 'Neues Passwort' },
    buttons: { login: 'Anmelden', register: 'Account erstellen', forgot: 'Link senden' },
    forgotHint: 'Wir schicken dir per E-Mail einen Link, mit dem du ein neues Passwort festlegen kannst',
    loginHint: 'Um Freunde hinzuzufügen und dich mit ihnen zu vergleichen',
    password: 'Passwort',
    realEmail: 'Du bekommst eine E-Mail — nimm eine echte Adresse.',
    yourNick: 'Dein FACEIT-Nickname',
    nickPlaceholder: 'um dich in der Rangliste zu sehen',
    wait: 'Moment…',
    forgot: 'Passwort vergessen?',
    remembered: 'Doch eingefallen — zur Anmeldung',
  },
  pl: {
    errors: {
      'invalid email or password': 'Zły e-mail lub hasło',
      'email already registered': 'Ten e-mail jest już zarejestrowany',
      'password must be 8-72 characters': 'Hasło musi mieć od 8 do 72 znaków',
      'invalid email': 'Sprawdź e-mail',
      'email domain does not accept mail': 'Na ten adres nie da się wysłać wiadomości. Sprawdź, czy nie ma literówki',
    },
    resent: 'Wysłaliśmy ponownie. Nie ma maila? Sprawdź folder „Spam”. Ponowić można za minutę.',
    checkMail: 'Sprawdź skrzynkę',
    checkSent: email => <>Wysłaliśmy maila na <span className="font-semibold text-white">{email}</span>. Otwórz link z wiadomości, żeby potwierdzić e-mail i się zalogować. Link jest ważny 24 godziny.</>,
    forgotSent: email => <>Jeśli istnieje konto z adresem <span className="font-semibold text-white">{email}</span>, wysłaliśmy na nie link do ustawienia nowego hasła. Jest ważny 1 godzinę.</>,
    noMail: 'Nie ma maila? Sprawdź folder „Spam”.',
    resend: 'Wyślij ponownie',
    toLogin: 'Do logowania',
    titles: { login: 'Logowanie', register: 'Rejestracja', forgot: 'Nowe hasło' },
    buttons: { login: 'Zaloguj się', register: 'Utwórz konto', forgot: 'Wyślij link' },
    forgotHint: 'Wyślemy ci maila z linkiem do ustawienia nowego hasła',
    loginHint: 'Żeby dodawać znajomych i porównywać się z nimi',
    password: 'Hasło',
    realEmail: 'Przyjdzie do ciebie mail — podaj prawdziwy adres.',
    yourNick: 'Twój nick na FACEIT',
    nickPlaceholder: 'żeby widzieć siebie w rankingu',
    wait: 'Chwila…',
    forgot: 'Nie pamiętasz hasła?',
    remembered: 'Przypomniałem sobie — do logowania',
  },
  tr: {
    errors: {
      'invalid email or password': 'E-posta veya şifre yanlış',
      'email already registered': 'Bu e-posta zaten kayıtlı',
      'password must be 8-72 characters': 'Şifre 8 ile 72 karakter arasında olmalı',
      'invalid email': 'E-postanı kontrol et',
      'email domain does not accept mail': 'Bu adrese e-posta gönderilemiyor. Yazım hatası olup olmadığını kontrol et',
    },
    resent: 'Tekrar gönderdik. E-posta gelmedi mi? Spam klasörünü kontrol et. Bir dakika sonra tekrar deneyebilirsin.',
    checkMail: 'Gelen kutunu kontrol et',
    checkSent: email => <><span className="font-semibold text-white">{email}</span> adresine bir e-posta gönderdik. E-postanı doğrulayıp giriş yapmak için içindeki linki aç. Link 24 saat geçerli.</>,
    forgotSent: email => <><span className="font-semibold text-white">{email}</span> adresine ait bir hesap varsa, ona yeni şifre belirleme linki gönderdik. Link 1 saat geçerli.</>,
    noMail: 'E-posta gelmedi mi? Spam klasörünü kontrol et.',
    resend: 'Tekrar gönder',
    toLogin: 'Girişe dön',
    titles: { login: 'Giriş', register: 'Kayıt ol', forgot: 'Yeni şifre' },
    buttons: { login: 'Giriş yap', register: 'Hesap oluştur', forgot: 'Link gönder' },
    forgotHint: 'Yeni şifre belirlemen için e-postana bir link göndereceğiz',
    loginHint: 'Arkadaş eklemek ve kendini onlarla karşılaştırmak için',
    password: 'Şifre',
    realEmail: 'Sana bir e-posta gelecek — gerçek bir adres gir.',
    yourNick: 'FACEIT nickin',
    nickPlaceholder: 'kendini sıralamada görmek için',
    wait: 'Bekle…',
    forgot: 'Şifreni mi unuttun?',
    remembered: 'Hatırladım — girişe dön',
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
        <Card className="flex flex-col items-center gap-4 p-6 sm:p-8 text-center">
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

      <Card className="flex flex-col gap-5 p-5 sm:p-7">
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
