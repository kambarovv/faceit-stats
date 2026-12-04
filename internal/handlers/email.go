package handlers

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"log"
	"net"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"faceit-stats/internal/storage"

	"golang.org/x/crypto/bcrypt"
)

const (
	verifyTTL    = 24 * time.Hour   // ссылка подтверждения почты
	resetTTL     = time.Hour        // ссылка сброса пароля
	resendPause  = time.Minute      // письма одного типа — не чаще раза в минуту
	mailTimeout  = 30 * time.Second // на отправку одного письма
	maxTokenSize = 100
)

// lookupMX — поиск почтовых серверов домена. Переменная, чтобы тесты могли подменить DNS.
var lookupMX = net.DefaultResolver.LookupMX

// errNoMailDomain — домен почты не существует или не принимает письма (опечатка вроде gmial.com).
var errNoMailDomain = errors.New("email domain does not accept mail")

// checkEmail проверяет адрес: правильный формат и домен, который принимает почту (запись MX в DNS).
// Если DNS просто не ответил — пропускаем: из-за сбоя DNS нельзя не пускать людей.
func checkEmail(ctx context.Context, email string) error {
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || len(email) > 254 {
		return errors.New("invalid email")
	}
	domain := email[strings.LastIndex(email, "@")+1:]
	if !strings.Contains(domain, ".") {
		return errors.New("invalid email")
	}

	ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	mx, err := lookupMX(ctx, domain)
	if err == nil && len(mx) > 0 {
		return nil
	}
	// errors.As достаёт из ошибки конкретный тип — здесь DNS-ошибку, чтобы узнать «домена нет».
	var dnsErr *net.DNSError
	if errors.As(err, &dnsErr) && dnsErr.IsNotFound {
		return errNoMailDomain
	}
	if err != nil {
		log.Println("check email: dns:", err)
		return nil
	}
	return errNoMailDomain // домен есть, но почтовых серверов у него нет
}

// newEmailToken — случайный код для ссылки (32 байта из crypto/rand) и его SHA-256 для базы.
func newEmailToken() (token, hash string) {
	b := make([]byte, 32)
	rand.Read(b) // crypto/rand: настоящая случайность; с Go 1.24 никогда не возвращает ошибку
	token = base64.RawURLEncoding.EncodeToString(b)
	return token, hashToken(token)
}

func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// sendCode создаёт код и отправляет письмо со ссылкой. Письмо уходит в фоне:
// медленный почтовый сервер не должен задерживать ответ. Ошибки отправки — только в лог,
// человек может нажать «Отправить ещё раз».
func (a *Auth) sendCode(ctx context.Context, user storage.User, purpose string) error {
	ttl, path, subject, text := verifyTTL, "/#verify/", "Подтверди почту — FACEIT Stats",
		"Привет!\n\nЧтобы закончить регистрацию на FACEIT Stats, открой ссылку:\n\n%s\n\nСсылка действует 24 часа. Если ты не регистрировался — просто удали это письмо."
	if purpose == storage.PurposeReset {
		ttl, path, subject, text = resetTTL, "/#reset/", "Сброс пароля — FACEIT Stats",
			"Привет!\n\nКто-то (надеемся, ты) попросил сбросить пароль на FACEIT Stats. Чтобы задать новый, открой ссылку:\n\n%s\n\nСсылка действует 1 час и сработает один раз. Если это был не ты — ничего не делай, пароль останется прежним."
	}

	token, hash := newEmailToken()
	if err := a.store.CreateEmailToken(ctx, user.ID, purpose, hash, ttl); err != nil {
		return err
	}
	body := strings.Replace(text, "%s", a.appURL+path+token, 1)
	a.sendInBackground(user.Email, subject, body)
	return nil
}

func (a *Auth) sendInBackground(to, subject, body string) {
	go func() {
		// Свой контекст: контекст запроса отменится, как только ответ уйдёт пользователю.
		ctx, cancel := context.WithTimeout(context.Background(), mailTimeout)
		defer cancel()
		if err := a.mailer.Send(ctx, to, subject, body); err != nil {
			log.Println("mail:", err)
		}
	}()
}

// canSendAgain — прошла ли минута с прошлого письма такого типа.
func (a *Auth) canSendAgain(ctx context.Context, userID int, purpose string) bool {
	last, err := a.store.LastEmailTokenAt(ctx, userID, purpose)
	if err != nil {
		log.Println("last email token:", err)
		return false
	}
	return time.Since(last) >= resendPause
}

func readJSON(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(v); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return false
	}
	return true
}

func serverError(w http.ResponseWriter, where string, err error) {
	log.Println(where+":", err)
	writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
}

// POST /api/verify-email {token} — подтверждает почту и сразу выполняет вход.
func (a *Auth) VerifyEmail(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Token string `json:"token"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if req.Token == "" || len(req.Token) > maxTokenSize {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "link invalid or expired"})
		return
	}
	userID, err := a.store.UseEmailToken(r.Context(), hashToken(req.Token), storage.PurposeVerify)
	if errors.Is(err, storage.ErrTokenInvalid) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "link invalid or expired"})
		return
	}
	if err != nil {
		serverError(w, "verify email", err)
		return
	}
	if err := a.store.MarkEmailVerified(r.Context(), userID); err != nil {
		serverError(w, "verify email: mark", err)
		return
	}
	token, err := a.makeToken(userID)
	if err != nil {
		serverError(w, "verify email: token", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"token": token})
}

// POST /api/resend-verification {email} — ещё одно письмо с подтверждением.
// Ответ всегда одинаковый: по нему нельзя узнать, есть ли такой аккаунт.
func (a *Auth) ResendVerification(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email string `json:"email"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))
	user, err := a.store.GetUserByEmail(r.Context(), email)
	if err == nil && !user.EmailVerified && a.canSendAgain(r.Context(), user.ID, storage.PurposeVerify) {
		if err := a.sendCode(r.Context(), user, storage.PurposeVerify); err != nil {
			log.Println("resend verification:", err)
		}
	} else if err != nil && !errors.Is(err, storage.ErrUserNotFound) {
		log.Println("resend verification:", err)
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "sent if account exists"})
}

// POST /api/forgot-password {email} — письмо со ссылкой на сброс пароля.
// Ответ всегда одинаковый: по нему нельзя узнать, кто зарегистрирован на сайте.
func (a *Auth) ForgotPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Email string `json:"email"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))
	user, err := a.store.GetUserByEmail(r.Context(), email)
	if err == nil && a.canSendAgain(r.Context(), user.ID, storage.PurposeReset) {
		if err := a.sendCode(r.Context(), user, storage.PurposeReset); err != nil {
			log.Println("forgot password:", err)
		}
	} else if err != nil && !errors.Is(err, storage.ErrUserNotFound) {
		log.Println("forgot password:", err)
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "sent if account exists"})
}

// POST /api/reset-password {token, password} — новый пароль по ссылке из письма.
// После смены все старые входы (токены) становятся недействительными — см. RequireAuth.
func (a *Auth) ResetPassword(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if len(req.Password) < 8 || len(req.Password) > 72 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "password must be 8-72 characters"})
		return
	}
	if req.Token == "" || len(req.Token) > maxTokenSize {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "link invalid or expired"})
		return
	}

	// Хэш пароля считаем до того, как гасить код: если bcrypt упадёт, ссылка останется рабочей.
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		serverError(w, "reset password: hash", err)
		return
	}
	userID, err := a.store.UseEmailToken(r.Context(), hashToken(req.Token), storage.PurposeReset)
	if errors.Is(err, storage.ErrTokenInvalid) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "link invalid or expired"})
		return
	}
	if err != nil {
		serverError(w, "reset password", err)
		return
	}
	if err := a.store.ResetPassword(r.Context(), userID, string(hash)); err != nil {
		serverError(w, "reset password: save", err)
		return
	}

	// Уведомление: если пароль менял не владелец, он хотя бы узнает об этом.
	if user, err := a.store.GetUserByID(r.Context(), userID); err == nil {
		a.sendInBackground(user.Email, "Пароль изменён — FACEIT Stats",
			"Привет!\n\nПароль от твоего аккаунта на FACEIT Stats только что изменён. Все старые входы на других устройствах завершены.\n\nЕсли это был не ты — сразу восстанови пароль через «Забыли пароль?» на странице входа.")
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "password changed"})
}
