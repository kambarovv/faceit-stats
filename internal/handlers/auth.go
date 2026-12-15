package handlers

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"faceit-stats/internal/mail"
	"faceit-stats/internal/storage"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
)

type Auth struct {
	store  *storage.Storage
	faceit FaceitAPI   // только для аватарки в /api/me
	mailer mail.Sender // письма: подтверждение почты и сброс пароля
	appURL string      // адрес сайта для ссылок в письмах, без "/" в конце
	secret []byte
}

func NewAuth(store *storage.Storage, faceit FaceitAPI, mailer mail.Sender, appURL string, secret []byte) *Auth {
	return &Auth{store: store, faceit: faceit, mailer: mailer, appURL: strings.TrimRight(appURL, "/"), secret: secret}
}

type credentials struct {
	Email          string `json:"email"`
	Password       string `json:"password"`
	FaceitNickname string `json:"faceit_nickname"`
	Lang           string `json:"lang"` // язык писем; только при регистрации
}

func readCredentials(w http.ResponseWriter, r *http.Request) (credentials, bool) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)

	var c credentials
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return c, false
	}
	c.Email = strings.ToLower(strings.TrimSpace(c.Email))
	return c, true
}

// POST /api/register
func (a *Auth) Register(w http.ResponseWriter, r *http.Request) {
	c, ok := readCredentials(w, r)
	if !ok {
		return
	}
	if len(c.Password) < 8 || len(c.Password) > 72 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "password must be 8-72 characters"})
		return
	}
	if err := checkEmail(r.Context(), c.Email); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(c.Password), bcrypt.DefaultCost)
	if err != nil {
		log.Println("register: hash:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	id, err := a.store.CreateUser(r.Context(), c.Email, string(hash), c.FaceitNickname)
	if errors.Is(err, storage.ErrEmailTaken) {
		writeJSON(w, http.StatusConflict, map[string]string{"error": "email already registered"})
		return
	}
	if err != nil {
		log.Println("register: create:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	lang := normLang(c.Lang)
	if lang != "en" { // "en" в базе по умолчанию (миграция 009)
		if err := a.store.SetLang(r.Context(), id, lang); err != nil {
			log.Println("register: lang:", err) // не страшно: письма будут на английском
		}
	}

	// Письмо с подтверждением. Не получилось — аккаунт уже есть, человек нажмёт «Отправить ещё раз».
	if err := a.sendCode(r.Context(), storage.User{ID: id, Email: c.Email, Lang: lang}, storage.PurposeVerify); err != nil {
		log.Println("register: send code:", err)
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "email": c.Email, "verify_sent": true})
}

// POST /api/login
func (a *Auth) Login(w http.ResponseWriter, r *http.Request) {
	c, ok := readCredentials(w, r)
	if !ok {
		return
	}

	invalid := map[string]string{"error": "invalid email or password"}

	user, err := a.store.GetUserByEmail(r.Context(), c.Email)
	if errors.Is(err, storage.ErrUserNotFound) {
		writeJSON(w, http.StatusUnauthorized, invalid)
		return
	}
	if err != nil {
		log.Println("login:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(c.Password)); err != nil {
		writeJSON(w, http.StatusUnauthorized, invalid)
		return
	}
	// Проверяем после пароля: иначе по ответу можно было бы узнать, что такая почта зарегистрирована.
	if !user.EmailVerified {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "email not verified"})
		return
	}

	token, err := a.makeToken(user.ID)
	if err != nil {
		log.Println("login: token:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"token": token})
}

func (a *Auth) makeToken(userID int) (string, error) {
	now := time.Now()
	claims := jwt.RegisteredClaims{
		Subject:   strconv.Itoa(userID),
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(now.Add(24 * time.Hour)),
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(a.secret)
}
