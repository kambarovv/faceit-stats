import { useState } from 'react'
import { useAuth } from '../useAuth'
import { useT } from '../lang'
import { Card } from '../components/ui'
import NickField from '../components/NickField'
import PushSettings from '../components/PushSettings'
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
  uz: {
    title: 'Sozlamalar',
    errors: {
      'player not found': "FACEIT'da bunday o'yinchi yo'q. Nikni tekshir (katta va kichik harflar muhim)",
      'wrong password': "Parol noto'g'ri",
      'password must be 8-72 characters': "Yangi parol 8 tadan 72 tagacha belgidan iborat bo'lishi kerak",
      'nickname required': "Avval FACEIT nikingni kirit — xat sening o'yining haqida bo'ladi",
    },
    nickTitle: 'FACEIT nik',
    nickText: "Do'stlar reytingida seni shu nik bo'yicha ko'rishadi, profillardagi «Solishtirish» tugmasi ham u bilan ishlaydi. Bo'sh maydon — niksiz.",
    nickSaving: 'Tekshiryapman…',
    save: 'Saqlash',
    nickSaved: 'Nik saqlandi',
    digestTitle: 'Haftalik xat',
    digestText: "Har dushanba: haftalik ELO, nechta match o'ynab, nechtasini yutganing, K/D, ADR va haftaning eng yaxshi kartasi. Xatdan bir bosishda obunani bekor qilish mumkin.",
    digestLabel: 'Har dushanba xat yuborilsin',
    digestOn: 'Tayyor: birinchi xat dushanba kuni keladi',
    digestOff: "Xatlar o'chirilgan",
    passTitle: 'Parol',
    current: 'Joriy parol',
    next: 'Yangi parol (kamida 8 ta belgi)',
    passSaving: 'Saqlayapman…',
    passChange: "Parolni o'zgartirish",
    passChanged: "Parol o'zgartirildi. Boshqa qurilmalarda qayta kirish kerak bo'ladi",
    deleteTitle: "Akkauntni o'chirish",
    deleteText: "Pochta, parol va do'stlar ro'yxati o'chiriladi. Ularni qaytarib bo'lmaydi.",
    deleteConfirm: 'Tasdiqlash uchun parolni kirit',
    deleting: "O'chiryapman…",
    deleteForever: "Butunlay o'chirish",
    cancel: 'Bekor qilish',
  },
  uk: {
    title: 'Налаштування',
    errors: {
      'player not found': 'Такого гравця на FACEIT немає. Перевір нік (великі й малі літери важливі)',
      'wrong password': 'Невірний пароль',
      'password must be 8-72 characters': 'Новий пароль має бути від 8 до 72 символів',
      'nickname required': 'Спочатку вкажи нік на FACEIT — лист буде про твою гру',
    },
    nickTitle: 'Нік на FACEIT',
    nickText: 'За ним тебе видно в рейтингу друзів, і з ним працює кнопка «Порівняти» в профілях. Порожнє поле — без ніка.',
    nickSaving: 'Перевіряю…',
    save: 'Зберегти',
    nickSaved: 'Нік збережено',
    digestTitle: 'Щотижневий лист',
    digestText: 'Щопонеділка: ELO за тиждень, скільки матчів зіграв і виграв, K/D, ADR і найкраща карта тижня. Відписатися можна в один клік із листа.',
    digestLabel: 'Надсилати лист щопонеділка',
    digestOn: 'Готово: перший лист прийде в понеділок',
    digestOff: 'Листи вимкнено',
    passTitle: 'Пароль',
    current: 'Поточний пароль',
    next: 'Новий пароль (від 8 символів)',
    passSaving: 'Зберігаю…',
    passChange: 'Змінити пароль',
    passChanged: 'Пароль змінено. На інших пристроях доведеться увійти знову',
    deleteTitle: 'Видалити акаунт',
    deleteText: 'Буде видалено пошту, пароль і список друзів. Повернути їх не вийде.',
    deleteConfirm: 'Введи пароль, щоб підтвердити',
    deleting: 'Видаляю…',
    deleteForever: 'Видалити назавжди',
    cancel: 'Скасувати',
  },
  pt: {
    title: 'Configurações',
    errors: {
      'player not found': 'Esse jogador não existe no FACEIT. Confira o nick (maiúsculas e minúsculas fazem diferença)',
      'wrong password': 'Senha incorreta',
      'password must be 8-72 characters': 'A nova senha precisa ter de 8 a 72 caracteres',
      'nickname required': 'Primeiro adicione seu nick do FACEIT — o e-mail é sobre os seus jogos',
    },
    nickTitle: 'Nick no FACEIT',
    nickText: 'É por ele que seus amigos te veem no ranking, e o botão “Comparar” nos perfis usa ele. Deixe vazio para ficar sem nick.',
    nickSaving: 'Verificando…',
    save: 'Salvar',
    nickSaved: 'Nick salvo',
    digestTitle: 'E-mail semanal',
    digestText: 'Toda segunda-feira: sua variação de ELO na semana, partidas jogadas e vencidas, K/D, ADR e o melhor mapa da semana. Dá pra cancelar com um clique no próprio e-mail.',
    digestLabel: 'Me enviar o e-mail às segundas',
    digestOn: 'Pronto: o primeiro e-mail chega na segunda-feira',
    digestOff: 'E-mails desativados',
    passTitle: 'Senha',
    current: 'Senha atual',
    next: 'Nova senha (mín. 8 caracteres)',
    passSaving: 'Salvando…',
    passChange: 'Alterar senha',
    passChanged: 'Senha alterada. Você vai precisar entrar de novo nos outros dispositivos',
    deleteTitle: 'Excluir conta',
    deleteText: 'Seu e-mail, senha e lista de amigos serão excluídos. Não dá pra desfazer.',
    deleteConfirm: 'Digite sua senha para confirmar',
    deleting: 'Excluindo…',
    deleteForever: 'Excluir para sempre',
    cancel: 'Cancelar',
  },
  es: {
    title: 'Ajustes',
    errors: {
      'player not found': 'No existe ese jugador en FACEIT. Revisa el nick (distingue mayúsculas y minúsculas)',
      'wrong password': 'Contraseña incorrecta',
      'password must be 8-72 characters': 'La nueva contraseña debe tener entre 8 y 72 caracteres',
      'nickname required': 'Primero añade tu nick de FACEIT — el correo trata sobre tus partidas',
    },
    nickTitle: 'Nick de FACEIT',
    nickText: 'Tus amigos te ven con él en el ranking, y el botón «Comparar» de los perfiles lo usa. Déjalo vacío para no tener nick.',
    nickSaving: 'Comprobando…',
    save: 'Guardar',
    nickSaved: 'Nick guardado',
    digestTitle: 'Correo semanal',
    digestText: 'Cada lunes: tu cambio de ELO de la semana, partidas jugadas y ganadas, K/D, ADR y el mejor mapa de la semana. Puedes darte de baja con un clic desde el correo.',
    digestLabel: 'Envíame el correo los lunes',
    digestOn: 'Listo: el primer correo llegará el lunes',
    digestOff: 'Correos desactivados',
    passTitle: 'Contraseña',
    current: 'Contraseña actual',
    next: 'Nueva contraseña (mín. 8 caracteres)',
    passSaving: 'Guardando…',
    passChange: 'Cambiar contraseña',
    passChanged: 'Contraseña cambiada. Tendrás que volver a iniciar sesión en otros dispositivos',
    deleteTitle: 'Eliminar cuenta',
    deleteText: 'Se eliminarán tu correo, tu contraseña y tu lista de amigos. No se puede deshacer.',
    deleteConfirm: 'Escribe tu contraseña para confirmar',
    deleting: 'Eliminando…',
    deleteForever: 'Eliminar para siempre',
    cancel: 'Cancelar',
  },
  de: {
    title: 'Einstellungen',
    errors: {
      'player not found': 'Diesen Spieler gibt es auf FACEIT nicht. Prüf den Nickname (Groß- und Kleinschreibung zählt)',
      'wrong password': 'Falsches Passwort',
      'password must be 8-72 characters': 'Das neue Passwort muss 8 bis 72 Zeichen lang sein',
      'nickname required': 'Trag zuerst deinen FACEIT-Nickname ein — in der E-Mail geht es um deine Spiele',
    },
    nickTitle: 'FACEIT-Nickname',
    nickText: 'Darunter sehen dich Freunde in der Rangliste, und der „Vergleichen“-Button in Profilen nutzt ihn. Leer lassen = kein Nickname.',
    nickSaving: 'Wird geprüft…',
    save: 'Speichern',
    nickSaved: 'Nickname gespeichert',
    digestTitle: 'Wöchentliche E-Mail',
    digestText: 'Jeden Montag: deine ELO-Veränderung der Woche, gespielte und gewonnene Matches, K/D, ADR und die beste Map der Woche. Abmelden geht mit einem Klick in der E-Mail.',
    digestLabel: 'Schick mir montags die E-Mail',
    digestOn: 'Fertig: Die erste E-Mail kommt am Montag',
    digestOff: 'E-Mails ausgeschaltet',
    passTitle: 'Passwort',
    current: 'Aktuelles Passwort',
    next: 'Neues Passwort (mind. 8 Zeichen)',
    passSaving: 'Wird gespeichert…',
    passChange: 'Passwort ändern',
    passChanged: 'Passwort geändert. Auf anderen Geräten musst du dich neu anmelden',
    deleteTitle: 'Account löschen',
    deleteText: 'Deine E-Mail, dein Passwort und deine Freundesliste werden gelöscht. Das lässt sich nicht rückgängig machen.',
    deleteConfirm: 'Gib zur Bestätigung dein Passwort ein',
    deleting: 'Wird gelöscht…',
    deleteForever: 'Endgültig löschen',
    cancel: 'Abbrechen',
  },
  pl: {
    title: 'Ustawienia',
    errors: {
      'player not found': 'Nie ma takiego gracza na FACEIT. Sprawdź nick (wielkość liter ma znaczenie)',
      'wrong password': 'Złe hasło',
      'password must be 8-72 characters': 'Nowe hasło musi mieć od 8 do 72 znaków',
      'nickname required': 'Najpierw podaj swój nick na FACEIT — mail będzie o twojej grze',
    },
    nickTitle: 'Nick na FACEIT',
    nickText: 'Po nim widzą cię znajomi w rankingu i z niego korzysta przycisk „Porównaj” w profilach. Puste pole — bez nicku.',
    nickSaving: 'Sprawdzam…',
    save: 'Zapisz',
    nickSaved: 'Nick zapisany',
    digestTitle: 'Cotygodniowy mail',
    digestText: 'W każdy poniedziałek: ELO z tygodnia, ile meczów zagrałeś i wygrałeś, K/D, ADR i najlepsza mapa tygodnia. Wypisać się można jednym kliknięciem z maila.',
    digestLabel: 'Wysyłaj mi maila w poniedziałki',
    digestOn: 'Gotowe: pierwszy mail przyjdzie w poniedziałek',
    digestOff: 'Maile wyłączone',
    passTitle: 'Hasło',
    current: 'Obecne hasło',
    next: 'Nowe hasło (min. 8 znaków)',
    passSaving: 'Zapisuję…',
    passChange: 'Zmień hasło',
    passChanged: 'Hasło zmienione. Na innych urządzeniach trzeba będzie zalogować się ponownie',
    deleteTitle: 'Usuń konto',
    deleteText: 'Usuniemy e-mail, hasło i listę znajomych. Nie da się ich przywrócić.',
    deleteConfirm: 'Wpisz hasło, żeby potwierdzić',
    deleting: 'Usuwam…',
    deleteForever: 'Usuń na zawsze',
    cancel: 'Anuluj',
  },
  tr: {
    title: 'Ayarlar',
    errors: {
      'player not found': "FACEIT'te böyle bir oyuncu yok. Nicki kontrol et (büyük-küçük harf önemli)",
      'wrong password': 'Yanlış şifre',
      'password must be 8-72 characters': 'Yeni şifre 8 ile 72 karakter arasında olmalı',
      'nickname required': 'Önce FACEIT nickini ekle — e-posta senin maçlarınla ilgili',
    },
    nickTitle: 'FACEIT nicki',
    nickText: 'Arkadaşların seni sıralamada bununla görür, profillerdeki “Karşılaştır” butonu da bunu kullanır. Boş bırakırsan nick olmaz.',
    nickSaving: 'Kontrol ediliyor…',
    save: 'Kaydet',
    nickSaved: 'Nick kaydedildi',
    digestTitle: 'Haftalık e-posta',
    digestText: 'Her pazartesi: haftalık ELO değişimin, oynadığın ve kazandığın maçlar, K/D, ADR ve haftanın en iyi haritası. E-postadan tek tıkla abonelikten çıkabilirsin.',
    digestLabel: 'Pazartesileri bana e-posta gönder',
    digestOn: 'Tamam: ilk e-posta pazartesi gelecek',
    digestOff: 'E-postalar kapalı',
    passTitle: 'Şifre',
    current: 'Mevcut şifre',
    next: 'Yeni şifre (en az 8 karakter)',
    passSaving: 'Kaydediliyor…',
    passChange: 'Şifreyi değiştir',
    passChanged: 'Şifre değiştirildi. Diğer cihazlarda yeniden giriş yapman gerekecek',
    deleteTitle: 'Hesabı sil',
    deleteText: 'E-postan, şifren ve arkadaş listen silinecek. Bu geri alınamaz.',
    deleteConfirm: 'Onaylamak için şifreni gir',
    deleting: 'Siliniyor…',
    deleteForever: 'Kalıcı olarak sil',
    cancel: 'İptal',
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

      <Card className="p-5 sm:p-7">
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

      <Card className="flex flex-col gap-4 p-5 sm:p-7">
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

      <PushSettings />

      <Card className="p-5 sm:p-7">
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

      <Card className="border-loss/25 p-5 sm:p-7">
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
