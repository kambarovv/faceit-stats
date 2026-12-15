package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"net/http/httptest"
	"testing"

	"faceit-stats/internal/steam"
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
