package push

import (
	"strings"
	"testing"
	"time"

	"faceit-stats/internal/storage"
)

func intp(n int) *int { return &n }

// Вторник — недельное уведомление не мешает проверкам друзей и цели.
var tuesday = time.Date(2026, 12, 15, 12, 0, 0, 0, time.UTC)

func TestDecideFirstCheckIsSilent(t *testing.T) {
	msgs, st := Decide(Input{
		Lang: "ru", Nickname: "me", Elo: 1500, Goal: intp(1400), Now: tuesday,
		Friends: []FriendElo{{ID: "a", Nickname: "A", Elo: 1700}, {ID: "b", Nickname: "B", Elo: 1200}},
	})
	if len(msgs) != 0 {
		t.Fatalf("первая проверка не должна ничего слать, а прислала %d", len(msgs))
	}
	if !st.Found || len(st.FriendsAbove) != 1 || st.FriendsAbove[0] != "a" {
		t.Errorf("выше нас — только a, а запомнили %v", st.FriendsAbove)
	}
	if st.GoalNotified == nil || *st.GoalNotified != 1400 {
		t.Errorf("уже достигнутую цель запоминаем молча, а goal_notified = %v", st.GoalNotified)
	}
}

func TestDecideFriends(t *testing.T) {
	prev := storage.PushState{Found: true, FriendsAbove: []string{"a", "c"}}
	msgs, st := Decide(Input{
		Lang: "en", Nickname: "me", Elo: 1500, Now: tuesday, State: prev,
		Friends: []FriendElo{
			{ID: "a", Nickname: "A", Elo: 1400}, // был выше — теперь ниже: «ты обогнал A»
			{ID: "b", Nickname: "B", Elo: 1600}, // был ниже — теперь выше: «B теперь выше тебя»
			{ID: "c", Nickname: "C", Elo: 1500}, // равный ELO — остаётся, где был, без уведомления
		},
	})
	if len(msgs) != 2 {
		t.Fatalf("ждали 2 уведомления, а их %d: %+v", len(msgs), msgs)
	}
	if msgs[0].Title != "You passed A" || msgs[1].Title != "B is now above you" {
		t.Errorf("заголовки: %q, %q", msgs[0].Title, msgs[1].Title)
	}
	if msgs[1].Body != "B: 1600 ELO · you: 1500 ELO" || msgs[1].URL != "/friends" {
		t.Errorf("текст или ссылка: %q, %q", msgs[1].Body, msgs[1].URL)
	}
	if strings.Join(st.FriendsAbove, ",") != "b,c" {
		t.Errorf("выше нас теперь b и c, а запомнили %v", st.FriendsAbove)
	}
}

func TestDecideAheadLimit(t *testing.T) {
	var friends []FriendElo
	for _, id := range []string{"a", "b", "c", "d", "e"} {
		friends = append(friends, FriendElo{ID: id, Nickname: id, Elo: 2000})
	}
	msgs, st := Decide(Input{Lang: "en", Elo: 1000, Now: tuesday, Friends: friends, State: storage.PushState{Found: true}})
	if len(msgs) != maxAheadPerCheck {
		t.Errorf("за раз не больше %d «обогнал», а пришло %d", maxAheadPerCheck, len(msgs))
	}
	if len(st.FriendsAbove) != 5 {
		t.Errorf("запомнить нужно всех 5, а запомнили %d", len(st.FriendsAbove))
	}
}

func TestDecideGoalOnce(t *testing.T) {
	in := Input{Lang: "de", Nickname: "me", Elo: 2010, Goal: intp(2000), Now: tuesday, State: storage.PushState{Found: true}}
	msgs, st := Decide(in)
	if len(msgs) != 1 || msgs[0].Title != "Ziel erreicht: 2000 ELO" || msgs[0].URL != "/de/player/me?tab=elo" {
		t.Fatalf("ждали одно уведомление о цели, а получили %+v", msgs)
	}
	in.State = st
	if msgs, _ := Decide(in); len(msgs) != 0 {
		t.Errorf("о той же цели второй раз не сообщаем, а прислали %+v", msgs)
	}
	in.Goal = intp(2005) // новая цель, уже достигнута
	if msgs, _ := Decide(in); len(msgs) != 1 {
		t.Errorf("о новой цели сообщаем, а прислали %d", len(msgs))
	}
}

func TestDecideWeekly(t *testing.T) {
	monday := time.Date(2026, 12, 21, 10, 0, 0, 0, time.UTC)
	in := Input{Lang: "ru", Nickname: "me", Elo: 1545, BaseElo: intp(1500), Now: monday, State: storage.PushState{Found: true}}
	msgs, st := Decide(in)
	if len(msgs) != 1 || msgs[0].Body != "1545 ELO (+45 за 7 дней)" {
		t.Fatalf("недельное: %+v", msgs)
	}
	in.State = st
	in.Now = monday.Add(time.Hour)
	if msgs, _ := Decide(in); len(msgs) != 0 {
		t.Errorf("второй раз за понедельник не шлём, а прислали %+v", msgs)
	}
	early := Input{Lang: "en", Elo: 1500, Now: time.Date(2026, 12, 21, 8, 0, 0, 0, time.UTC), State: storage.PushState{Found: true}}
	if msgs, _ := Decide(early); len(msgs) != 0 {
		t.Errorf("до 09:00 UTC не шлём, а прислали %+v", msgs)
	}
}

func TestTextsComplete(t *testing.T) {
	for _, lang := range []string{"en", "ru", "uz", "uk", "pt", "es", "de", "pl", "tr"} {
		tx, ok := allTexts[lang]
		if !ok {
			t.Errorf("нет текстов для %s", lang)
			continue
		}
		for name, s := range map[string]string{
			"AheadTitle": tx.AheadTitle, "AheadBody": tx.AheadBody, "PassedTitle": tx.PassedTitle,
			"PassedBody": tx.PassedBody, "GoalTitle": tx.GoalTitle, "GoalBody": tx.GoalBody,
			"WeekTitle": tx.WeekTitle, "WeekBody": tx.WeekBody, "WeekBodyFlat": tx.WeekBodyFlat,
			"TestTitle": tx.TestTitle, "TestBody": tx.TestBody,
		} {
			if s == "" {
				t.Errorf("%s: пустой %s", lang, name)
			}
		}
	}
	if textsFor("xx").AheadTitle != allTexts["en"].AheadTitle {
		t.Error("неизвестный язык — английский")
	}
}

func TestAllowedEndpoint(t *testing.T) {
	for raw, want := range map[string]bool{
		"https://fcm.googleapis.com/fcm/send/abc":                   true,
		"https://updates.push.services.mozilla.com/wpush/v2/x":      true,
		"https://web.push.apple.com/QGx":                            true,
		"https://wns2-par02p.notify.windows.com/w/?token=1":         true,
		"http://fcm.googleapis.com/fcm/send/abc":                    false, // не https
		"https://localhost/x":                                       false,
		"https://169.254.169.254/latest":                            false,
		"https://fcm.googleapis.com.evil.com/x":                     false,
		"https://evilpush.apple.com.example/x":                      false,
		"https://fcm.googleapis.com:8443/x":                         false, // чужой порт
		"https://user@fcm.googleapis.com/x":                         false,
		"https://" + strings.Repeat("a", 1000) + ".push.apple.com/": false,
	} {
		if got := AllowedEndpoint(raw); got != want {
			t.Errorf("AllowedEndpoint(%q) = %v, ждали %v", raw, got, want)
		}
	}
}
