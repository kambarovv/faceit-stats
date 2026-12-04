package mail

import (
	"mime"
	"strings"
	"testing"
)

func TestMessageHeaders(t *testing.T) {
	s := SMTP{From: "no-reply@example.com", FromName: "FACEIT Stats"}
	msg, err := s.message("user@example.com", "Подтверди почту", "Привет! Ссылка: https://example.com/#verify/abc")
	if err != nil {
		t.Fatal(err)
	}
	text := string(msg)

	for _, want := range []string{
		"From: \"FACEIT Stats\" <no-reply@example.com>\r\n",
		"To: user@example.com\r\n",
		"Content-Type: text/plain; charset=utf-8\r\n",
	} {
		if !strings.Contains(text, want) {
			t.Errorf("нет заголовка %q", want)
		}
	}
	// тема закодирована и раскодируется обратно в кириллицу
	line := text[strings.Index(text, "Subject: ")+len("Subject: "):]
	line = line[:strings.Index(line, "\r\n")]
	got, err := new(mime.WordDecoder).DecodeHeader(line)
	if err != nil || got != "Подтверди почту" {
		t.Errorf("тема %q → %q, %v", line, got, err)
	}
}
