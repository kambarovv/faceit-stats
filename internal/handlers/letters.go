package handlers

import "strings"

// Тексты писем на двух языках. %s в тексте — место для ссылки.
// Добавляешь письмо — добавь его в оба языка.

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
}

// letterFor — письмо на языке пользователя. Неизвестный язык — русский.
// link подставляется вместо %s (для писем без ссылки — пустая строка, %s в них нет).
func letterFor(lang, kind, link string) letter {
	l, ok := letters[lang][kind]
	if !ok {
		l = letters["ru"][kind]
	}
	l.body = strings.Replace(l.body, "%s", link, 1)
	return l
}

// normLang — только "en" или "ru": всё остальное (пусто, мусор) считаем русским.
func normLang(lang string) string {
	if lang == "en" {
		return "en"
	}
	return "ru"
}
