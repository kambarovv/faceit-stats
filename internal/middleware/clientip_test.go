package middleware

import (
	"net/http/httptest"
	"testing"
)

func TestClientIP(t *testing.T) {
	tests := []struct {
		name, remote, xff, want string
	}{
		{"напрямую, без прокси", "203.0.113.5:4000", "", "203.0.113.5"},
		{"напрямую, поддельный заголовок", "203.0.113.5:4000", "1.2.3.4", "203.0.113.5"},
		{"через Caddy", "127.0.0.1:5000", "198.51.100.7", "198.51.100.7"},
		{"через Caddy, клиент подделал начало", "127.0.0.1:5000", "1.2.3.4, 198.51.100.7", "198.51.100.7"},
		{"через Caddy по IPv6", "[::1]:5000", "2001:db8::1", "2001:db8::1"},
		{"локально без заголовка (vite)", "127.0.0.1:5000", "", "127.0.0.1"},
		{"мусор в заголовке", "127.0.0.1:5000", "not-an-ip", "127.0.0.1"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			r := httptest.NewRequest("GET", "/", nil)
			r.RemoteAddr = tt.remote
			if tt.xff != "" {
				r.Header.Set("X-Forwarded-For", tt.xff)
			}
			if got := ClientIP(r); got != tt.want {
				t.Errorf("ClientIP = %q, ждали %q", got, tt.want)
			}
		})
	}
}
