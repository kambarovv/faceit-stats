package tracker

import (
	"context"
	"log"
	"time"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/storage"
)

type Tracker struct {
	client   *faceit.Client
	store    *storage.Storage
	interval time.Duration
}

func New(client *faceit.Client, store *storage.Storage, interval time.Duration) *Tracker {
	return &Tracker{client: client, store: store, interval: interval}
}

// Run работает в фоне, пока не отменят context
func (t *Tracker) Run(ctx context.Context) {
	log.Println("tracker started, interval:", t.interval)
	t.checkAll(ctx)

	ticker := time.NewTicker(t.interval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			log.Println("tracker stopped")
			return
		case <-ticker.C:
			t.checkAll(ctx)
		}
	}
}

func (t *Tracker) checkAll(ctx context.Context) {
	players, err := t.store.ListTracked(ctx)
	if err != nil {
		log.Println("tracker: list:", err)
		return
	}

	for _, tp := range players {
		if ctx.Err() != nil {
			return
		}

		p, err := t.client.GetPlayerByID(ctx, tp.PlayerID)
		if err != nil {
			log.Println("tracker:", err)
			continue
		}
		if err := t.store.SaveElo(ctx, p.ID, p.Nickname, p.Games.CS2.Elo, p.Games.CS2.Level); err != nil {
			log.Println("tracker: save:", err)
		}

		time.Sleep(200 * time.Millisecond) // не долбить FACEIT слишком часто
	}
	log.Printf("tracker: checked %d players", len(players))
}
