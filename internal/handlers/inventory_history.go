package handlers

import (
	"context"
	"errors"
	"log"
	"time"

	"faceit-stats/internal/steam"
)

// Фоновое обновление стоимости инвентарей — чтобы график в профиле шёл каждый день,
// даже если сам игрок заходит раз в неделю. Обновляем только инвентари, которые открывали на сайте
// за последние inventoryActiveDays дней: у Steam жёсткий лимит, лишних запросов не делаем.

const (
	inventoryActiveDays = 30
	inventoryCheckEvery = time.Hour
	// inventoryBatch — сколько инвентарей обновляем за один заход (раз в час).
	inventoryBatch = 60
	// inventoryPause — пауза между запросами к Steam: посетители сайта в это время тоже открывают инвентари,
	// и их запросы не должны стоять в очереди за фоновой проверкой.
	inventoryPause = 20 * time.Second
)

// RunInventoryHistory работает, пока не отменят ctx (в main.go — при остановке сервера).
func (h *Handler) RunInventoryHistory(ctx context.Context) {
	if h.inv == nil {
		return
	}
	ticker := time.NewTicker(inventoryCheckEvery)
	defer ticker.Stop()
	for {
		h.refreshInventories(ctx)
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

func (h *Handler) refreshInventories(ctx context.Context) {
	ids, err := h.store.StaleInventories(ctx, time.Now().AddDate(0, 0, -inventoryActiveDays), inventoryBatch)
	if err != nil {
		log.Println("inventory history:", err)
		return
	}
	for i, id := range ids {
		if i > 0 {
			select {
			case <-ctx.Done():
				return
			case <-time.After(inventoryPause):
			}
		}
		resp, err := h.fetchInventory(ctx, id)
		if errors.Is(err, steam.ErrBusy) {
			log.Println("inventory history: steam busy — продолжим через час")
			return
		}
		if err != nil {
			log.Println("inventory history:", err)
			continue
		}
		if resp.Status != "ok" || !resp.Priced {
			continue // скрыли инвентарь или нет цен — пропускаем день
		}
		if err := h.store.SaveInventoryValue(ctx, id, resp.Total, resp.Count, false); err != nil {
			log.Println("inventory history: save:", err)
		}
		h.storeInventory(id, resp, inventoryTTL) // свежий инвентарь пригодится и посетителям
	}
}
