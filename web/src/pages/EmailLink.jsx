import { useEffect, useRef, useState } from 'react'
import { request } from '../api'
import { Card } from '../components/ui'
import { pageHref } from '../route'
import { useAuth } from '../useAuth'
import { useT } from '../lang'

// Код из ссылки письма не должен оставаться в адресной строке и истории браузера.
// Адрес очищаем целиком: replaceState не вызывает hashchange, поэтому экран не сменится,
// а ссылка «#friends» потом сработает (адрес действительно изменится).
function hideTokenFromURL() {
  window.history.replaceState(null, '', window.location.pathname)
}

const T = {
  ru: {
    verifying: 'Подтверждаю почту…',
    toLogin: 'Ко входу',
    linkFailed: 'Ссылка не сработала',
    linkFailedText: 'Она устарела или уже использована. Войди с паролем — если почта ещё не подтверждена, сайт предложит отправить письмо ещё раз.',
    toFriends: 'Перейти к друзьям',
    verified: 'Почта подтверждена',
    verifiedText: 'Готово, ты вошёл в аккаунт. Добавляй друзей и сравнивай статистику.',
    mismatch: 'Пароли не совпадают',
    errors: {
      'link invalid or expired': 'Ссылка устарела или уже использована. Запроси новую через «Забыли пароль?».',
      'password must be 8-72 characters': 'Пароль должен быть от 8 до 72 символов',
    },
    changed: 'Пароль изменён',
    changedText: 'Теперь войди с новым паролем. Старые входы на других устройствах завершены.',
    newPassword: 'Новый пароль',
    hint: 'От 8 до 72 символов',
    repeat: 'Ещё раз',
    saving: 'Сохраняю…',
    save: 'Сохранить пароль',
  },
  en: {
    verifying: 'Verifying your email…',
    toLogin: 'Go to sign in',
    linkFailed: 'This link didn’t work',
    linkFailedText: 'It has expired or was already used. Sign in with your password — if your email isn’t verified yet, we’ll offer to resend the email.',
    toFriends: 'Go to friends',
    verified: 'Email verified',
    verifiedText: 'All set, you’re signed in. Add friends and compare stats.',
    mismatch: 'Passwords don’t match',
    errors: {
      'link invalid or expired': 'This link has expired or was already used. Request a new one via “Forgot password?”.',
      'password must be 8-72 characters': 'Password must be 8–72 characters',
    },
    changed: 'Password changed',
    changedText: 'Now sign in with your new password. You’ve been signed out on other devices.',
    newPassword: 'New password',
    hint: '8 to 72 characters',
    repeat: 'Repeat password',
    saving: 'Saving…',
    save: 'Save password',
  },
  uz: {
    verifying: 'Pochta tasdiqlanmoqda…',
    toLogin: 'Kirishga',
    linkFailed: 'Havola ishlamadi',
    linkFailedText: "Uning muddati o'tgan yoki u allaqachon ishlatilgan. Parol bilan kir — agar pochta hali tasdiqlanmagan bo'lsa, sayt xatni qayta yuborishni taklif qiladi.",
    toFriends: "Do'stlarga o'tish",
    verified: 'Pochta tasdiqlandi',
    verifiedText: "Tayyor, akkauntga kirding. Do'stlarni qo'sh va statistikani solishtir.",
    mismatch: 'Parollar mos kelmadi',
    errors: {
      'link invalid or expired': "Havola eskirgan yoki allaqachon ishlatilgan. «Parolni unutdingmi?» orqali yangisini so'ra.",
      'password must be 8-72 characters': "Parol 8 tadan 72 tagacha belgidan iborat bo'lishi kerak",
    },
    changed: "Parol o'zgartirildi",
    changedText: 'Endi yangi parol bilan kir. Boshqa qurilmalardagi eski kirishlar yakunlandi.',
    newPassword: 'Yangi parol',
    hint: '8 tadan 72 tagacha belgi',
    repeat: 'Parolni takrorla',
    saving: 'Saqlanmoqda…',
    save: 'Parolni saqlash',
  },
  uk: {
    verifying: 'Підтверджую пошту…',
    toLogin: 'До входу',
    linkFailed: 'Посилання не спрацювало',
    linkFailedText: 'Воно застаріло або вже використане. Увійди з паролем — якщо пошту ще не підтверджено, сайт запропонує надіслати лист ще раз.',
    toFriends: 'Перейти до друзів',
    verified: 'Пошту підтверджено',
    verifiedText: 'Готово, ти увійшов в акаунт. Додавай друзів і порівнюй статистику.',
    mismatch: 'Паролі не збігаються',
    errors: {
      'link invalid or expired': 'Посилання застаріло або вже використане. Запроси нове через «Забули пароль?».',
      'password must be 8-72 characters': 'Пароль має бути від 8 до 72 символів',
    },
    changed: 'Пароль змінено',
    changedText: 'Тепер увійди з новим паролем. Старі входи на інших пристроях завершено.',
    newPassword: 'Новий пароль',
    hint: 'Від 8 до 72 символів',
    repeat: 'Ще раз',
    saving: 'Зберігаю…',
    save: 'Зберегти пароль',
  },
  pt: {
    verifying: 'Confirmando seu e-mail…',
    toLogin: 'Ir para o login',
    linkFailed: 'Esse link não funcionou',
    linkFailedText: 'Ele expirou ou já foi usado. Entre com sua senha — se o seu e-mail ainda não estiver confirmado, vamos oferecer reenviar o e-mail.',
    toFriends: 'Ir para amigos',
    verified: 'E-mail confirmado',
    verifiedText: 'Pronto, você entrou na sua conta. Adicione amigos e compare estatísticas.',
    mismatch: 'As senhas não coincidem',
    errors: {
      'link invalid or expired': 'Esse link expirou ou já foi usado. Peça um novo em “Esqueceu a senha?”.',
      'password must be 8-72 characters': 'A senha deve ter de 8 a 72 caracteres',
    },
    changed: 'Senha alterada',
    changedText: 'Agora entre com a nova senha. Você foi desconectado dos outros dispositivos.',
    newPassword: 'Nova senha',
    hint: 'De 8 a 72 caracteres',
    repeat: 'Repita a senha',
    saving: 'Salvando…',
    save: 'Salvar senha',
  },
  es: {
    verifying: 'Verificando tu correo…',
    toLogin: 'Ir a iniciar sesión',
    linkFailed: 'El enlace no funcionó',
    linkFailedText: 'Ha caducado o ya se usó. Inicia sesión con tu contraseña — si tu correo aún no está verificado, te ofreceremos reenviar el correo.',
    toFriends: 'Ir a amigos',
    verified: 'Correo verificado',
    verifiedText: 'Listo, ya iniciaste sesión. Añade amigos y compara estadísticas.',
    mismatch: 'Las contraseñas no coinciden',
    errors: {
      'link invalid or expired': 'El enlace ha caducado o ya se usó. Pide uno nuevo en «¿Olvidaste tu contraseña?».',
      'password must be 8-72 characters': 'La contraseña debe tener entre 8 y 72 caracteres',
    },
    changed: 'Contraseña cambiada',
    changedText: 'Ahora inicia sesión con tu nueva contraseña. Se cerró tu sesión en los otros dispositivos.',
    newPassword: 'Nueva contraseña',
    hint: 'De 8 a 72 caracteres',
    repeat: 'Repite la contraseña',
    saving: 'Guardando…',
    save: 'Guardar contraseña',
  },
  de: {
    verifying: 'E-Mail wird bestätigt…',
    toLogin: 'Zur Anmeldung',
    linkFailed: 'Der Link hat nicht funktioniert',
    linkFailedText: 'Er ist abgelaufen oder wurde schon benutzt. Melde dich mit deinem Passwort an — wenn deine E-Mail noch nicht bestätigt ist, bieten wir dir an, die Mail erneut zu senden.',
    toFriends: 'Zu den Freunden',
    verified: 'E-Mail bestätigt',
    verifiedText: 'Fertig, du bist angemeldet. Füge Freunde hinzu und vergleiche Stats.',
    mismatch: 'Die Passwörter stimmen nicht überein',
    errors: {
      'link invalid or expired': 'Der Link ist abgelaufen oder wurde schon benutzt. Fordere über „Passwort vergessen?“ einen neuen an.',
      'password must be 8-72 characters': 'Das Passwort muss 8–72 Zeichen lang sein',
    },
    changed: 'Passwort geändert',
    changedText: 'Melde dich jetzt mit dem neuen Passwort an. Auf anderen Geräten wurdest du abgemeldet.',
    newPassword: 'Neues Passwort',
    hint: '8 bis 72 Zeichen',
    repeat: 'Passwort wiederholen',
    saving: 'Speichern…',
    save: 'Passwort speichern',
  },
  pl: {
    verifying: 'Potwierdzam e-mail…',
    toLogin: 'Do logowania',
    linkFailed: 'Link nie zadziałał',
    linkFailedText: 'Wygasł albo został już użyty. Zaloguj się hasłem — jeśli e-mail nie jest jeszcze potwierdzony, zaproponujemy ponowne wysłanie wiadomości.',
    toFriends: 'Przejdź do znajomych',
    verified: 'E-mail potwierdzony',
    verifiedText: 'Gotowe, jesteś zalogowany. Dodawaj znajomych i porównuj statystyki.',
    mismatch: 'Hasła się nie zgadzają',
    errors: {
      'link invalid or expired': 'Link wygasł albo został już użyty. Poproś o nowy przez „Nie pamiętasz hasła?”.',
      'password must be 8-72 characters': 'Hasło musi mieć od 8 do 72 znaków',
    },
    changed: 'Hasło zmienione',
    changedText: 'Teraz zaloguj się nowym hasłem. Na innych urządzeniach zostałeś wylogowany.',
    newPassword: 'Nowe hasło',
    hint: 'Od 8 do 72 znaków',
    repeat: 'Powtórz hasło',
    saving: 'Zapisuję…',
    save: 'Zapisz hasło',
  },
  tr: {
    verifying: 'E-posta doğrulanıyor…',
    toLogin: 'Girişe git',
    linkFailed: 'Bağlantı çalışmadı',
    linkFailedText: 'Süresi dolmuş ya da zaten kullanılmış. Şifrenle giriş yap — e-postan henüz doğrulanmadıysa, e-postayı tekrar göndermeyi teklif ederiz.',
    toFriends: 'Arkadaşlara git',
    verified: 'E-posta doğrulandı',
    verifiedText: 'Tamamdır, giriş yaptın. Arkadaş ekle ve istatistikleri karşılaştır.',
    mismatch: 'Şifreler eşleşmiyor',
    errors: {
      'link invalid or expired': 'Bağlantının süresi dolmuş ya da zaten kullanılmış. “Şifreni mi unuttun?” ile yenisini iste.',
      'password must be 8-72 characters': 'Şifre 8–72 karakter olmalı',
    },
    changed: 'Şifre değiştirildi',
    changedText: 'Şimdi yeni şifrenle giriş yap. Diğer cihazlardaki oturumların kapatıldı.',
    newPassword: 'Yeni şifre',
    hint: '8 ile 72 karakter arası',
    repeat: 'Şifreyi tekrarla',
    saving: 'Kaydediliyor…',
    save: 'Şifreyi kaydet',
  },
}

const inputClass =
  'h-12 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-white outline-none focus:border-accent/60'

function Done({ title, text, action, failed = false }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
      <Card className="flex flex-col items-center gap-4 p-6 sm:p-8 text-center">
        <h1 className={`font-display text-2xl font-extrabold ${failed ? 'text-loss' : ''}`}>{title}</h1>
        <p className="text-soft">{text}</p>
        <a href={pageHref('friends')} className="flex h-12 items-center rounded-xl bg-accent px-6 text-[15px] font-semibold text-[#06110E]">
          {action}
        </a>
      </Card>
    </div>
  )
}

// #verify/<код> — подтверждение почты. Сервер сразу выдаёт токен входа.
export function VerifyEmail({ token }) {
  const { signIn } = useAuth()
  const t = useT(T)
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

  if (state === 'loading') return <p className="pt-6 text-center text-muted">{t.verifying}</p>
  if (state === 'error') {
    return <Done failed action={t.toLogin} title={t.linkFailed} text={t.linkFailedText} />
  }
  return <Done action={t.toFriends} title={t.verified} text={t.verifiedText} />
}

// #reset/<код> — форма нового пароля.
export function ResetPassword({ token }) {
  const { token: session, logout } = useAuth()
  const t = useT(T)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    if (password !== repeat) {
      setError(t.mismatch)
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
      setError(t.errors[err.message] ?? err.message)
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return <Done action={t.toLogin} title={t.changed} text={t.changedText} />
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 pt-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{t.newPassword}</h1>
        <p className="text-muted">{t.hint}</p>
      </div>
      <Card className="p-5 sm:p-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-sm text-muted">
            {t.newPassword}
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password"
              value={password} onChange={e => setPassword(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-muted">
            {t.repeat}
            <input type="password" required minLength={8} maxLength={72} autoComplete="new-password"
              value={repeat} onChange={e => setRepeat(e.target.value)} className={inputClass} />
          </label>
          {error && <p className="text-sm text-loss" role="alert">{error}</p>}
          <button type="submit" disabled={loading}
            className="mt-1 h-12 rounded-xl bg-accent text-[15px] font-semibold text-[#06110E] disabled:opacity-60">
            {loading ? t.saving : t.save}
          </button>
        </form>
      </Card>
    </div>
  )
}
