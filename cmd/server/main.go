package main

import (
	"context"
	"log"
	"net/http"
	"os"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/handlers"
	"faceit-stats/internal/middleware"
	"faceit-stats/internal/storage"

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

	store, err := storage.New(context.Background(), dsn)
	if err != nil {
		log.Fatal("cannot connect to database: ", err)
	}
	defer store.Close()
	if err := store.Migrate(context.Background()); err != nil {
		log.Fatal("migrations failed: ", err)
	}

	client := faceit.NewClient(apiKey)
	h := handlers.New(client, store)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/player/{nick}", h.Player)
	mux.HandleFunc("GET /api/player/{nick}/history", h.History)
	mux.HandleFunc("GET /api/compare", h.Compare)

	rl := middleware.NewRateLimiter(30)
	handler := middleware.Logger(rl.Middleware(mux))

	log.Println("Server running: http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", handler))
}
