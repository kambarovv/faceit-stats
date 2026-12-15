package handlers

import "strings"

// Тексты писем на всех языках сайта. %s в тексте — место для ссылки.
// Добавляешь письмо — добавь его во все языки.

type letter struct {
	subject string
	body    string
}

const (
	letterVerify          = "verify"           // подтверждение почты
	letterReset           = "reset"            // сброс пароля
	letterPasswordReset   = "password_reset"   // «пароль изменён» после сброса по ссылке
	letterPasswordChanged = "password_changed" // «пароль изменён» в настройках
)

var letters = map[string]map[string]letter{
	"ru": {
		letterVerify: {"Подтверди почту — CS2 Form",
			"Привет!\n\nЧтобы закончить регистрацию на CS2 Form, открой ссылку:\n\n%s\n\nСсылка действует 24 часа. Если ты не регистрировался — просто удали это письмо."},
		letterReset: {"Сброс пароля — CS2 Form",
			"Привет!\n\nКто-то (надеемся, ты) попросил сбросить пароль на CS2 Form. Чтобы задать новый, открой ссылку:\n\n%s\n\nСсылка действует 1 час и сработает один раз. Если это был не ты — ничего не делай, пароль останется прежним."},
		letterPasswordReset: {"Пароль изменён — CS2 Form",
			"Привет!\n\nПароль от твоего аккаунта на CS2 Form только что изменён. Все старые входы на других устройствах завершены.\n\nЕсли это был не ты — сразу восстанови пароль через «Забыли пароль?» на странице входа."},
		letterPasswordChanged: {"Пароль изменён — CS2 Form",
			"Привет!\n\nПароль от твоего аккаунта на CS2 Form только что изменён в настройках. Все входы на других устройствах завершены.\n\nЕсли это был не ты — сразу восстанови пароль через «Забыли пароль?» на странице входа."},
	},
	"en": {
		letterVerify: {"Confirm your email — CS2 Form",
			"Hi!\n\nTo finish signing up for CS2 Form, open this link:\n\n%s\n\nThe link is valid for 24 hours. If you didn't sign up, just delete this email."},
		letterReset: {"Password reset — CS2 Form",
			"Hi!\n\nSomeone (hopefully you) asked to reset the password for CS2 Form. To set a new one, open this link:\n\n%s\n\nThe link is valid for 1 hour and works once. If it wasn't you, do nothing — your password stays the same."},
		letterPasswordReset: {"Password changed — CS2 Form",
			"Hi!\n\nThe password for your CS2 Form account was just changed. You've been signed out on all other devices.\n\nIf it wasn't you, reset your password right away with \"Forgot password?\" on the sign-in page."},
		letterPasswordChanged: {"Password changed — CS2 Form",
			"Hi!\n\nThe password for your CS2 Form account was just changed in settings. You've been signed out on all other devices.\n\nIf it wasn't you, reset your password right away with \"Forgot password?\" on the sign-in page."},
	},
	"uz": {
		letterVerify: {"Pochtangni tasdiqla — CS2 Form",
			"Salom!\n\nCS2 Form'da ro'yxatdan o'tishni yakunlash uchun havolani och:\n\n%s\n\nHavola 24 soat amal qiladi. Agar sen ro'yxatdan o'tmagan bo'lsang, bu xatni shunchaki o'chirib tashla."},
		letterReset: {"Parolni tiklash — CS2 Form",
			"Salom!\n\nKimdir (umid qilamizki, sen) CS2 Form'dagi parolni tiklashni so'radi. Yangi parol o'rnatish uchun havolani och:\n\n%s\n\nHavola 1 soat amal qiladi va faqat bir marta ishlaydi. Agar bu sen bo'lmasang, hech narsa qilma — parol o'zgarmaydi."},
		letterPasswordReset: {"Parol o'zgartirildi — CS2 Form",
			"Salom!\n\nCS2 Form'dagi akkaunting paroli hozirgina o'zgartirildi. Boshqa qurilmalardagi barcha eski kirishlar yakunlandi.\n\nAgar bu sen bo'lmasang, kirish sahifasidagi \"Parolni unutdingmi?\" orqali darhol parolni tikla."},
		letterPasswordChanged: {"Parol o'zgartirildi — CS2 Form",
			"Salom!\n\nCS2 Form'dagi akkaunting paroli hozirgina sozlamalarda o'zgartirildi. Boshqa qurilmalardagi barcha kirishlar yakunlandi.\n\nAgar bu sen bo'lmasang, kirish sahifasidagi \"Parolni unutdingmi?\" orqali darhol parolni tikla."},
	},
	"uk": {
		letterVerify: {"Підтвердь пошту — CS2 Form",
			"Привіт!\n\nЩоб завершити реєстрацію на CS2 Form, відкрий посилання:\n\n%s\n\nПосилання діє 24 години. Якщо ти не реєструвався — просто видали цей лист."},
		letterReset: {"Скидання пароля — CS2 Form",
			"Привіт!\n\nХтось (сподіваємося, ти) попросив скинути пароль на CS2 Form. Щоб задати новий, відкрий посилання:\n\n%s\n\nПосилання діє 1 годину і спрацює один раз. Якщо це був не ти — нічого не роби, пароль залишиться попереднім."},
		letterPasswordReset: {"Пароль змінено — CS2 Form",
			"Привіт!\n\nПароль від твого акаунта на CS2 Form щойно змінено. Усі старі входи на інших пристроях завершено.\n\nЯкщо це був не ти — одразу віднови пароль через «Забули пароль?» на сторінці входу."},
		letterPasswordChanged: {"Пароль змінено — CS2 Form",
			"Привіт!\n\nПароль від твого акаунта на CS2 Form щойно змінено в налаштуваннях. Усі входи на інших пристроях завершено.\n\nЯкщо це був не ти — одразу віднови пароль через «Забули пароль?» на сторінці входу."},
	},
	"pt": {
		letterVerify: {"Confirme seu e-mail — CS2 Form",
			"Oi!\n\nPara terminar seu cadastro no CS2 Form, abra este link:\n\n%s\n\nO link vale por 24 horas. Se você não se cadastrou, é só apagar este e-mail."},
		letterReset: {"Redefinição de senha — CS2 Form",
			"Oi!\n\nAlguém (esperamos que você) pediu para redefinir a senha do CS2 Form. Para criar uma nova, abra este link:\n\n%s\n\nO link vale por 1 hora e funciona uma única vez. Se não foi você, não faça nada — sua senha continua a mesma."},
		letterPasswordReset: {"Senha alterada — CS2 Form",
			"Oi!\n\nA senha da sua conta no CS2 Form acabou de ser alterada. Você foi desconectado de todos os outros dispositivos.\n\nSe não foi você, redefina a senha agora mesmo em \"Esqueceu a senha?\" na página de login."},
		letterPasswordChanged: {"Senha alterada — CS2 Form",
			"Oi!\n\nA senha da sua conta no CS2 Form acabou de ser alterada nas configurações. Você foi desconectado de todos os outros dispositivos.\n\nSe não foi você, redefina a senha agora mesmo em \"Esqueceu a senha?\" na página de login."},
	},
	"es": {
		letterVerify: {"Confirma tu correo — CS2 Form",
			"¡Hola!\n\nPara terminar tu registro en CS2 Form, abre este enlace:\n\n%s\n\nEl enlace es válido durante 24 horas. Si no te registraste, simplemente borra este correo."},
		letterReset: {"Restablecer contraseña — CS2 Form",
			"¡Hola!\n\nAlguien (esperamos que tú) pidió restablecer la contraseña de CS2 Form. Para crear una nueva, abre este enlace:\n\n%s\n\nEl enlace es válido durante 1 hora y funciona una sola vez. Si no fuiste tú, no hagas nada: tu contraseña seguirá igual."},
		letterPasswordReset: {"Contraseña cambiada — CS2 Form",
			"¡Hola!\n\nLa contraseña de tu cuenta de CS2 Form se acaba de cambiar. Se cerró tu sesión en todos los demás dispositivos.\n\nSi no fuiste tú, restablece la contraseña ahora mismo con «¿Olvidaste tu contraseña?» en la página de inicio de sesión."},
		letterPasswordChanged: {"Contraseña cambiada — CS2 Form",
			"¡Hola!\n\nLa contraseña de tu cuenta de CS2 Form se acaba de cambiar en los ajustes. Se cerró tu sesión en todos los demás dispositivos.\n\nSi no fuiste tú, restablece la contraseña ahora mismo con «¿Olvidaste tu contraseña?» en la página de inicio de sesión."},
	},
	"de": {
		letterVerify: {"Bestätige deine E-Mail — CS2 Form",
			"Hi!\n\nUm deine Registrierung bei CS2 Form abzuschließen, öffne diesen Link:\n\n%s\n\nDer Link ist 24 Stunden gültig. Wenn du dich nicht registriert hast, lösch diese E-Mail einfach."},
		letterReset: {"Passwort zurücksetzen — CS2 Form",
			"Hi!\n\nJemand (hoffentlich du) möchte das Passwort für CS2 Form zurücksetzen. Um ein neues festzulegen, öffne diesen Link:\n\n%s\n\nDer Link ist 1 Stunde gültig und funktioniert nur einmal. Wenn du das nicht warst, tu nichts — dein Passwort bleibt gleich."},
		letterPasswordReset: {"Passwort geändert — CS2 Form",
			"Hi!\n\nDas Passwort für dein CS2 Form Konto wurde gerade geändert. Du wurdest auf allen anderen Geräten abgemeldet.\n\nWenn du das nicht warst, setz dein Passwort sofort über „Passwort vergessen?“ auf der Anmeldeseite zurück."},
		letterPasswordChanged: {"Passwort geändert — CS2 Form",
			"Hi!\n\nDas Passwort für dein CS2 Form Konto wurde gerade in den Einstellungen geändert. Du wurdest auf allen anderen Geräten abgemeldet.\n\nWenn du das nicht warst, setz dein Passwort sofort über „Passwort vergessen?“ auf der Anmeldeseite zurück."},
	},
	"pl": {
		letterVerify: {"Potwierdź e-mail — CS2 Form",
			"Cześć!\n\nAby dokończyć rejestrację w CS2 Form, otwórz ten link:\n\n%s\n\nLink jest ważny przez 24 godziny. Jeśli to nie ty się rejestrowałeś, po prostu usuń tę wiadomość."},
		letterReset: {"Reset hasła — CS2 Form",
			"Cześć!\n\nKtoś (mamy nadzieję, że ty) poprosił o reset hasła w CS2 Form. Aby ustawić nowe, otwórz ten link:\n\n%s\n\nLink jest ważny przez 1 godzinę i zadziała tylko raz. Jeśli to nie ty — nic nie rób, hasło zostanie bez zmian."},
		letterPasswordReset: {"Hasło zmienione — CS2 Form",
			"Cześć!\n\nHasło do twojego konta CS2 Form zostało właśnie zmienione. Wylogowaliśmy cię na wszystkich innych urządzeniach.\n\nJeśli to nie ty — od razu zresetuj hasło przez „Nie pamiętasz hasła?” na stronie logowania."},
		letterPasswordChanged: {"Hasło zmienione — CS2 Form",
			"Cześć!\n\nHasło do twojego konta CS2 Form zostało właśnie zmienione w ustawieniach. Wylogowaliśmy cię na wszystkich innych urządzeniach.\n\nJeśli to nie ty — od razu zresetuj hasło przez „Nie pamiętasz hasła?” na stronie logowania."},
	},
	"tr": {
		letterVerify: {"E-postanı onayla — CS2 Form",
			"Selam!\n\nCS2 Form kaydını tamamlamak için bu linki aç:\n\n%s\n\nLink 24 saat geçerli. Kayıt olan sen değilsen bu e-postayı silmen yeterli."},
		letterReset: {"Şifre sıfırlama — CS2 Form",
			"Selam!\n\nBirisi (umarız sensin) CS2 Form şifresini sıfırlamak istedi. Yeni şifre belirlemek için bu linki aç:\n\n%s\n\nLink 1 saat geçerli ve yalnızca bir kez çalışır. Bu sen değilsen hiçbir şey yapma, şifren aynı kalır."},
		letterPasswordReset: {"Şifre değiştirildi — CS2 Form",
			"Selam!\n\nCS2 Form hesabının şifresi az önce değiştirildi. Diğer tüm cihazlarda oturumun kapatıldı.\n\nBu sen değilsen, giriş sayfasındaki \"Şifreni mi unuttun?\" ile hemen şifreni sıfırla."},
		letterPasswordChanged: {"Şifre değiştirildi — CS2 Form",
			"Selam!\n\nCS2 Form hesabının şifresi az önce ayarlardan değiştirildi. Diğer tüm cihazlarda oturumun kapatıldı.\n\nBu sen değilsen, giriş sayfasındaki \"Şifreni mi unuttun?\" ile hemen şifreni sıfırla."},
	},
}

// letterFor — письмо на языке пользователя. Неизвестный язык — английский.
// link подставляется вместо %s (для писем без ссылки — пустая строка, %s в них нет).
func letterFor(lang, kind, link string) letter {
	l, ok := letters[lang][kind]
	if !ok {
		l = letters["en"][kind]
	}
	l.body = strings.Replace(l.body, "%s", link, 1)
	return l
}

// siteLangs — языки сайта (как LANGS в web/src/route.js и в миграции 009).
var siteLangs = map[string]bool{"en": true, "ru": true, "uz": true, "uk": true, "pt": true, "es": true, "de": true, "pl": true, "tr": true}

// normLang — язык сайта или английский, если прислали что-то другое (пусто, мусор).
func normLang(lang string) string {
	if siteLangs[lang] {
		return lang
	}
	return "en"
}

// langPrefix — приставка языка в адресе сайта: английский без неё, остальные — "/ru", "/de"...
// Ссылка из письма открывает сайт сразу на языке письма.
func langPrefix(lang string) string {
	if lang == "en" || !siteLangs[lang] {
		return ""
	}
	return "/" + lang
}
