// Package push — уведомления на телефон и компьютер (Web Push): отправка и фоновая проверка событий.
package push

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"faceit-stats/internal/storage"

	webpush "github.com/SherClockHolmes/webpush-go"
)

// ErrGone — устройства больше нет (уведомления выключили или приложение удалили): подписку удаляем.
var ErrGone = errors.New("push: subscription gone")

// Message — то, что увидит пользователь. Service worker (web/public/sw.js) показывает title и body,
// а по нажатию открывает URL.
type Message struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	URL   string `json:"url"`
	Tag   string `json:"tag"` // уведомление с тем же tag заменяет прежнее, а не добавляется
}

// Sender отправляет уведомления. Ключи VAPID — из переменных окружения (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).
type Sender struct {
	publicKey  string
	privateKey string
	subject    string
	client     *http.Client
}

func NewSender(publicKey, privateKey, subject string) *Sender {
	return &Sender{
		publicKey:  publicKey,
		privateKey: privateKey,
		subject:    subject,
		client: &http.Client{
			Timeout: 10 * time.Second,
			// Сервисы уведомлений не перенаправляют запросы — и мы никуда больше не пойдём.
			CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
		},
	}
}

func (s *Sender) PublicKey() string { return s.publicKey }

// Send шифрует сообщение ключами устройства и отдаёт его сервису уведомлений браузера.
func (s *Sender) Send(ctx context.Context, sub storage.PushSub, msg Message) error {
	if !AllowedEndpoint(sub.Endpoint) {
		return ErrGone // такой адрес не мог прийти от настоящего браузера
	}
	body, err := json.Marshal(msg)
	if err != nil {
		return err
	}
	resp, err := webpush.SendNotificationWithContext(ctx, body, &webpush.Subscription{
		Endpoint: sub.Endpoint,
		Keys:     webpush.Keys{P256dh: sub.P256dh, Auth: sub.Auth},
	}, &webpush.Options{
		HTTPClient:      s.client,
		Subscriber:      s.subject,
		VAPIDPublicKey:  s.publicKey,
		VAPIDPrivateKey: s.privateKey,
		TTL:             24 * 60 * 60, // телефон выключен — доставить в течение суток
		Urgency:         webpush.UrgencyNormal,
	})
	if err != nil {
		return fmt.Errorf("push: %w", err)
	}
	defer resp.Body.Close()
	io.Copy(io.Discard, resp.Body)
	switch {
	case resp.StatusCode == http.StatusGone || resp.StatusCode == http.StatusNotFound:
		return ErrGone
	case resp.StatusCode >= 300:
		return fmt.Errorf("push: status %d", resp.StatusCode)
	}
	return nil
}

// pushHosts — сервисы уведомлений браузеров. Адрес для отправки присылает браузер пользователя,
// поэтому принимаем только их: иначе через наш сервер можно было бы слать запросы куда угодно.
var pushHosts = []string{
	"fcm.googleapis.com",                // Chrome, Edge (частично), Opera, Samsung, Android
	"updates.push.services.mozilla.com", // Firefox
	".push.apple.com",                   // Safari, iPhone
	".notify.windows.com",               // Edge
}

// AllowedEndpoint — адрес https и на одном из известных сервисов уведомлений.
func AllowedEndpoint(raw string) bool {
	if len(raw) > 1000 {
		return false
	}
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.User != nil || u.Port() != "" {
		return false
	}
	host := strings.ToLower(u.Hostname())
	for _, h := range pushHosts {
		if strings.HasPrefix(h, ".") {
			if strings.HasSuffix(host, h) {
				return true
			}
		} else if host == h {
			return true
		}
	}
	return false
}
