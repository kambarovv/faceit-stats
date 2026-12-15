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
	"faceit-stats/internal/storage"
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

	// History — стоимость по дням за inventoryHistoryDays (из нашей базы, не из кэша); null — база не ответила.
	History []storage.InventoryPoint `json:"history"`
}

// inventoryHistoryDays — за сколько дней показываем график стоимости.
const inventoryHistoryDays = 90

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
	e, cached := h.inventory.entries[p.SteamID]
	h.inventory.mu.Unlock()
	var resp InventoryResponse
	if cached && time.Now().Before(e.expires) {
		resp = e.data
	} else {
		resp, err = h.fetchInventory(r.Context(), p.SteamID)
		switch {
		case errors.Is(err, steam.ErrBusy):
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "steam busy"})
			return
		case err != nil:
			writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
			return
		}
		if resp.Status == "private" {
			h.storeInventory(p.SteamID, resp, privateTTL)
		} else {
			h.storeInventory(p.SteamID, resp, inventoryTTL)
		}
	}
	resp.Nickname = p.Nickname // ник могли сменить, а Steam тот же

	if resp.Status == "ok" {
		// Запись в историю — вспомогательная: база не ответила — инвентарь всё равно показываем.
		// Каждый просмотр отмечает инвентарь как «открытый» (viewed): его будет обновлять фоновая проверка.
		if resp.Priced {
			if err := h.store.SaveInventoryValue(r.Context(), p.SteamID, resp.Total, resp.Count, true); err != nil {
				log.Println("inventory: save value:", err)
			}
		}
		hist, err := h.store.InventoryHistory(r.Context(), p.SteamID, time.Now().AddDate(0, 0, -inventoryHistoryDays))
		if err != nil {
			log.Println("inventory: history:", err)
		}
		resp.History = hist
	}
	writeJSON(w, http.StatusOK, resp)
}

// fetchInventory — инвентарь у Steam и цены у Skinport. Скрытый инвентарь — Status "private" без ошибки.
// steam.ErrBusy — Steam просит подождать.
func (h *Handler) fetchInventory(ctx context.Context, steamID string) (InventoryResponse, error) {
	resp := InventoryResponse{
		Status:   "ok",
		SteamURL: "https://steamcommunity.com/profiles/" + steamID + "/inventory/#730",
		Items:    []steam.Item{},
	}
	items, truncated, err := h.inv.Inventory(ctx, steamID)
	if errors.Is(err, steam.ErrPrivate) {
		resp.Status = "private"
		return resp, nil
	}
	if err != nil {
		return resp, err
	}

	// Цены — дополнительная информация: без них инвентарь всё равно показываем.
	prices, err := h.inv.Prices(ctx)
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
	return resp, nil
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
