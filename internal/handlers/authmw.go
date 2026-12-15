package handlers

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"faceit-stats/internal/storage"

	"github.com/golang-jwt/jwt/v5"
)

type ctxKey string

const userIDKey ctxKey = "userID"

// RequireAuth пропускает дальше только запросы с правильным токеном
func (a *Auth) RequireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		tokenStr, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok || tokenStr == "" {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "missing token"})
			return
		}

		userID, issued, err := a.parseToken(tokenStr)
		if err != nil {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid or expired token"})
			return
		}
		// Токен, выданный до смены пароля, больше не действует: так «старые входы» завершаются.
		// Время в токене — с точностью до секунды, поэтому и время смены округляем вниз до секунды.
		user, err := a.store.GetUserByID(r.Context(), userID)
		if errors.Is(err, storage.ErrUserNotFound) {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid or expired token"})
			return
		}
		if err != nil {
			serverError(w, "auth", err)
			return
		}
		if user.PasswordChangedAt != nil && issued.Before(user.PasswordChangedAt.Truncate(time.Second)) {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "invalid or expired token"})
			return
		}

		ctx := context.WithValue(r.Context(), userIDKey, userID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// parseToken проверяет токен и возвращает id пользователя и время выдачи токена.
func (a *Auth) parseToken(tokenStr string) (int, time.Time, error) {
	claims := &jwt.RegisteredClaims{}
	token, err := jwt.ParseWithClaims(tokenStr, claims,
		func(t *jwt.Token) (any, error) { return a.secret, nil },
		jwt.WithValidMethods([]string{"HS256"}),
		jwt.WithIssuedAt(),
	)
	if err != nil || !token.Valid || claims.IssuedAt == nil {
		return 0, time.Time{}, fmt.Errorf("invalid token")
	}
	id, err := strconv.Atoi(claims.Subject)
	return id, claims.IssuedAt.Time, err
}

func userIDFrom(ctx context.Context) (int, bool) {
	id, ok := ctx.Value(userIDKey).(int)
	return id, ok
}

// GET /api/me
func (a *Auth) Me(w http.ResponseWriter, r *http.Request) {
	id, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	user, err := a.store.GetUserByID(r.Context(), id)
	if errors.Is(err, storage.ErrUserNotFound) {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "user not found"})
		return
	}
	if err != nil {
		log.Println("me:", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "server error"})
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"id":              user.ID,
		"email":           user.Email,
		"faceit_nickname": user.FaceitNickname,
		"weekly_digest":   user.WeeklyDigest,
		"lang":            user.Lang,
		"elo_goal":        user.EloGoal, // null — цели нет
		"avatar":          a.avatar(r.Context(), user.FaceitNickname),
	})
}

// avatar — аватарка пользователя с FACEIT по его нику. "" — нет ника, нет аватарки или FACEIT не ответил:
// тогда шапка покажет значок-инкогнито, а /api/me всё равно отвечает.
func (a *Auth) avatar(ctx context.Context, nickname string) string {
	if nickname == "" {
		return ""
	}
	// context.WithTimeout: ждём FACEIT не дольше 3 секунд, чтобы медленный FACEIT не тормозил вход.
	// cancel освобождает таймер, когда функция закончилась.
	ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()
	p, err := a.faceit.GetPlayer(ctx, nickname)
	if err != nil {
		log.Println("me: avatar:", err)
		return ""
	}
	return safeURL(p.Avatar)
}
