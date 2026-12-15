package storage

import (
	"context"
	"math"
	"time"
)

// InventoryPoint — стоимость инвентаря в один день (USD).
type InventoryPoint struct {
	Day   time.Time `json:"day"`
	Value float64   `json:"value"`
}

// SaveInventoryValue записывает стоимость инвентаря за сегодня (UTC). Уже есть запись — обновляет.
// viewed = true — инвентарь открыли на сайте; false — обновила фоновая проверка.
// Деньги храним в центах (целое число): у float в базе бывают «копейки» вроде 11.669999.
func (s *Storage) SaveInventoryValue(ctx context.Context, steamID string, value float64, items int, viewed bool) error {
	_, err := s.pool.Exec(ctx,
		`INSERT INTO inventory_values (steam_id, day, value_cents, items, viewed)
		 VALUES ($1, (now() AT TIME ZONE 'UTC')::date, $2, $3, $4)
		 ON CONFLICT (steam_id, day) DO UPDATE SET value_cents = EXCLUDED.value_cents, items = EXCLUDED.items,
		     viewed = inventory_values.viewed OR EXCLUDED.viewed`,
		steamID, int64(math.Round(value*100)), items, viewed)
	return err
}

// InventoryHistory — стоимость по дням, начиная с since, от старых к новым.
func (s *Storage) InventoryHistory(ctx context.Context, steamID string, since time.Time) ([]InventoryPoint, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT day, value_cents FROM inventory_values
		 WHERE steam_id = $1 AND day >= $2::date ORDER BY day`, steamID, since)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := []InventoryPoint{}
	for rows.Next() {
		var p InventoryPoint
		var cents int64
		if err := rows.Scan(&p.Day, &cents); err != nil {
			return nil, err
		}
		p.Value = float64(cents) / 100
		list = append(list, p)
	}
	return list, rows.Err()
}

// LatestInventoryValues — последняя известная стоимость для каждого Steam ID (рейтинг друзей).
// Ключ map — steam_id; кого ни разу не проверяли — в map нет.
func (s *Storage) LatestInventoryValues(ctx context.Context, steamIDs []string) (map[string]InventoryPoint, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT DISTINCT ON (steam_id) steam_id, day, value_cents FROM inventory_values
		 WHERE steam_id = ANY($1) ORDER BY steam_id, day DESC`, steamIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := map[string]InventoryPoint{}
	for rows.Next() {
		var id string
		var p InventoryPoint
		var cents int64
		if err := rows.Scan(&id, &p.Day, &cents); err != nil {
			return nil, err
		}
		p.Value = float64(cents) / 100
		out[id] = p
	}
	return out, rows.Err()
}

// StaleInventories — Steam ID, которые открывали на сайте с activeSince, но сегодня (UTC) ещё не проверяли.
// Их раз в день обновляет фоновая проверка (handlers.RunInventoryHistory) — чтобы график шёл каждый день,
// а у Steam мы не спрашивали инвентари тех, кто функцией не пользуется.
func (s *Storage) StaleInventories(ctx context.Context, activeSince time.Time, limit int) ([]string, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT steam_id FROM inventory_values
		 GROUP BY steam_id
		 HAVING max(day) FILTER (WHERE viewed) >= $1::date AND max(day) < (now() AT TIME ZONE 'UTC')::date
		 ORDER BY max(day)
		 LIMIT $2`, activeSince, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}
