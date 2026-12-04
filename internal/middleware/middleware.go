package middleware

import (
	"log"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

// Logger записывает каждый запрос: метод, адрес и время выполнения
func Logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
	})
}

// RateLimiter считает запросы от каждого IP и сбрасывает счёт каждую минуту
type RateLimiter struct {
	mu     sync.Mutex
	counts map[string]int
	limit  int
}

func NewRateLimiter(limit int) *RateLimiter {
	rl := &RateLimiter{
		counts: map[string]int{},
		limit:  limit,
	}

	go func() {
		for range time.Tick(time.Minute) {
			rl.mu.Lock()
			clear(rl.counts)
			rl.mu.Unlock()
		}
	}()

	return rl
}

func (rl *RateLimiter) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ip := ClientIP(r)

		rl.mu.Lock()
		rl.counts[ip]++
		count := rl.counts[ip]
		rl.mu.Unlock()

		if count > rl.limit {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusTooManyRequests)
			w.Write([]byte(`{"error":"too many requests, try again in a minute"}`))
			return
		}

		next.ServeHTTP(w, r)
	})
}

// ClientIP — IP посетителя. На сервере перед программой стоит Caddy (HTTPS), и все запросы
// приходят к нам с 127.0.0.1. Тогда настоящий адрес — в заголовке X-Forwarded-For.
// Берём ПОСЛЕДНЕЕ значение: его дописывает сам Caddy, а всё, что левее, мог прислать кто угодно.
// Заголовку верим, только если запрос пришёл с этого же компьютера (от Caddy), иначе его можно подделать.
func ClientIP(r *http.Request) string {
	ip, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		ip = r.RemoteAddr
	}
	if peer := net.ParseIP(ip); peer == nil || !peer.IsLoopback() {
		return ip
	}
	xff := r.Header.Get("X-Forwarded-For")
	if xff == "" {
		return ip
	}
	last := strings.TrimSpace(xff[strings.LastIndex(xff, ",")+1:])
	if net.ParseIP(last) == nil {
		return ip
	}
	return last
}
