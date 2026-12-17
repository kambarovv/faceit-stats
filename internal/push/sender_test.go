package push

import (
	"context"
	"crypto/ecdh"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"

	"faceit-stats/internal/storage"

	webpush "github.com/SherClockHolmes/webpush-go"
)

// fakeTransport отвечает вместо сервиса уведомлений и запоминает запрос — в сеть не ходим.
type fakeTransport struct {
	status int
	req    *http.Request
	body   []byte
}

func (f *fakeTransport) RoundTrip(r *http.Request) (*http.Response, error) {
	f.req = r
	f.body, _ = io.ReadAll(r.Body)
	return &http.Response{StatusCode: f.status, Body: io.NopCloser(strings.NewReader("")), Header: http.Header{}}, nil
}

// testSub — настоящие ключи устройства, как их выдаёт браузер.
func testSub(t *testing.T, endpoint string) storage.PushSub {
	key, err := ecdh.P256().GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	auth := make([]byte, 16)
	rand.Read(auth)
	return storage.PushSub{
		Endpoint: endpoint,
		P256dh:   base64.RawURLEncoding.EncodeToString(key.PublicKey().Bytes()),
		Auth:     base64.RawURLEncoding.EncodeToString(auth),
	}
}

func TestSend(t *testing.T) {
	priv, pub, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct {
		status int
		want   error
	}{{201, nil}, {410, ErrGone}, {404, ErrGone}} {
		ft := &fakeTransport{status: c.status}
		s := NewSender(pub, priv, "https://cs2form.com")
		s.client.Transport = ft
		err := s.Send(context.Background(), testSub(t, "https://fcm.googleapis.com/fcm/send/abc"),
			Message{Title: "Привет", Body: "секрет", URL: "/friends"})
		if !errors.Is(err, c.want) && !(err == nil && c.want == nil) {
			t.Errorf("статус %d: ошибка %v, ждали %v", c.status, err, c.want)
		}
		if ft.req == nil {
			t.Fatal("запрос не ушёл")
		}
		if got := ft.req.Header.Get("Authorization"); !strings.HasPrefix(got, "vapid t=") {
			t.Errorf("нет подписи VAPID: %q", got)
		}
		if ft.req.Header.Get("Content-Encoding") != "aes128gcm" {
			t.Errorf("сообщение не зашифровано: %q", ft.req.Header.Get("Content-Encoding"))
		}
		if strings.Contains(string(ft.body), "секрет") {
			t.Error("текст уведомления виден в открытом виде")
		}
	}

	// Чужой адрес до сети не доходит.
	ft := &fakeTransport{status: 201}
	s := NewSender(pub, priv, "https://cs2form.com")
	s.client.Transport = ft
	if err := s.Send(context.Background(), testSub(t, "https://127.0.0.1/x"), Message{}); !errors.Is(err, ErrGone) || ft.req != nil {
		t.Errorf("чужой адрес: ошибка %v, запрос ушёл: %v", err, ft.req != nil)
	}
}
