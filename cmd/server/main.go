package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/handlers"
	"faceit-stats/internal/middleware"
	"faceit-stats/internal/storage"
	"faceit-stats/internal/tracker"

	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Fatal("cannot read .env file")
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
	h := handlers.New(client, store)
	secret := os.Getenv("JWT_SECRET")
	if len(secret) < 32 {
		log.Fatal("JWT_SECRET must be at least 32 characters")
	}
	auth := handlers.NewAuth(store, []byte(secret))

	interval := time.Hour
	if v := os.Getenv("TRACK_INTERVAL"); v != "" {
		d, err := time.ParseDuration(v)
		if err != nil {
			log.Fatal("bad TRACK_INTERVAL: ", err)
		}
		interval = d
	}
	go tracker.New(client, store, interval).Run(ctx)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/player/{nick}", h.Player)
	mux.HandleFunc("GET /api/player/{nick}/history", h.History)
	mux.HandleFunc("GET /api/player/{nick}/matches", h.Matches)
	mux.HandleFunc("GET /api/compare", h.Compare)
	mux.HandleFunc("POST /api/track/{nick}", h.Track)
	mux.HandleFunc("POST /api/register", auth.Register)
	mux.HandleFunc("POST /api/login", auth.Login)
	mux.Handle("GET /api/me", auth.RequireAuth(http.HandlerFunc(auth.Me)))
	mux.Handle("GET /api/friends", auth.RequireAuth(http.HandlerFunc(h.ListFriends)))
	mux.Handle("POST /api/friends/{nick}", auth.RequireAuth(http.HandlerFunc(h.AddFriend)))
	mux.Handle("DELETE /api/friends/{nick}", auth.RequireAuth(http.HandlerFunc(h.RemoveFriend)))
	mux.Handle("GET /api/friends/leaderboard", auth.RequireAuth(http.HandlerFunc(h.FriendsLeaderboard)))

	rl := middleware.NewRateLimiter(30)
	srv := &http.Server{
		Addr:    ":8080",
		Handler: middleware.Logger(rl.Middleware(mux)),
	}

	go func() {
		log.Println("Server running: http://localhost:8080")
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
