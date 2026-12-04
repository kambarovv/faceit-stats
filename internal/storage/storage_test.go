package storage

import (
	"context"
	"errors"
	"os"
	"strconv"
	"strings"
	"testing"
	"time"
)

// testStore подключается к ОТДЕЛЬНОЙ тестовой базе из TEST_DATABASE_URL.
// Нет переменной — тест пропускается (локально так и есть: Postgres общий с другими проектами).
// Имя базы обязано заканчиваться на "_test" — так тесты не смогут испортить рабочую faceit_stats.
func testStore(t *testing.T) *Storage {
	t.Helper() // в сообщениях об ошибке Go покажет строку теста, а не этой функции
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL не задан — тесты базы пропущены")
	}
	ctx := context.Background()
	s, err := New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(s.Close) // закроем подключение, когда тест закончится

	var name string
	if err := s.pool.QueryRow(ctx, `SELECT current_database()`).Scan(&name); err != nil {
		t.Fatal(err)
	}
	if !strings.HasSuffix(name, "_test") {
		t.Fatalf("база %q — не тестовая (нужно имя *_test), тесты остановлены", name)
	}
	if err := s.Migrate(ctx); err != nil {
		t.Fatal(err)
	}
	return s
}

// uniq — уникальная строка, чтобы тесты не мешали друг другу и прошлым запускам.
func uniq(prefix string) string {
	return prefix + "-" + strconv.FormatInt(time.Now().UnixNano(), 36)
}

func TestSaveEloOnlyOnChange(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	id, nick := uniq("p"), uniq("nick")
	t.Cleanup(func() { s.pool.Exec(ctx, `DELETE FROM elo_history WHERE player_id = $1`, id) })

	for _, elo := range []int{1000, 1000, 1025, 1025, 1000} {
		if err := s.SaveElo(ctx, id, nick, elo, 5); err != nil {
			t.Fatal(err)
		}
	}
	points, err := s.History(ctx, strings.ToUpper(nick)) // ник без учёта регистра
	if err != nil {
		t.Fatal(err)
	}
	// повторы подряд не пишутся: 1000, 1025, 1000
	if len(points) != 3 || points[0].Elo != 1000 || points[1].Elo != 1025 || points[2].Elo != 1000 {
		t.Errorf("история %+v, ждали 1000 → 1025 → 1000", points)
	}
}

func TestEloBaselines(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	old, fresh, zero := uniq("old"), uniq("fresh"), uniq("zero")
	t.Cleanup(func() {
		s.pool.Exec(ctx, `DELETE FROM elo_history WHERE player_id = ANY($1)`, []string{old, fresh, zero})
	})

	now := time.Now()
	insert := func(id string, elo int, at time.Time) {
		_, err := s.pool.Exec(ctx,
			`INSERT INTO elo_history (player_id, nickname, elo, level, recorded_at) VALUES ($1, $1, $2, 5, $3)`,
			id, elo, at)
		if err != nil {
			t.Fatal(err)
		}
	}
	insert(old, 900, now.Add(-10*24*time.Hour))
	insert(old, 950, now.Add(-8*24*time.Hour)) // последняя запись до границы — она и нужна
	insert(old, 1000, now.Add(-2*24*time.Hour))
	insert(fresh, 1100, now.Add(-3*24*time.Hour)) // истории меньше недели — берём самую раннюю
	insert(fresh, 1150, now.Add(-1*24*time.Hour))
	insert(zero, 0, now.Add(-9*24*time.Hour)) // ELO 0 не считаем
	insert(zero, 500, now.Add(-1*24*time.Hour))

	got, err := s.EloBaselines(ctx, []string{old, fresh, zero}, now.Add(-7*24*time.Hour))
	if err != nil {
		t.Fatal(err)
	}
	want := map[string]int{old: 950, fresh: 1100, zero: 500}
	for id, elo := range want {
		if got[id].Elo != elo {
			t.Errorf("%s: база %d, ждали %d", id, got[id].Elo, elo)
		}
	}
}

func TestFriendsAndTracking(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()
	email := uniq("user") + "@example.com"
	userID, err := s.CreateUser(ctx, email, "hash", "")
	if err != nil {
		t.Fatal(err)
	}
	pid := uniq("pid")
	t.Cleanup(func() {
		s.pool.Exec(ctx, `DELETE FROM users WHERE id = $1`, userID) // друзья удалятся каскадом
		s.pool.Exec(ctx, `DELETE FROM tracked_players WHERE player_id = $1`, pid)
	})

	if _, err := s.CreateUser(ctx, email, "hash", ""); !errors.Is(err, ErrEmailTaken) {
		t.Errorf("повторный email: ошибка %v, ждали ErrEmailTaken", err)
	}

	if err := s.AddFriend(ctx, userID, pid, "Friend1"); err != nil {
		t.Fatal(err)
	}
	friends, err := s.ListFriends(ctx, userID)
	if err != nil || len(friends) != 1 || friends[0].Nickname != "Friend1" {
		t.Fatalf("друзья %+v, %v", friends, err)
	}
	removed, err := s.RemoveFriend(ctx, userID, "friend1") // ник без учёта регистра
	if err != nil || !removed {
		t.Errorf("RemoveFriend = %v, %v; ждали удаление", removed, err)
	}

	if ok, _ := s.IsTracked(ctx, pid); ok {
		t.Error("игрок ещё не отслеживается")
	}
	if err := s.AddTracked(ctx, pid, "Friend1"); err != nil {
		t.Fatal(err)
	}
	if ok, err := s.IsTracked(ctx, pid); !ok || err != nil {
		t.Errorf("IsTracked = %v, %v; ждали true", ok, err)
	}
}

func TestDigestRecipients(t *testing.T) {
	s := testStore(t)
	ctx := context.Background()

	// isIn — есть ли пользователь среди получателей (в тестовой базе могут быть и другие).
	isIn := func(id int) bool {
		t.Helper()
		users, err := s.DigestRecipients(ctx, time.Now().Add(-6*24*time.Hour))
		if err != nil {
			t.Fatal(err)
		}
		for _, u := range users {
			if u.ID == id {
				return true
			}
		}
		return false
	}

	id, err := s.CreateUser(ctx, uniq("digest")+"@x.test", "hash", "nick")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.DeleteUser(ctx, id) })

	if err := s.SetWeeklyDigest(ctx, id, true); err != nil {
		t.Fatal(err)
	}
	if isIn(id) {
		t.Error("почта не подтверждена, а письмо собираемся отправить")
	}
	if err := s.MarkEmailVerified(ctx, id); err != nil {
		t.Fatal(err)
	}
	if !isIn(id) {
		t.Fatal("подтвердил почту и включил письмо — должен быть в списке")
	}
	if err := s.MarkDigestSent(ctx, id); err != nil {
		t.Fatal(err)
	}
	if isIn(id) {
		t.Error("письмо уже ушло на этой неделе — второй раз не отправляем")
	}
	u, err := s.GetUserByID(ctx, id)
	if err != nil || !u.WeeklyDigest {
		t.Errorf("WeeklyDigest не прочитался: %v %v", u.WeeklyDigest, err)
	}
}
