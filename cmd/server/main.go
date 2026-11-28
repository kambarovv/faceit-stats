package main

import (
	"fmt"
	"os"
	"sync"

	"faceit-stats/internal/faceit"
	"faceit-stats/internal/stats"

	"github.com/joho/godotenv"
)

type profile struct {
	player *faceit.Player
	stats  faceit.PlayerStats
	err    error
}

func load(client *faceit.Client, nickname string) profile {
	p, err := client.GetPlayer(nickname)
	if err != nil {
		return profile{err: err}
	}
	raw, err := client.GetStats(p.ID)
	if err != nil {
		return profile{err: err}
	}
	return profile{player: p, stats: raw.Summary()}
}

func printProfile(pr profile) {
	p, ps := pr.player, pr.stats
	fmt.Printf("%s (%s) | Level: %d | ELO: %d\n", p.Nickname, p.Country, p.Games.CS2.Level, p.Games.CS2.Elo)
	fmt.Printf("Матчей: %d | Винрейт: %.0f%%\n", ps.Matches, ps.WinRate)
	fmt.Printf("K/D: %.2f | ADR: %.1f | HS: %.0f%%\n", ps.KD, ps.ADR, ps.Headshots)
	fmt.Printf("🏷 Главная роль: %s\n", stats.MainRole(ps))
}

func printCompare(a, b profile) {
	fmt.Printf("\n⚔️  %s vs %s\n\n", a.player.Nickname, b.player.Nickname)
	for _, r := range stats.Compare(a.stats, b.stats) {
		mark := "="
		if r.A > r.B {
			mark = "◀"
		} else if r.B > r.A {
			mark = "▶"
		}
		fmt.Printf("%-15s %7.2f  %s  %-7.2f\n", r.Name, r.A, mark, r.B)
	}
}

func main() {
	if err := godotenv.Load(); err != nil {
		fmt.Println("Error: cannot read .env file")
		return
	}
	apiKey := os.Getenv("FACEIT_API_KEY")
	if apiKey == "" {
		fmt.Println("Error: FACEIT_API_KEY is empty")
		return
	}

	nicks := os.Args[1:]
	if len(nicks) < 1 || len(nicks) > 2 {
		fmt.Println("Usage: go run ./cmd/server <nick> [nick2]")
		return
	}

	client := faceit.NewClient(apiKey)

	results := make([]profile, len(nicks))
	var wg sync.WaitGroup
	for i, nick := range nicks {
		wg.Add(1)
		go func() {
			defer wg.Done()
			results[i] = load(client, nick)
		}()
	}
	wg.Wait()

	for _, r := range results {
		if r.err != nil {
			fmt.Println("Error:", r.err)
			return
		}
	}

	for _, r := range results {
		printProfile(r)
		fmt.Println()
	}

	if len(results) == 2 {
		printCompare(results[0], results[1])
	}
}
