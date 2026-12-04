package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"

	"golang.org/x/crypto/bcrypt"
)

// asUser вызывает обработчик за RequireAuth с токеном — как настоящий запрос из браузера.
func asUser(t *testing.T, a *Auth, h http.HandlerFunc, method, token string, body any) (int, map[string]any) {
	t.Helper()
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(method, "/", bytes.NewReader(b))
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()
	a.RequireAuth(h).ServeHTTP(rec, req)
	var out map[string]any
	json.Unmarshal(rec.Body.Bytes(), &out)
	return rec.Code, out
}

// Настройки: смена ника, смена пароля (старый вход гаснет, этот — нет), удаление аккаунта.
func TestAccountFlow(t *testing.T) {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL не задан — тест с базой пропущен")
	}
	if !strings.Contains(dsn, "_test") {
		t.Fatal("TEST_DATABASE_URL должен указывать на базу *_test")
	}
	ctx := context.Background()
	store, err := storage.New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(store.Close)
	if err := store.Migrate(ctx); err != nil {
		t.Fatal(err)
	}

	mailer := fakeMailer{sent: make(chan [3]string, 10)}
	a := NewAuth(store, &fakeFaceit{}, mailer, "https://site.test", []byte(strings.Repeat("s", 32)))
	email := "acc-" + strconv.FormatInt(time.Now().UnixNano(), 36) + "@good.test"
	hash, _ := bcrypt.GenerateFromPassword([]byte("password-1"), bcrypt.MinCost)
	id, err := store.CreateUser(ctx, email, string(hash), "")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { deleteUser(t, dsn, id) }) // если тест упал раньше удаления
	if err := store.MarkEmailVerified(ctx, id); err != nil {
		t.Fatal(err)
	}
	session, _ := a.makeToken(id)
	other, _ := a.makeToken(id) // «вход на другом устройстве»

	// ник: сохраняем как у FACEIT; игрока нет — 404
	if code, out := asUser(t, a, a.UpdateNickname, "PUT", session, map[string]string{"faceit_nickname": " aeng1 "}); code != http.StatusOK || out["faceit_nickname"] != "aeng1" {
		t.Fatalf("ник: %d %v", code, out)
	}
	missing := NewAuth(store, &fakeFaceit{playerErr: faceit.ErrNotFound}, mailer, "", a.secret)
	if code, _ := asUser(t, missing, missing.UpdateNickname, "PUT", session, map[string]string{"faceit_nickname": "nobody"}); code != http.StatusNotFound {
		t.Errorf("несуществующий ник: %d, ждали 404", code)
	}

	// пароль: неверный текущий — 403; верный — новый токен, письмо, другое устройство выходит
	time.Sleep(1100 * time.Millisecond) // время в токене — с точностью до секунды
	if code, _ := asUser(t, a, a.ChangePassword, "POST", session, map[string]string{"current_password": "wrong-pass", "new_password": "password-2"}); code != http.StatusForbidden {
		t.Errorf("неверный текущий пароль: %d, ждали 403", code)
	}
	code, out := asUser(t, a, a.ChangePassword, "POST", session, map[string]string{"current_password": "password-1", "new_password": "password-2"})
	newSession, _ := out["token"].(string)
	if code != http.StatusOK || newSession == "" {
		t.Fatalf("смена пароля: %d %v", code, out)
	}
	if !strings.Contains(mailer.wait(t)[1], "Пароль изменён") {
		t.Error("нет письма «Пароль изменён»")
	}
	if code, _ := asUser(t, a, a.Me, "GET", other, nil); code != http.StatusUnauthorized {
		t.Errorf("другое устройство после смены пароля: %d, ждали 401", code)
	}

	// удаление: неверный пароль — 403; верный — аккаунта больше нет
	if code, _ := asUser(t, a, a.DeleteAccount, "DELETE", newSession, map[string]string{"password": "password-1"}); code != http.StatusForbidden {
		t.Errorf("удаление со старым паролем: %d, ждали 403", code)
	}
	if code, _ := asUser(t, a, a.DeleteAccount, "DELETE", newSession, map[string]string{"password": "password-2"}); code != http.StatusOK {
		t.Fatalf("удаление: %d", code)
	}
	if _, err := store.GetUserByEmail(ctx, email); err != storage.ErrUserNotFound {
		t.Errorf("аккаунт остался: %v", err)
	}
	if code, _ := asUser(t, a, a.Me, "GET", newSession, nil); code != http.StatusUnauthorized {
		t.Errorf("токен удалённого аккаунта: %d, ждали 401", code)
	}
}
