package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/storage"

	"github.com/jackc/pgx/v5/pgxpool"
)

// fakeDNS: у "good.test" есть почтовый сервер, "nomail.test" есть без почты, остального нет.
func fakeDNS(t *testing.T) {
	old := lookupMX
	lookupMX = func(_ context.Context, domain string) ([]*net.MX, error) {
		switch domain {
		case "good.test":
			return []*net.MX{{Host: "mx.good.test", Pref: 10}}, nil
		case "nomail.test":
			return nil, nil
		case "dnsdown.test":
			return nil, errors.New("timeout")
		}
		return nil, &net.DNSError{Err: "no such host", Name: domain, IsNotFound: true}
	}
	t.Cleanup(func() { lookupMX = old })
}

func TestCheckEmail(t *testing.T) {
	fakeDNS(t)
	tests := []struct {
		email string
		ok    bool
	}{
		{"user@good.test", true},
		{"user@gmial.test", false},  // опечатка: домена нет
		{"user@nomail.test", false}, // домен есть, но почту не принимает
		{"user@dnsdown.test", true}, // DNS не ответил — не мешаем регистрации
		{"no-at-sign", false},
		{"Name <user@good.test>", false}, // только сам адрес, без имени
		{"user@localhost", false},
	}
	for _, tt := range tests {
		if err := checkEmail(context.Background(), tt.email); (err == nil) != tt.ok {
			t.Errorf("checkEmail(%q) = %v, ждали ok=%v", tt.email, err, tt.ok)
		}
	}
}

// fakeMailer складывает письма в канал вместо отправки.
type fakeMailer struct{ sent chan [3]string }

func (m fakeMailer) Send(_ context.Context, to, subject, body string) error {
	m.sent <- [3]string{to, subject, body}
	return nil
}

func (m fakeMailer) wait(t *testing.T) [3]string {
	t.Helper()
	select {
	case msg := <-m.sent:
		return msg
	case <-time.After(3 * time.Second):
		t.Fatal("письмо не отправлено")
		return [3]string{}
	}
}

func (m fakeMailer) none(t *testing.T) {
	t.Helper()
	select {
	case msg := <-m.sent:
		t.Fatalf("лишнее письмо: %q", msg[1])
	case <-time.After(300 * time.Millisecond):
	}
}

// linkToken достаёт код из ссылки письма: ...#verify/<код> или ...#reset/<код>.
func linkToken(t *testing.T, body, kind string) string {
	t.Helper()
	i := strings.Index(body, "#"+kind+"/")
	if i < 0 {
		t.Fatalf("в письме нет ссылки #%s/: %s", kind, body)
	}
	rest := body[i+len(kind)+2:]
	if j := strings.IndexAny(rest, " \n"); j >= 0 {
		rest = rest[:j]
	}
	return rest
}

func post(t *testing.T, h http.HandlerFunc, body any) (int, map[string]string) {
	t.Helper()
	b, _ := json.Marshal(body)
	rec := httptest.NewRecorder()
	h(rec, httptest.NewRequest("POST", "/", bytes.NewReader(b)))
	var out map[string]string
	json.Unmarshal(rec.Body.Bytes(), &out)
	return rec.Code, out
}

// Весь путь: регистрация → письмо → подтверждение → вход → «забыли пароль» → новый пароль.
// Нужна тестовая база (TEST_DATABASE_URL, имя *_test) — как у тестов storage.
func TestEmailFlow(t *testing.T) {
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
	fakeDNS(t)

	mailer := fakeMailer{sent: make(chan [3]string, 10)}
	a := NewAuth(store, nil, mailer, "https://site.test/", []byte(strings.Repeat("s", 32)))
	email := "flow-" + strconv.FormatInt(time.Now().UnixNano(), 36) + "@good.test"
	creds := map[string]string{"email": email, "password": "password-1"}

	// регистрация → письмо с подтверждением
	if code, _ := post(t, a.Register, creds); code != http.StatusCreated {
		t.Fatalf("register: %d", code)
	}
	user, err := store.GetUserByEmail(ctx, email)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { deleteUser(t, dsn, user.ID) }) // коды удалятся каскадом

	msg := mailer.wait(t)
	if msg[0] != email || !strings.Contains(msg[2], "https://site.test/#verify/") {
		t.Fatalf("письмо: %q", msg)
	}
	verifyToken := linkToken(t, msg[2], "verify")

	// без подтверждения войти нельзя; повторное письмо — не чаще раза в минуту
	if code, out := post(t, a.Login, creds); code != http.StatusForbidden || out["error"] != "email not verified" {
		t.Fatalf("login до подтверждения: %d %v", code, out)
	}
	post(t, a.ResendVerification, map[string]string{"email": email})
	mailer.none(t)

	// подтверждение: сразу вход; второй раз та же ссылка не работает
	code, out := post(t, a.VerifyEmail, map[string]string{"token": verifyToken})
	if code != http.StatusOK || out["token"] == "" {
		t.Fatalf("verify: %d %v", code, out)
	}
	if code, _ := post(t, a.VerifyEmail, map[string]string{"token": verifyToken}); code != http.StatusBadRequest {
		t.Errorf("повторное подтверждение: %d, ждали 400", code)
	}
	code, out = post(t, a.Login, creds)
	if code != http.StatusOK {
		t.Fatalf("login: %d %v", code, out)
	}
	oldSession := out["token"]

	// «забыли пароль»: для чужой почты — тот же ответ и никакого письма
	if code, _ := post(t, a.ForgotPassword, map[string]string{"email": "nobody@good.test"}); code != http.StatusOK {
		t.Errorf("forgot для несуществующего: %d", code)
	}
	mailer.none(t)
	post(t, a.ForgotPassword, map[string]string{"email": strings.ToUpper(email)})
	resetToken := linkToken(t, mailer.wait(t)[2], "reset")

	time.Sleep(1100 * time.Millisecond) // время в токене входа — с точностью до секунды
	if code, _ := post(t, a.ResetPassword, map[string]string{"token": resetToken, "password": "short"}); code != http.StatusBadRequest {
		t.Errorf("короткий пароль: %d", code)
	}
	if code, out := post(t, a.ResetPassword, map[string]string{"token": resetToken, "password": "password-2"}); code != http.StatusOK {
		t.Fatalf("reset: %d %v", code, out)
	}
	if !strings.Contains(mailer.wait(t)[1], "Пароль изменён") {
		t.Error("нет письма «Пароль изменён»")
	}
	if code, _ := post(t, a.ResetPassword, map[string]string{"token": resetToken, "password": "password-3"}); code != http.StatusBadRequest {
		t.Errorf("ссылка сброса сработала дважды: %d", code)
	}

	// старый вход больше не действует, старый пароль не подходит, новый — да
	ok := a.RequireAuth(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) }))
	req := httptest.NewRequest("GET", "/api/me", nil)
	req.Header.Set("Authorization", "Bearer "+oldSession)
	rec := httptest.NewRecorder()
	ok.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Errorf("старый токен после смены пароля: %d, ждали 401", rec.Code)
	}
	if code, _ := post(t, a.Login, creds); code != http.StatusUnauthorized {
		t.Errorf("старый пароль: %d, ждали 401", code)
	}
	code, out = post(t, a.Login, map[string]string{"email": email, "password": "password-2"})
	if code != http.StatusOK {
		t.Fatalf("новый пароль: %d", code)
	}
	req.Header.Set("Authorization", "Bearer "+out["token"])
	rec = httptest.NewRecorder()
	ok.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Errorf("новый токен: %d", rec.Code)
	}
}

// deleteUser убирает тестового пользователя прямым запросом — в рабочем коде удаления нет.
func deleteUser(t *testing.T, dsn string, id int) {
	pool, err := pgxpool.New(context.Background(), dsn)
	if err != nil {
		t.Log(err)
		return
	}
	defer pool.Close()
	if _, err := pool.Exec(context.Background(), `DELETE FROM users WHERE id = $1`, id); err != nil {
		t.Log(err)
	}
}

// У каждого письма должны быть оба языка, а в письмах со ссылкой — место для неё.
// Каждое письмо есть на каждом языке сайта, и ссылка (%s) — там же, где в английском.
func TestLettersComplete(t *testing.T) {
	for lang := range siteLangs {
		for kind, en := range letters["en"] {
			l, ok := letters[lang][kind]
			if !ok || l.subject == "" || l.body == "" {
				t.Errorf("нет письма %q на языке %s", kind, lang)
				continue
			}
			if strings.Count(l.body, "%s") != strings.Count(en.body, "%s") {
				t.Errorf("письмо %q (%s): ссылка не там, где в английском", kind, lang)
			}
		}
	}
	if l := letterFor("xx", letterVerify, "LINK"); !strings.Contains(l.body, "LINK") || !strings.Contains(l.subject, "Confirm") {
		t.Errorf("неизвестный язык должен давать английское письмо со ссылкой: %+v", l)
	}
}
