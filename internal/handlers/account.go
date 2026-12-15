package handlers

import (
	"context"
	"errors"
	"log"
	"net/http"
	"strings"
	"time"

	"faceit-stats/internal/digest"
	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"

	"golang.org/x/crypto/bcrypt"
)

// Настройки аккаунта. Все три обработчика — за RequireAuth: кто это, берём из токена.

// currentUser — пользователь из токена. false — ответ с ошибкой уже отправлен.
func (a *Auth) currentUser(w http.ResponseWriter, r *http.Request) (storage.User, bool) {
	id, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return storage.User{}, false
	}
	user, err := a.store.GetUserByID(r.Context(), id)
	if err != nil {
		serverError(w, "account", err)
		return storage.User{}, false
	}
	return user, true
}

// PUT /api/me/nickname {faceit_nickname} — сменить ник. Пустой — убрать ник.
// Ник проверяем у FACEIT и сохраняем так, как он записан там (с правильными заглавными буквами).
func (a *Auth) UpdateNickname(w http.ResponseWriter, r *http.Request) {
	user, ok := a.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Nickname string `json:"faceit_nickname"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	nick := strings.TrimSpace(req.Nickname)
	if nick != "" {
		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()
		p, err := a.faceit.GetPlayer(ctx, nick)
		if errors.Is(err, faceit.ErrNotFound) {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "player not found"})
			return
		}
		if err != nil {
			writeError(w, err)
			return
		}
		nick = p.Nickname
	}
	if err := a.store.UpdateNickname(r.Context(), user.ID, nick); err != nil {
		serverError(w, "nickname", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"faceit_nickname": nick})
}

// POST /api/me/password {current_password, new_password} — сменить пароль, зная старый.
// Старые входы на других устройствах завершаются (как после сброса), а этому устройству
// отдаём новый токен, чтобы человек не вылетел из аккаунта.
func (a *Auth) ChangePassword(w http.ResponseWriter, r *http.Request) {
	user, ok := a.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Current string `json:"current_password"`
		New     string `json:"new_password"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Current)) != nil {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "wrong password"})
		return
	}
	if len(req.New) < 8 || len(req.New) > 72 {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "password must be 8-72 characters"})
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.New), bcrypt.DefaultCost)
	if err != nil {
		serverError(w, "change password: hash", err)
		return
	}
	if err := a.store.ResetPassword(r.Context(), user.ID, string(hash)); err != nil {
		serverError(w, "change password", err)
		return
	}
	token, err := a.makeToken(user.ID)
	if err != nil {
		serverError(w, "change password: token", err)
		return
	}
	l := letterFor(user.Lang, letterPasswordChanged, "")
	a.sendInBackground(user.Email, l.subject, l.body)
	writeJSON(w, http.StatusOK, map[string]string{"token": token})
}

// DELETE /api/me {password} — удалить аккаунт навсегда. Пароль спрашиваем ещё раз:
// украденный токен не должен позволять стереть чужой аккаунт.
func (a *Auth) DeleteAccount(w http.ResponseWriter, r *http.Request) {
	user, ok := a.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Password string `json:"password"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)) != nil {
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "wrong password"})
		return
	}
	if err := a.store.DeleteUser(r.Context(), user.ID); err != nil {
		serverError(w, "delete account", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

// PUT /api/me/digest {enabled} — еженедельное письмо. Без ника включить нельзя: письмо — про игрока.
func (a *Auth) SetDigest(w http.ResponseWriter, r *http.Request) {
	user, ok := a.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Enabled bool `json:"enabled"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if req.Enabled && user.FaceitNickname == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "nickname required"})
		return
	}
	if err := a.store.SetWeeklyDigest(r.Context(), user.ID, req.Enabled); err != nil {
		serverError(w, "digest", err)
		return
	}
	if req.Enabled {
		// Отслеживаем ELO самого пользователя: иначе через неделю не с чем будет сравнить.
		// Не получилось — не беда, письмо всё равно уйдёт (без строки «за неделю»).
		if p, err := a.faceit.GetPlayer(r.Context(), user.FaceitNickname); err == nil {
			if err := a.store.AddTracked(r.Context(), p.ID, p.Nickname); err != nil {
				log.Println("digest: track:", err)
			}
		}
	}
	writeJSON(w, http.StatusOK, map[string]bool{"weekly_digest": req.Enabled})
}

// POST /api/unsubscribe {token} — отписка по ссылке из письма, без входа (подпись проверяет digest).
func (a *Auth) Unsubscribe(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Token string `json:"token"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	id, ok := digest.ParseUnsubscribe(a.secret, req.Token)
	if !ok {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid link"})
		return
	}
	// Пользователя уже нет — тоже «готово»: писем ему и так не будет.
	if err := a.store.SetWeeklyDigest(r.Context(), id, false); err != nil {
		serverError(w, "unsubscribe", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"unsubscribed": true})
}

// PUT /api/me/lang {lang} — язык писем. Сайт вызывает его, когда вошедший человек переключает язык.
func (a *Auth) SetLang(w http.ResponseWriter, r *http.Request) {
	user, ok := a.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Lang string `json:"lang"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	lang := normLang(req.Lang)
	if err := a.store.SetLang(r.Context(), user.ID, lang); err != nil {
		serverError(w, "lang", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"lang": lang})
}

// Пределы цели по ELO: ниже 100 ELO на FACEIT не бывает, выше 10000 — явная опечатка.
const (
	minEloGoal = 100
	maxEloGoal = 10000
)

// PUT /api/me/goal {goal} — цель по ELO. goal = null убирает цель.
func (a *Auth) SetGoal(w http.ResponseWriter, r *http.Request) {
	user, ok := a.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Goal *int `json:"goal"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if req.Goal != nil && (*req.Goal < minEloGoal || *req.Goal > maxEloGoal) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "goal must be between 100 and 10000"})
		return
	}
	if err := a.store.SetEloGoal(r.Context(), user.ID, req.Goal); err != nil {
		serverError(w, "goal", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"elo_goal": req.Goal})
}
