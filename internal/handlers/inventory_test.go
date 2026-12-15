package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http/httptest"
	"testing"
	"time"

	"faceit-stats/internal/steam"
	"faceit-stats/internal/storage"
)

type fakeInventory struct {
	items     []steam.Item
	err       error
	pricesErr error
	calls     int
}

func (f *fakeInventory) Inventory(_ context.Context, _ string) ([]steam.Item, bool, error) {
	f.calls++
	return f.items, false, f.err
}

func (f *fakeInventory) Prices(_ context.Context) (map[string]float64, error) {
	if f.pricesErr != nil {
		return nil, f.pricesErr
	}
	return map[string]float64{"Knife": 300, "Case": 0.5, "Medal": 99}, nil
}

func getInventory(t *testing.T, h *Handler) (int, InventoryResponse) {
	t.Helper()
	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/api/player/aeng1/inventory", nil)
	req.SetPathValue("nick", "aeng1")
	h.Inventory(rec, req)
	var out InventoryResponse
	json.Unmarshal(rec.Body.Bytes(), &out)
	return rec.Code, out
}

func TestInventoryHandler(t *testing.T) {
	inv := &fakeInventory{items: []steam.Item{
		{Name: "Case", Count: 3, Tradable: true},
		{Name: "Medal", Count: 1, Tradable: false}, // не продаётся — цены быть не должно
		{Name: "Knife", Count: 1, Tradable: true},
	}}
	h := New(&fakeFaceit{steamID: "76561198000000001"}, fakeStore{}).WithInventory(inv)

	code, out := getInventory(t, h)
	if code != 200 || out.Status != "ok" || !out.Priced {
		t.Fatalf("%d %+v", code, out)
	}
	if out.Total != 301.5 || out.Count != 5 {
		t.Errorf("стоимость %v (ждали 301.5), предметов %d (ждали 5)", out.Total, out.Count)
	}
	if out.Items[0].Name != "Knife" || out.Items[2].Name != "Medal" || out.Items[2].Price != 0 {
		t.Errorf("порядок: дорогие сверху, без цены — в конце: %+v", out.Items)
	}

	// второй раз — из кэша, к Steam не ходим
	getInventory(t, h)
	if inv.calls != 1 {
		t.Errorf("запросов к Steam: %d, ждали 1", inv.calls)
	}
}

func TestInventoryStatuses(t *testing.T) {
	h := New(&fakeFaceit{}, fakeStore{}).WithInventory(&fakeInventory{})
	if code, out := getInventory(t, h); code != 200 || out.Status != "no_steam" {
		t.Errorf("без Steam: %d %+v", code, out)
	}

	h = New(&fakeFaceit{steamID: "76561198000000001"}, fakeStore{}).WithInventory(&fakeInventory{err: steam.ErrPrivate})
	if code, out := getInventory(t, h); code != 200 || out.Status != "private" {
		t.Errorf("скрытый: %d %+v", code, out)
	}

	h = New(&fakeFaceit{steamID: "76561198000000001"}, fakeStore{}).WithInventory(&fakeInventory{err: steam.ErrBusy})
	if code, _ := getInventory(t, h); code != 503 {
		t.Errorf("лимит Steam: ждали 503, получили %d", code)
	}

	// цены не загрузились — инвентарь всё равно показываем
	h = New(&fakeFaceit{steamID: "76561198000000001"}, fakeStore{}).WithInventory(&fakeInventory{
		items: []steam.Item{{Name: "Knife", Count: 1, Tradable: true}}, pricesErr: errors.New("down")})
	if code, out := getInventory(t, h); code != 200 || out.Priced || len(out.Items) != 1 || out.Total != 0 {
		t.Errorf("без цен: %d %+v", code, out)
	}
}

// invStore — база, которая запоминает записи стоимости инвентаря.
type invStore struct {
	fakeStore
	saved  *[]string // "steamID value viewed"
	stale  []string
	latest map[string]storage.InventoryPoint
}

func (s invStore) SaveInventoryValue(_ context.Context, id string, v float64, _ int, viewed bool) error {
	*s.saved = append(*s.saved, fmt.Sprintf("%s %.2f %v", id, v, viewed))
	return nil
}
func (s invStore) StaleInventories(context.Context, time.Time, int) ([]string, error) {
	return s.stale, nil
}
func (s invStore) LatestInventoryValues(context.Context, []string) (map[string]storage.InventoryPoint, error) {
	return s.latest, nil
}

func TestInventoryHistorySaved(t *testing.T) {
	var saved []string
	inv := &fakeInventory{items: []steam.Item{{Name: "Knife", Count: 1, Tradable: true}}}
	h := New(&fakeFaceit{steamID: "76561198000000001"}, invStore{saved: &saved}).WithInventory(inv)

	// просмотр на сайте — запись с viewed = true; второй просмотр (из кэша) — тоже записывает (обновит тот же день)
	getInventory(t, h)
	getInventory(t, h)
	if len(saved) != 2 || saved[0] != "76561198000000001 300.00 true" {
		t.Fatalf("записи: %v", saved)
	}
	if inv.calls != 1 {
		t.Errorf("Steam спросили %d раз, ждали 1 (второй раз — из кэша)", inv.calls)
	}

	// фоновая проверка — viewed = false; скрытый инвентарь не записывается
	saved = nil
	h = New(&fakeFaceit{}, invStore{saved: &saved, stale: []string{"76561198000000002"}}).WithInventory(inv)
	h.refreshInventories(context.Background())
	if len(saved) != 1 || saved[0] != "76561198000000002 300.00 false" {
		t.Errorf("фоновая проверка: %v", saved)
	}
	saved = nil
	h = New(&fakeFaceit{}, invStore{saved: &saved, stale: []string{"76561198000000003"}}).WithInventory(&fakeInventory{err: steam.ErrPrivate})
	h.refreshInventories(context.Background())
	if len(saved) != 0 {
		t.Errorf("скрытый инвентарь записался: %v", saved)
	}
}
