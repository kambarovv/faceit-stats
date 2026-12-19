package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"faceit-stats/internal/digest"
	"faceit-stats/internal/faceit"
	"faceit-stats/internal/handlers"
	"faceit-stats/internal/mail"
	"faceit-stats/internal/middleware"
	"faceit-stats/internal/push"
	"faceit-stats/internal/steam"
	"faceit-stats/internal/storage"
	"faceit-stats/internal/tracker"
	"faceit-stats/internal/web"

	"github.com/joho/godotenv"
)

func main() {
	// Локально настройки лежат в .env. На сервере .env нет — переменные передаёт systemd
	// (файл /etc/cs2form/env), поэтому отсутствие .env — не ошибка.
	if err := godotenv.Load(); err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Fatal("cannot read .env file: ", err)
	}
	apiKey := os.Getenv("FACEIT_API_KEY")
	if apiKey == "" {
		log.Fatal("FACEIT_API_KEY is empty")
	}
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Fatal("DATABASE_URL is empty")
	}

	// context отменится, когда нажмёшь Ctrl+C
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	store, err := storage.New(ctx, dsn)
	if err != nil {
		log.Fatal("cannot connect to database: ", err)
	}
	defer store.Close()

	if err := store.Migrate(ctx); err != nil {
		log.Fatal("migrations failed: ", err)
	}

	client := faceit.NewClient(apiKey)
	h := handlers.New(client, store).WithInventory(steam.New())
	secret := os.Getenv("JWT_SECRET")
	if len(secret) < 32 {
		log.Fatal("JWT_SECRET must be at least 32 characters")
	}
	mailer := newMailer()
	auth := handlers.NewAuth(store, client, mailer, appURL(), []byte(secret))

	interval := time.Hour
	if v := os.Getenv("TRACK_INTERVAL"); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil {
			log.Fatal("bad TRACK_INTERVAL: ", err)
		}
		interval = d
	}
	go tracker.New(client, store, interval).Run(ctx)
	go digest.New(store, client, mailer, appURL(), []byte(secret)).Run(ctx)
	go h.RunInventoryHistory(ctx) // раз в час: стоимость инвентарей, которые открывали на сайте

	// Push-уведомления. Без ключей VAPID — выключены (сайт работает, настройки их не показывают).
	var pushAPI *handlers.Push
	if sender := newPushSender(); sender != nil {
		pushAPI = handlers.NewPush(store, sender)
		go push.NewNotifier(store, client, sender).Run(ctx)
	} else {
		pushAPI = handlers.NewPush(store, nil)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", h.Health)
	mux.HandleFunc("GET /api/player/{nick}", h.Player)
	mux.HandleFunc("GET /api/player/{nick}/history", h.History)
	mux.HandleFunc("GET /api/player/{nick}/teammates", h.Teammates)
	mux.HandleFunc("GET /api/player/{nick}/wrapped", h.Wrapped)
	mux.HandleFunc("GET /api/player/{nick}/activity", h.Activity)
	mux.HandleFunc("GET /api/player/{nick}/inventory", h.Inventory)
	mux.HandleFunc("GET /api/player/{nick}/live", h.Live)
	mux.HandleFunc("GET /api/player/{nick}/pro-like", h.ProLike)
	mux.HandleFunc("GET /api/met", h.Met)
	mux.HandleFunc("GET /api/picker", h.Picker)
	mux.HandleFunc("GET /api/top", h.Top)
	mux.HandleFunc("GET /api/pros", h.Pros)
	mux.HandleFunc("GET /api/compare", h.Compare)
	mux.HandleFunc("GET /api/teams", h.Teams)
	mux.HandleFunc("GET /api/match/{id}", h.Match)
	mux.HandleFunc("GET /api/search", h.Search)
	mux.Handle("POST /api/track/{nick}", auth.RequireAuth(http.HandlerFunc(h.Track)))
	mux.HandleFunc("POST /api/register", auth.Register)
	mux.HandleFunc("POST /api/login", auth.Login)
	mux.HandleFunc("POST /api/verify-email", auth.VerifyEmail)
	mux.HandleFunc("POST /api/resend-verification", auth.ResendVerification)
	mux.HandleFunc("POST /api/forgot-password", auth.ForgotPassword)
	mux.HandleFunc("POST /api/reset-password", auth.ResetPassword)
	mux.Handle("GET /api/me", auth.RequireAuth(http.HandlerFunc(auth.Me)))
	mux.Handle("PUT /api/me/nickname", auth.RequireAuth(http.HandlerFunc(auth.UpdateNickname)))
	mux.Handle("POST /api/me/password", auth.RequireAuth(http.HandlerFunc(auth.ChangePassword)))
	mux.Handle("DELETE /api/me", auth.RequireAuth(http.HandlerFunc(auth.DeleteAccount)))
	mux.Handle("PUT /api/me/digest", auth.RequireAuth(http.HandlerFunc(auth.SetDigest)))
	mux.Handle("PUT /api/me/lang", auth.RequireAuth(http.HandlerFunc(auth.SetLang)))
	mux.Handle("PUT /api/me/goal", auth.RequireAuth(http.HandlerFunc(auth.SetGoal)))
	mux.HandleFunc("POST /api/unsubscribe", auth.Unsubscribe)
	mux.HandleFunc("GET /api/push/key", pushAPI.Key)
	mux.Handle("POST /api/push/subscribe", auth.RequireAuth(http.HandlerFunc(pushAPI.Subscribe)))
	mux.Handle("DELETE /api/push/subscribe", auth.RequireAuth(http.HandlerFunc(pushAPI.Unsubscribe)))
	mux.Handle("POST /api/push/test", auth.RequireAuth(http.HandlerFunc(pushAPI.Test)))
	mux.Handle("POST /api/friends/{nick}", auth.RequireAuth(http.HandlerFunc(h.AddFriend)))
	mux.Handle("DELETE /api/friends/{nick}", auth.RequireAuth(http.HandlerFunc(h.RemoveFriend)))
	mux.Handle("GET /api/friends/leaderboard", auth.RequireAuth(http.HandlerFunc(h.FriendsLeaderboard)))

	mux.HandleFunc("GET /api/guides", web.GuidesAPI)
	mux.HandleFunc("GET /api/guides/{slug}", web.GuideAPI)

	// HTML-страницы с заголовками для поисковиков: /player/..., /compare/..., /guides/...
	// Нужен собранный сайт (npm run build). Нет его — страницы отдаёт Vite (разработка).
	if pages, err := web.New(staticDir()+"/index.html", appURL(), client, store); err != nil {
		log.Println("pages off:", err)
	} else {
		mux.HandleFunc("GET /sitemap.xml", pages.Sitemap)
		mux.HandleFunc("GET /robots.txt", pages.Robots)
		mux.HandleFunc("GET /api/", notFoundAPI) // неизвестный /api/... — не HTML-страница, а 404
		mux.HandleFunc("GET /", pages.Serve)
	}

	// Лимит запросов с одного IP в минуту. RATE_LIMIT — только для разработки (например, для проверки
	// вёрстки, которая открывает много страниц подряд); на сервере не задаём — там 30.
	limit := 30
	if v, err := strconv.Atoi(os.Getenv("RATE_LIMIT")); err == nil && v > 0 {
		limit = v
	}
	rl := middleware.NewRateLimiter(limit)
	srv := &http.Server{
		Addr:    listenAddr(),
		Handler: middleware.Logger(rl.Middleware(mux)),
	}

	go func() {
		log.Println("Server running on", srv.Addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal(err)
		}
	}()

	<-ctx.Done()
	log.Println("shutting down...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	srv.Shutdown(shutdownCtx)
}

// newPushSender — ключи VAPID из окружения (создать: go run ./cmd/vapidkeys). Нет ключей — nil.
// VAPID_SUBJECT — контакт для сервисов уведомлений (https-адрес или почта), по умолчанию адрес сайта.
func newPushSender() *push.Sender {
	pub, priv := os.Getenv("VAPID_PUBLIC_KEY"), os.Getenv("VAPID_PRIVATE_KEY")
	if pub == "" || priv == "" {
		log.Println("VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY не заданы: push-уведомления выключены")
		return nil
	}
	subject := os.Getenv("VAPID_SUBJECT")
	if subject == "" {
		subject = "https://cs2form.com"
	}
	return push.NewSender(pub, priv, subject)
}

// newMailer: если SMTP_HOST задан — настоящие письма (Brevo), иначе письма пишутся в лог (разработка).
func newMailer() mail.Sender {
	host := os.Getenv("SMTP_HOST")
	if host == "" {
		log.Println("SMTP_HOST не задан: письма не отправляются, ссылки из них пишутся в лог (только для разработки)")
		return mail.Log{}
	}
	port := os.Getenv("SMTP_PORT")
	if port == "" {
		port = "587"
	}
	from := os.Getenv("MAIL_FROM")
	if from == "" {
		log.Fatal("MAIL_FROM is required when SMTP_HOST is set")
	}
	return mail.SMTP{
		Host: host, Port: port,
		User: os.Getenv("SMTP_USER"), Password: os.Getenv("SMTP_PASS"),
		From: from, FromName: "CS2 Form",
	}
}

// appURL — адрес сайта для ссылок в письмах. На сервере это будет https://твой-домен.
func appURL() string {
	if v := os.Getenv("APP_URL"); v != "" {
		return v
	}
	return "http://localhost:5173"
}

// listenAddr — где слушает сервер. На сервере ADDR=127.0.0.1:8080: снаружи доступ только через Caddy.
func listenAddr() string {
	if v := os.Getenv("ADDR"); v != "" {
		return v
	}
	return ":8080"
}

// staticDir — папка собранного сайта (index.html). На сервере STATIC_DIR=/var/www/cs2form.
func staticDir() string {
	if v := os.Getenv("STATIC_DIR"); v != "" {
		return v
	}
	return "web/dist"
}

func notFoundAPI(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusNotFound)
	w.Write([]byte(`{"error":"not found"}`))
}
