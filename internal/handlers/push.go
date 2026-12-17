package handlers

import (
	"context"
	"errors"
	"log"
	"net/http"
	"regexp"

	"faceit-stats/internal/push"
	"faceit-stats/internal/storage"
)

// Push-уведомления: включить и выключить на устройстве, проверочное уведомление.
// Кто это — всегда из токена (RequireAuth), не из запроса.

type PushStore interface {
	GetUserByID(ctx context.Context, id int) (storage.User, error)
	SavePushSub(ctx context.Context, userID int, sub storage.PushSub) error
	CountPushSubs(ctx context.Context, userID int) (int, error)
	DeletePushSub(ctx context.Context, userID int, endpoint string) error
	DropPushEndpoint(ctx context.Context, endpoint string) error
	PushSubs(ctx context.Context, userID int) ([]storage.PushSub, error)
}

// PushSender — *push.Sender; в тестах — подделка.
type PushSender interface {
	PublicKey() string
	Send(ctx context.Context, sub storage.PushSub, msg push.Message) error
}

type Push struct {
	store  PushStore
	sender PushSender // nil — ключи VAPID не заданы, уведомления выключены
}

func NewPush(store PushStore, sender PushSender) *Push {
	return &Push{store: store, sender: sender}
}

// maxPushDevices — устройств на пользователя (телефон, ноутбук, рабочий компьютер...).
const maxPushDevices = 10

// pushKey — ключи устройства: base64url, p256dh — 65 байт (87 символов), auth — 16 байт (22 символа).
var pushKey = regexp.MustCompile(`^[A-Za-z0-9_-]{16,200}={0,2}$`)

// GET /api/push/key — включены ли уведомления на сервере и открытый ключ для браузера.
func (p *Push) Key(w http.ResponseWriter, r *http.Request) {
	if p.sender == nil {
		writeJSON(w, http.StatusOK, map[string]any{"enabled": false})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"enabled": true, "key": p.sender.PublicKey()})
}

// currentUser — пользователь из токена. false — ответ уже отправлен.
func (p *Push) currentUser(w http.ResponseWriter, r *http.Request) (storage.User, bool) {
	if p.sender == nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "push disabled"})
		return storage.User{}, false
	}
	id, ok := userIDFrom(r.Context())
	if !ok {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return storage.User{}, false
	}
	user, err := p.store.GetUserByID(r.Context(), id)
	if err != nil {
		serverError(w, "push", err)
		return storage.User{}, false
	}
	return user, true
}

// POST /api/push/subscribe {endpoint, keys: {p256dh, auth}} — включить уведомления на этом устройстве.
func (p *Push) Subscribe(w http.ResponseWriter, r *http.Request) {
	user, ok := p.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Endpoint string `json:"endpoint"`
		Keys     struct {
			P256dh string `json:"p256dh"`
			Auth   string `json:"auth"`
		} `json:"keys"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if !push.AllowedEndpoint(req.Endpoint) || !pushKey.MatchString(req.Keys.P256dh) || !pushKey.MatchString(req.Keys.Auth) {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid subscription"})
		return
	}
	if user.FaceitNickname == "" {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "nickname required"})
		return
	}
	n, err := p.store.CountPushSubs(r.Context(), user.ID)
	if err != nil {
		serverError(w, "push count", err)
		return
	}
	if n >= maxPushDevices {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "too many devices"})
		return
	}
	sub := storage.PushSub{Endpoint: req.Endpoint, P256dh: req.Keys.P256dh, Auth: req.Keys.Auth}
	if err := p.store.SavePushSub(r.Context(), user.ID, sub); err != nil {
		serverError(w, "push save", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"enabled": true})
}

// DELETE /api/push/subscribe {endpoint} — выключить уведомления на этом устройстве.
func (p *Push) Unsubscribe(w http.ResponseWriter, r *http.Request) {
	user, ok := p.currentUser(w, r)
	if !ok {
		return
	}
	var req struct {
		Endpoint string `json:"endpoint"`
	}
	if !readJSON(w, r, &req) {
		return
	}
	if err := p.store.DeletePushSub(r.Context(), user.ID, req.Endpoint); err != nil {
		serverError(w, "push delete", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"enabled": false})
}

// POST /api/push/test — проверочное уведомление на все устройства пользователя.
func (p *Push) Test(w http.ResponseWriter, r *http.Request) {
	user, ok := p.currentUser(w, r)
	if !ok {
		return
	}
	subs, err := p.store.PushSubs(r.Context(), user.ID)
	if err != nil {
		serverError(w, "push subs", err)
		return
	}
	msg := push.TestMessage(user.Lang)
	sent := 0
	for _, sub := range subs {
		err := p.sender.Send(r.Context(), sub, msg)
		if errors.Is(err, push.ErrGone) {
			if err := p.store.DropPushEndpoint(r.Context(), sub.Endpoint); err != nil {
				log.Println("push: drop:", err)
			}
			continue
		}
		if err != nil {
			log.Printf("push test: user %d: %v", user.ID, err)
			continue
		}
		sent++
	}
	writeJSON(w, http.StatusOK, map[string]int{"sent": sent})
}
