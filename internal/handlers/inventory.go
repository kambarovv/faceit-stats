package handlers

import (
	"context"
	"errors"
	"log"
	"math"
	"net/http"
	"sort"
	"sync"
	"time"

	"faceit-stats/internal/steam"
)

// Инвентарь CS2: GET /api/player/{nick}/inventory
// Steam ID берём из профиля FACEIT, предметы — у Steam, цены — у Skinport (пакет steam).

// InventoryAPI — то, что нужно от пакета steam (в тестах — подделка).
type InventoryAPI interface {
	Inventory(ctx context.Context, steamID string) ([]steam.Item, bool, error)
	Prices(ctx context.Context) (map[string]float64, error)
}

const (
	// inventoryTTL — у Steam жёсткий лимит, а инвентарь меняется редко.
	inventoryTTL = 6 * time.Hour
	// privateTTL — скрытый инвентарь проверяем снова через час: вдруг игрок его открыл.
	privateTTL = time.Hour
	// inventoryMaxEntries — сколько инвентарей держим в памяти.
	inventoryMaxEntries = 500
)

type inventoryCache struct {
	mu      sync.Mutex
	entries map[string]inventoryEntry
}

type inventoryEntry struct {
	data    InventoryResponse
	expires time.Time
}

type InventoryResponse struct {
	// Status: "ok", "private" (инвентарь скрыт), "no_steam" (к FACEIT не привязан Steam).
	Status    string       `json:"status"`
	Nickname  string       `json:"nickname"`
	SteamURL  string       `json:"steam_url,omitempty"` // инвентарь на сайте Steam
	Total     float64      `json:"total"`               // стоимость всего, USD
	Count     int          `json:"count"`               // предметов (с повторами)
	Priced    bool         `json:"priced"`              // цены загрузились
	Truncated bool         `json:"truncated"`           // предметов больше 1000 — посчитаны не все
	Items     []steam.Item `json:"items"`               // дорогие сверху
}

// WithInventory подключает инвентарь (в main.go — steam.New()). Без него /inventory отвечает 503.
func (h *Handler) WithInventory(inv InventoryAPI) *Handler {
	h.inv = inv
	h.inventory = inventoryCache{entries: map[string]inventoryEntry{}}
	return h
}

func (h *Handler) Inventory(w http.ResponseWriter, r *http.Request) {
	if h.inv == nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "inventory disabled"})
		return
	}
	p, err := h.client.GetPlayer(r.Context(), r.PathValue("nick"))
	if err != nil {
		writeError(w, err)
		return
	}
	if p.SteamID == "" {
		writeJSON(w, http.StatusOK, InventoryResponse{Status: "no_steam", Nickname: p.Nickname, Items: []steam.Item{}})
		return
	}

	h.inventory.mu.Lock()
	e, ok := h.inventory.entries[p.SteamID]
	h.inventory.mu.Unlock()
	if ok && time.Now().Before(e.expires) {
		e.data.Nickname = p.Nickname // ник могли сменить, а Steam тот же
		writeJSON(w, http.StatusOK, e.data)
		return
	}

	resp := InventoryResponse{
		Status:   "ok",
		Nickname: p.Nickname,
		SteamURL: "https://steamcommunity.com/profiles/" + p.SteamID + "/inventory/#730",
		Items:    []steam.Item{},
	}
	items, truncated, err := h.inv.Inventory(r.Context(), p.SteamID)
	switch {
	case errors.Is(err, steam.ErrPrivate):
		resp.Status = "private"
		h.storeInventory(p.SteamID, resp, privateTTL)
		writeJSON(w, http.StatusOK, resp)
		return
	case errors.Is(err, steam.ErrBusy):
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "steam busy"})
		return
	case err != nil:
		writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
		return
	}

	// Цены — дополнительная информация: без них инвентарь всё равно показываем.
	prices, err := h.inv.Prices(r.Context())
	if err != nil {
		log.Println("inventory: prices:", err)
	}
	resp.Priced = prices != nil
	resp.Truncated = truncated
	resp.Items = priceItems(items, prices)
	for _, it := range resp.Items {
		resp.Count += it.Count
		resp.Total += it.Price * float64(it.Count)
	}
	resp.Total = math.Round(resp.Total*100) / 100

	h.storeInventory(p.SteamID, resp, inventoryTTL)
	writeJSON(w, http.StatusOK, resp)
}

// priceItems ставит цены и сортирует: дорогие сверху, без цены — в конце (по имени).
func priceItems(items []steam.Item, prices map[string]float64) []steam.Item {
	out := make([]steam.Item, len(items))
	copy(out, items)
	for i := range out {
		if out[i].Tradable {
			out[i].Price = prices[out[i].Name] // нет в списке — 0
		}
	}
	sort.SliceStable(out, func(i, j int) bool {
		if out[i].Price != out[j].Price {
			return out[i].Price > out[j].Price
		}
		return out[i].Name < out[j].Name
	})
	return out
}

func (h *Handler) storeInventory(key string, data InventoryResponse, ttl time.Duration) {
	h.inventory.mu.Lock()
	defer h.inventory.mu.Unlock()
	now := time.Now()
	for k, e := range h.inventory.entries {
		if now.After(e.expires) {
			delete(h.inventory.entries, k)
		}
	}
	if len(h.inventory.entries) >= inventoryMaxEntries {
		return
	}
	h.inventory.entries[key] = inventoryEntry{data: data, expires: now.Add(ttl)}
}
