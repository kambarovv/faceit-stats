package push

import (
	"fmt"
	"strings"
)

// texts — тексты уведомлений на всех языках сайта. {nick}, {elo}, {my}, {goal}, {delta} — подстановки.
// Ник друга — без «обогнал/обогнала»: пол игрока мы не знаем.
type texts struct {
	AheadTitle, AheadBody   string // друг теперь выше по ELO
	PassedTitle, PassedBody string // ты обогнал друга
	GoalTitle, GoalBody     string // цель по ELO достигнута
	WeekTitle, WeekBody     string // итоги недели (с изменением)
	WeekBodyFlat            string // итоги недели (не с чем сравнить)
	TestTitle, TestBody     string // проверка из настроек
}

var allTexts = map[string]texts{
	"en": {
		AheadTitle: "{nick} is now above you", AheadBody: "{nick}: {elo} ELO · you: {my} ELO",
		PassedTitle: "You passed {nick}", PassedBody: "You: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Goal reached: {goal} ELO", GoalBody: "You have {my} ELO now. Time for a new goal?",
		WeekTitle: "Your week in CS2", WeekBody: "{my} ELO ({delta} in 7 days)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Notifications are on. We'll tell you when a friend passes you or you reach your goal.",
	},
	"ru": {
		AheadTitle: "{nick} теперь выше тебя", AheadBody: "{nick}: {elo} ELO · ты: {my} ELO",
		PassedTitle: "Ты обогнал {nick}", PassedBody: "Ты: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Цель достигнута: {goal} ELO", GoalBody: "У тебя {my} ELO. Пора поставить новую цель?",
		WeekTitle: "Твоя неделя в CS2", WeekBody: "{my} ELO ({delta} за 7 дней)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Уведомления включены. Сообщим, когда друг обгонит тебя или ты достигнешь цели.",
	},
	"uz": {
		AheadTitle: "{nick} endi sizdan yuqorida", AheadBody: "{nick}: {elo} ELO · siz: {my} ELO",
		PassedTitle: "Siz {nick}ni ortda qoldirdingiz", PassedBody: "Siz: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Maqsadga erishildi: {goal} ELO", GoalBody: "Sizda hozir {my} ELO. Yangi maqsad qo'yasizmi?",
		WeekTitle: "CS2 dagi haftangiz", WeekBody: "{my} ELO (7 kunda {delta})", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Bildirishnomalar yoqildi. Do'stingiz sizdan o'tsa yoki maqsadga yetsangiz, xabar beramiz.",
	},
	"uk": {
		AheadTitle: "{nick} тепер вище за тебе", AheadBody: "{nick}: {elo} ELO · ти: {my} ELO",
		PassedTitle: "Ти обігнав {nick}", PassedBody: "Ти: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Ціль досягнуто: {goal} ELO", GoalBody: "У тебе {my} ELO. Час поставити нову ціль?",
		WeekTitle: "Твій тиждень у CS2", WeekBody: "{my} ELO ({delta} за 7 днів)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Сповіщення увімкнено. Повідомимо, коли друг обжене тебе або ти досягнеш цілі.",
	},
	"pt": {
		AheadTitle: "{nick} agora está acima de você", AheadBody: "{nick}: {elo} ELO · você: {my} ELO",
		PassedTitle: "Você passou {nick}", PassedBody: "Você: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Meta alcançada: {goal} ELO", GoalBody: "Você está com {my} ELO. Hora de uma nova meta?",
		WeekTitle: "Sua semana no CS2", WeekBody: "{my} ELO ({delta} em 7 dias)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Notificações ativadas. Avisaremos quando um amigo passar você ou você alcançar sua meta.",
	},
	"es": {
		AheadTitle: "{nick} ya está por encima de ti", AheadBody: "{nick}: {elo} ELO · tú: {my} ELO",
		PassedTitle: "Has superado a {nick}", PassedBody: "Tú: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Meta alcanzada: {goal} ELO", GoalBody: "Tienes {my} ELO. ¿Una nueva meta?",
		WeekTitle: "Tu semana en CS2", WeekBody: "{my} ELO ({delta} en 7 días)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Notificaciones activadas. Te avisaremos cuando un amigo te supere o alcances tu meta.",
	},
	"de": {
		AheadTitle: "{nick} ist jetzt vor dir", AheadBody: "{nick}: {elo} ELO · du: {my} ELO",
		PassedTitle: "Du hast {nick} überholt", PassedBody: "Du: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Ziel erreicht: {goal} ELO", GoalBody: "Du hast jetzt {my} ELO. Zeit für ein neues Ziel?",
		WeekTitle: "Deine Woche in CS2", WeekBody: "{my} ELO ({delta} in 7 Tagen)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Benachrichtigungen sind an. Wir melden uns, wenn dich ein Freund überholt oder du dein Ziel erreichst.",
	},
	"pl": {
		AheadTitle: "{nick} jest teraz wyżej od ciebie", AheadBody: "{nick}: {elo} ELO · ty: {my} ELO",
		PassedTitle: "Wyprzedzasz {nick}", PassedBody: "Ty: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Cel osiągnięty: {goal} ELO", GoalBody: "Masz teraz {my} ELO. Czas na nowy cel?",
		WeekTitle: "Twój tydzień w CS2", WeekBody: "{my} ELO ({delta} w 7 dni)", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Powiadomienia włączone. Damy znać, gdy znajomy cię wyprzedzi albo osiągniesz cel.",
	},
	"tr": {
		AheadTitle: "{nick} artık senin önünde", AheadBody: "{nick}: {elo} ELO · sen: {my} ELO",
		PassedTitle: "{nick} oyuncusunu geçtin", PassedBody: "Sen: {my} ELO · {nick}: {elo} ELO",
		GoalTitle: "Hedefe ulaşıldı: {goal} ELO", GoalBody: "Şu an {my} ELO'n var. Yeni bir hedef koyalım mı?",
		WeekTitle: "CS2'de haftan", WeekBody: "{my} ELO (7 günde {delta})", WeekBodyFlat: "{my} ELO",
		TestTitle: "CS2 Form", TestBody: "Bildirimler açık. Bir arkadaşın seni geçtiğinde ya da hedefine ulaştığında haber vereceğiz.",
	},
}

// textsFor — тексты на языке пользователя; неизвестный язык → английский.
func textsFor(lang string) texts {
	if t, ok := allTexts[lang]; ok {
		return t
	}
	return allTexts["en"]
}

// fill подставляет значения в шаблон.
func fill(tpl string, nick string, elo, my, goal, delta int) string {
	d := fmt.Sprintf("%+d", delta)
	return strings.NewReplacer(
		"{nick}", nick,
		"{elo}", fmt.Sprint(elo),
		"{my}", fmt.Sprint(my),
		"{goal}", fmt.Sprint(goal),
		"{delta}", d,
	).Replace(tpl)
}

// langPrefix — английский без приставки, остальные — /ru, /de...
func langPrefix(lang string) string {
	if _, ok := allTexts[lang]; !ok || lang == "en" {
		return ""
	}
	return "/" + lang
}

// TestMessage — уведомление-проверка из настроек.
func TestMessage(lang string) Message {
	t := textsFor(lang)
	return Message{Title: t.TestTitle, Body: t.TestBody, URL: langPrefix(lang) + "/settings", Tag: "test"}
}
