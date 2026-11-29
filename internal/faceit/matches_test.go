package faceit

import (
	"testing"
	"time"
)

func TestMatchCache(t *testing.T) {
	c := NewClient("test-key")

	if _, ok := c.cachedMatches("p1:20"); ok {
		t.Fatal("пустой кэш не должен ничего отдавать")
	}

	c.saveMatches("p1:20", []Match{{ID: "m1"}})
	got, ok := c.cachedMatches("p1:20")
	if !ok || len(got) != 1 || got[0].ID != "m1" {
		t.Fatalf("ожидали матч m1 из кэша, получили %v, %v", got, ok)
	}

	// Подменяем время жизни на прошедшее — запись должна считаться устаревшей.
	c.matchCache["p1:20"] = cachedMatches{matches: got, expires: time.Now().Add(-time.Second)}
	if _, ok := c.cachedMatches("p1:20"); ok {
		t.Fatal("просроченная запись не должна отдаваться")
	}
}

func TestOurScore(t *testing.T) {
	tests := []struct{ score, ours, want string }{
		{"13 / 9", "13", "13 / 9"},
		{"8 / 13", "13", "13 / 8"}, // наша команда была второй
		{"10 / 13", "10", "10 / 13"},
		{"", "13", ""},
	}
	for _, tt := range tests {
		if got := ourScore(tt.score, tt.ours); got != tt.want {
			t.Errorf("ourScore(%q, %q) = %q, want %q", tt.score, tt.ours, got, tt.want)
		}
	}
}
