package handlers

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	"faceit-stats/internal/push"
	"faceit-stats/internal/storage"
)

type fakePushStore struct {
	mu   sync.Mutex
	user storage.User
	subs map[string]storage.PushSub // endpoint → устройство (у одного пользователя)
}

func (f *fakePushStore) GetUserByID(ctx context.Context, id int) (storage.User, error) {
	return f.user, nil
}
func (f *fakePushStore) SavePushSub(ctx context.Context, userID int, sub storage.PushSub) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.subs[sub.Endpoint] = sub
	return nil
}
func (f *fakePushStore) CountPushSubs(ctx context.Context, userID int) (int, error) {
	return len(f.subs), nil
}
func (f *fakePushStore) DeletePushSub(ctx context.Context, userID int, endpoint string) error {
	delete(f.subs, endpoint)
	return nil
}
func (f *fakePushStore) DropPushEndpoint(ctx context.Context, endpoint string) error {
	delete(f.subs, endpoint)
	return nil
}
func (f *fakePushStore) PushSubs(ctx context.Context, userID int) ([]storage.PushSub, error) {
	var list []storage.PushSub
	for _, s := range f.subs {
		list = append(list, s)
	}
	return list, nil
}

type fakePushSender struct{ sent []push.Message }

func (f *fakePushSender) PublicKey() string { return "PUBKEY" }
func (f *fakePushSender) Send(ctx context.Context, sub storage.PushSub, msg push.Message) error {
	if strings.Contains(sub.Endpoint, "gone") {
		return push.ErrGone
	}
	f.sent = append(f.sent, msg)
	return nil
}

func pushReq(method, path, body string, userID int) *http.Request {
	r := httptest.NewRequest(method, path, strings.NewReader(body))
	if userID > 0 {
		r = r.WithContext(context.WithValue(r.Context(), userIDKey, userID))
	}
	return r
}

const goodKeys = `"keys":{"p256dh":"BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM","auth":"tBHItJI5svbpez7KI4CCXg"}`

func TestPushKey(t *testing.T) {
	for _, c := range []struct {
		sender PushSender
		want   string
	}{{nil, `{"enabled":false}`}, {&fakePushSender{}, `{"enabled":true,"key":"PUBKEY"}`}} {
		w := httptest.NewRecorder()
		NewPush(&fakePushStore{}, c.sender).Key(w, pushReq("GET", "/api/push/key", "", 0))
		if got := strings.TrimSpace(w.Body.String()); got != c.want {
			t.Errorf("key: %s, ждали %s", got, c.want)
		}
	}
}

func TestPushSubscribe(t *testing.T) {
	store := &fakePushStore{user: storage.User{ID: 7, FaceitNickname: "me"}, subs: map[string]storage.PushSub{}}
	p := NewPush(store, &fakePushSender{})
	cases := []struct {
		name, body string
		want       int
	}{
		{"чужой адрес", `{"endpoint":"https://evil.example/x",` + goodKeys + `}`, 400},
		{"http", `{"endpoint":"http://fcm.googleapis.com/fcm/send/x",` + goodKeys + `}`, 400},
		{"без ключей", `{"endpoint":"https://fcm.googleapis.com/fcm/send/x","keys":{}}`, 400},
		{"ключ с мусором", `{"endpoint":"https://fcm.googleapis.com/fcm/send/x","keys":{"p256dh":"<script>alert(1)</script>xx","auth":"tBHItJI5svbpez7KI4CCXg"}}`, 400},
		{"хорошо", `{"endpoint":"https://fcm.googleapis.com/fcm/send/x",` + goodKeys + `}`, 200},
	}
	for _, c := range cases {
		w := httptest.NewRecorder()
		p.Subscribe(w, pushReq("POST", "/api/push/subscribe", c.body, 7))
		if w.Code != c.want {
			t.Errorf("%s: код %d, ждали %d (%s)", c.name, w.Code, c.want, w.Body)
		}
	}
	if len(store.subs) != 1 {
		t.Fatalf("сохранено устройств: %d, ждали 1", len(store.subs))
	}

	// Без ника уведомлять не о чем.
	store.user.FaceitNickname = ""
	w := httptest.NewRecorder()
	p.Subscribe(w, pushReq("POST", "/api/push/subscribe", `{"endpoint":"https://fcm.googleapis.com/fcm/send/y",`+goodKeys+`}`, 7))
	if w.Code != 400 {
		t.Errorf("без ника: код %d, ждали 400", w.Code)
	}

	// Без токена — 401, без ключей VAPID — 503.
	w = httptest.NewRecorder()
	p.Subscribe(w, pushReq("POST", "/api/push/subscribe", `{}`, 0))
	if w.Code != 401 {
		t.Errorf("без токена: код %d, ждали 401", w.Code)
	}
	w = httptest.NewRecorder()
	NewPush(store, nil).Subscribe(w, pushReq("POST", "/api/push/subscribe", `{}`, 7))
	if w.Code != 503 {
		t.Errorf("без ключей VAPID: код %d, ждали 503", w.Code)
	}
}

func TestPushDeviceLimit(t *testing.T) {
	store := &fakePushStore{user: storage.User{ID: 7, FaceitNickname: "me"}, subs: map[string]storage.PushSub{}}
	for i := range maxPushDevices {
		store.subs[string(rune('a'+i))] = storage.PushSub{}
	}
	w := httptest.NewRecorder()
	NewPush(store, &fakePushSender{}).Subscribe(w, pushReq("POST", "/api/push/subscribe", `{"endpoint":"https://fcm.googleapis.com/fcm/send/z",`+goodKeys+`}`, 7))
	if w.Code != 400 {
		t.Errorf("11-е устройство: код %d, ждали 400", w.Code)
	}
}

func TestPushTest(t *testing.T) {
	store := &fakePushStore{user: storage.User{ID: 7, FaceitNickname: "me", Lang: "ru"}, subs: map[string]storage.PushSub{
		"https://fcm.googleapis.com/fcm/send/ok":   {Endpoint: "https://fcm.googleapis.com/fcm/send/ok"},
		"https://fcm.googleapis.com/fcm/send/gone": {Endpoint: "https://fcm.googleapis.com/fcm/send/gone"},
	}}
	sender := &fakePushSender{}
	w := httptest.NewRecorder()
	NewPush(store, sender).Test(w, pushReq("POST", "/api/push/test", "", 7))
	var resp struct{ Sent int }
	json.Unmarshal(w.Body.Bytes(), &resp)
	if w.Code != 200 || resp.Sent != 1 {
		t.Fatalf("код %d, отправлено %d — ждали 200 и 1", w.Code, resp.Sent)
	}
	if _, ok := store.subs["https://fcm.googleapis.com/fcm/send/gone"]; ok {
		t.Error("устройство, которого больше нет, должно удалиться")
	}
	if sender.sent[0].Title != "CS2 Form" || !strings.Contains(sender.sent[0].Body, "Уведомления включены") {
		t.Errorf("проверочное уведомление не на русском: %+v", sender.sent[0])
	}
}
