// Пакет steam — инвентарь CS2 игрока (Steam) и цены скинов (Skinport).
//
// Инвентарь: https://steamcommunity.com/inventory/{steamid}/730/2 — открытый адрес Steam.
// У него жёсткий лимит запросов, поэтому ходим туда не чаще раза в steamInterval,
// а готовые инвентари кэширует обработчик.
//
// Цены: https://api.skinport.com/v1/items — бесплатный открытый API Skinport, без ключа.
// Один запрос — цены сразу всех предметов CS2. Отвечает только со сжатием brotli.
package steam

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strconv"
	"sync"
	"time"

	"github.com/andybalholm/brotli"
)

var (
	ErrPrivate = errors.New("steam: inventory is private") // инвентарь скрыт настройками приватности
	ErrBusy    = errors.New("steam: too many requests")    // лимит Steam — попробовать позже
)

const (
	// steamInterval — не чаще одного запроса к Steam раз в 3 секунды (≈20 в минуту).
	steamInterval = 3 * time.Second
	// maxQueue — дольше ждать своей очереди не будем: лучше честно ответить «попробуй позже».
	maxQueue = 15 * time.Second
	// pricesTTL — цены меняются медленно, а Skinport разрешает всего 8 запросов за 5 минут.
	pricesTTL = time.Hour
	// pricesRetry — если Skinport не ответил, снова пробуем не раньше чем через 5 минут.
	pricesRetry = 5 * time.Minute
	// maxItems — инвентарь в CS2 — до 1000 предметов (без хранилищ), больше одним запросом не взять.
	maxItems = 1000

	iconBase = "https://community.akamai.steamstatic.com/economy/image/"
)

var (
	steamIDRe = regexp.MustCompile(`^7656\d{13}$`)     // Steam ID64 — 17 цифр, начинается с 7656
	iconRe    = regexp.MustCompile(`^[A-Za-z0-9_-]+$`) // icon_url — только безопасные символы
)

// Item — предмет инвентаря. Одинаковые предметы (наклейки, кейсы) склеены, их число — Count.
type Item struct {
	Name     string  `json:"name"`  // market_hash_name: «AK-47 | Redline (Field-Tested)»
	Type     string  `json:"type"`  // «Classified Rifle», «Base Grade Container»…
	Color    string  `json:"color"` // цвет редкости, hex без # («eb4b4b»)
	Icon     string  `json:"icon"`  // картинка 128×128 с CDN Steam
	Count    int     `json:"count"` // сколько таких
	Price    float64 `json:"price"` // цена одного, USD; 0 — цены нет
	Tradable bool    `json:"-"`     // можно продать на рынке (иначе цены не бывает)
}

type Client struct {
	http     *http.Client
	invURL   string // в тестах — адрес поддельного сервера
	priceURL string
	interval time.Duration // пауза между запросами к Steam (в тестах — 0)

	gate sync.Mutex
	next time.Time // когда можно следующий запрос к Steam

	pricesMu  sync.Mutex
	prices    map[string]float64
	pricesAt  time.Time // когда загрузили
	pricesTry time.Time // когда пробовали в последний раз (в том числе неудачно)
}

func New() *Client {
	return &Client{
		http:     &http.Client{Timeout: 20 * time.Second},
		interval: steamInterval,
		invURL:   "https://steamcommunity.com/inventory/%s/730/2?l=english&count=1000",
		priceURL: "https://api.skinport.com/v1/items?app_id=730&currency=USD",
	}
}

// wait — очередь к Steam: каждый следующий запрос не раньше чем через steamInterval после предыдущего.
func (c *Client) wait(ctx context.Context) error {
	c.gate.Lock()
	now := time.Now()
	start := now
	if c.next.After(now) {
		start = c.next
	}
	if start.Sub(now) > maxQueue {
		c.gate.Unlock()
		return ErrBusy
	}
	c.next = start.Add(c.interval)
	c.gate.Unlock()

	select {
	case <-time.After(start.Sub(now)):
		return nil
	case <-ctx.Done():
		return ctx.Err()
	}
}

// inventoryResponse — ответ Steam: assets — что лежит (id класса и количество),
// descriptions — описание каждого класса (название, картинка, редкость).
type inventoryResponse struct {
	Assets []struct {
		ClassID    string `json:"classid"`
		InstanceID string `json:"instanceid"`
		Amount     string `json:"amount"`
	} `json:"assets"`
	Descriptions []struct {
		ClassID        string `json:"classid"`
		InstanceID     string `json:"instanceid"`
		MarketHashName string `json:"market_hash_name"`
		Type           string `json:"type"`
		NameColor      string `json:"name_color"`
		IconURL        string `json:"icon_url"`
		Marketable     int    `json:"marketable"`
	} `json:"descriptions"`
	Total int `json:"total_inventory_count"`
}

// Inventory — инвентарь CS2. truncated — в инвентаре больше maxItems предметов, показаны не все.
func (c *Client) Inventory(ctx context.Context, steamID string) (items []Item, truncated bool, err error) {
	if !steamIDRe.MatchString(steamID) {
		return nil, false, fmt.Errorf("steam: bad steam id %q", steamID)
	}
	if err := c.wait(ctx); err != nil {
		return nil, false, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fmt.Sprintf(c.invURL, steamID), nil)
	if err != nil {
		return nil, false, err
	}
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, false, fmt.Errorf("steam: %w", err)
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusOK:
	case http.StatusForbidden, http.StatusUnauthorized:
		return nil, false, ErrPrivate
	case http.StatusTooManyRequests:
		return nil, false, ErrBusy
	default:
		return nil, false, fmt.Errorf("steam: status %d", resp.StatusCode)
	}

	var inv inventoryResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 20<<20)).Decode(&inv); err != nil {
		return nil, false, fmt.Errorf("steam: decode: %w", err)
	}
	return mergeInventory(inv), inv.Total > len(inv.Assets), nil
}

// mergeInventory склеивает assets с descriptions: одинаковые предметы — одна строка с Count.
func mergeInventory(inv inventoryResponse) []Item {
	type key struct{ class, instance string }
	desc := make(map[key]int, len(inv.Descriptions))
	for i, d := range inv.Descriptions {
		desc[key{d.ClassID, d.InstanceID}] = i
	}
	index := map[string]int{} // market_hash_name → место в items
	var items []Item
	for _, a := range inv.Assets {
		di, ok := desc[key{a.ClassID, a.InstanceID}]
		if !ok {
			continue
		}
		d := inv.Descriptions[di]
		n, err := strconv.Atoi(a.Amount)
		if err != nil || n < 1 {
			n = 1
		}
		if i, ok := index[d.MarketHashName]; ok {
			items[i].Count += n
			continue
		}
		icon := ""
		if iconRe.MatchString(d.IconURL) {
			icon = iconBase + d.IconURL + "/128fx128f"
		}
		index[d.MarketHashName] = len(items)
		items = append(items, Item{
			Name:     d.MarketHashName,
			Type:     d.Type,
			Color:    hexColor(d.NameColor),
			Icon:     icon,
			Count:    n,
			Tradable: d.Marketable == 1,
		})
		if len(items) >= maxItems {
			break
		}
	}
	return items
}

// hexColor пропускает только цвет вида «eb4b4b» — он попадёт прямо в стиль на сайте.
func hexColor(s string) string {
	if len(s) != 6 {
		return ""
	}
	for _, r := range s {
		if !(r >= '0' && r <= '9' || r >= 'a' && r <= 'f' || r >= 'A' && r <= 'F') {
			return ""
		}
	}
	return s
}

// Prices — цены всех предметов CS2 на Skinport (USD): market_hash_name → цена.
// Держим в памяти час. Не загрузились — отдаём старые, если есть.
// Пока один запрос грузит цены, остальные ждут его под мьютексом, а не идут в Skinport сами.
func (c *Client) Prices(ctx context.Context) (map[string]float64, error) {
	c.pricesMu.Lock()
	defer c.pricesMu.Unlock()
	now := time.Now()
	if c.prices != nil && now.Sub(c.pricesAt) < pricesTTL {
		return c.prices, nil
	}
	if now.Sub(c.pricesTry) < pricesRetry {
		if c.prices != nil {
			return c.prices, nil
		}
		return nil, errors.New("skinport: prices unavailable, retry later")
	}
	c.pricesTry = now

	prices, err := c.loadPrices(ctx)
	if err != nil {
		if c.prices != nil {
			return c.prices, nil // старые цены лучше, чем никаких
		}
		return nil, err
	}
	c.prices, c.pricesAt = prices, now
	return prices, nil
}

func (c *Client) loadPrices(ctx context.Context) (map[string]float64, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.priceURL, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept-Encoding", "br") // без этого Skinport отвечает 406
	resp, err := c.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("skinport: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("skinport: status %d", resp.StatusCode)
	}

	// Сам Go распаковывает только gzip, brotli — через библиотеку: оборачиваем тело ответа.
	var body io.Reader = resp.Body
	if resp.Header.Get("Content-Encoding") == "br" {
		body = brotli.NewReader(resp.Body)
	}
	var list []struct {
		Name      string   `json:"market_hash_name"`
		Suggested *float64 `json:"suggested_price"`
		Median    *float64 `json:"median_price"`
		Min       *float64 `json:"min_price"`
	}
	if err := json.NewDecoder(io.LimitReader(body, 64<<20)).Decode(&list); err != nil {
		return nil, fmt.Errorf("skinport: decode: %w", err)
	}
	prices := make(map[string]float64, len(list))
	for _, it := range list {
		// Рекомендованная цена Skinport; если её нет — медиана продаж, потом минимальная.
		for _, p := range []*float64{it.Suggested, it.Median, it.Min} {
			if p != nil && *p > 0 {
				prices[it.Name] = *p
				break
			}
		}
	}
	return prices, nil
}
