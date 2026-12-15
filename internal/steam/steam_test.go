package steam

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/andybalholm/brotli"
)

const inventoryJSON = `{
 "assets": [
  {"classid":"1","instanceid":"0","amount":"1"},
  {"classid":"2","instanceid":"0","amount":"1"},
  {"classid":"2","instanceid":"0","amount":"1"},
  {"classid":"3","instanceid":"0","amount":"1"}
 ],
 "descriptions": [
  {"classid":"1","instanceid":"0","market_hash_name":"AK-47 | Redline (Field-Tested)","type":"Classified Rifle","name_color":"D2D2D2","icon_url":"abc_-1","marketable":1},
  {"classid":"2","instanceid":"0","market_hash_name":"Recoil Case","type":"Base Grade Container","name_color":"<script>","icon_url":"bad/../url","marketable":1},
  {"classid":"3","instanceid":"0","market_hash_name":"Service Medal","type":"Extraordinary Collectible","name_color":"d2d2d2","icon_url":"x","marketable":0}
 ],
 "total_inventory_count": 4
}`

func testClient(srv *httptest.Server) *Client {
	c := New()
	c.invURL = srv.URL + "/inventory/%s"
	c.priceURL = srv.URL + "/prices"
	c.interval = 0
	return c
}

func TestInventory(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/inventory/76561198000000001":
			w.Write([]byte(inventoryJSON))
		case "/inventory/76561198000000002":
			w.WriteHeader(http.StatusForbidden)
		default:
			w.WriteHeader(http.StatusTooManyRequests)
		}
	}))
	defer srv.Close()
	c := testClient(srv)

	items, truncated, err := c.Inventory(t.Context(), "76561198000000001")
	if err != nil {
		t.Fatal(err)
	}
	if truncated || len(items) != 3 {
		t.Fatalf("ждали 3 предмета без обрезки, получили %d (truncated=%v)", len(items), truncated)
	}
	if items[1].Name != "Recoil Case" || items[1].Count != 2 {
		t.Errorf("два одинаковых кейса должны склеиться: %+v", items[1])
	}
	if items[0].Icon == "" || items[1].Icon != "" {
		t.Errorf("картинка: хорошая %q, плохая должна быть пустой: %q", items[0].Icon, items[1].Icon)
	}
	if items[1].Color != "" || items[0].Color != "D2D2D2" {
		t.Errorf("цвет: %q и %q", items[0].Color, items[1].Color)
	}
	if items[2].Tradable {
		t.Error("медаль не продаётся")
	}

	if _, _, err := c.Inventory(t.Context(), "76561198000000002"); !errors.Is(err, ErrPrivate) {
		t.Errorf("403 → ErrPrivate, получили %v", err)
	}
	if _, _, err := c.Inventory(t.Context(), "76561198000000003"); !errors.Is(err, ErrBusy) {
		t.Errorf("429 → ErrBusy, получили %v", err)
	}
	if _, _, err := c.Inventory(t.Context(), "../../etc"); err == nil {
		t.Error("кривой Steam ID нельзя подставлять в адрес")
	}
}

func TestPricesBrotliAndCache(t *testing.T) {
	calls := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls++
		if r.Header.Get("Accept-Encoding") != "br" {
			w.WriteHeader(http.StatusNotAcceptable)
			return
		}
		w.Header().Set("Content-Encoding", "br")
		bw := brotli.NewWriter(w)
		bw.Write([]byte(`[
		 {"market_hash_name":"AK-47 | Redline (Field-Tested)","suggested_price":42.5,"median_price":40,"min_price":38},
		 {"market_hash_name":"Recoil Case","suggested_price":null,"median_price":null,"min_price":0.9},
		 {"market_hash_name":"Nothing","suggested_price":null,"median_price":null,"min_price":null}
		]`))
		bw.Close()
	}))
	defer srv.Close()
	c := testClient(srv)

	prices, err := c.Prices(t.Context())
	if err != nil {
		t.Fatal(err)
	}
	if prices["AK-47 | Redline (Field-Tested)"] != 42.5 || prices["Recoil Case"] != 0.9 {
		t.Errorf("цены: %v", prices)
	}
	if _, ok := prices["Nothing"]; ok {
		t.Error("предмет без цены не должен попасть в список")
	}
	if _, err := c.Prices(t.Context()); err != nil || calls != 1 {
		t.Errorf("второй раз — из памяти: запросов %d, ошибка %v", calls, err)
	}
}
