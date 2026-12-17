// vapidkeys печатает новую пару ключей VAPID для push-уведомлений в формате файла окружения.
// Вывод сразу дописывают в файл с секретами, не показывая на экране:
//
//	go run ./cmd/vapidkeys >> .env                                   (разработка)
//	go run ./cmd/vapidkeys | ssh root@сервер 'cat >> /etc/cs2form/env' (сервер)
//
// Ключи создаются один раз: новые ключи отключат все уже включённые уведомления.
package main

import (
	"fmt"
	"log"

	webpush "github.com/SherClockHolmes/webpush-go"
)

func main() {
	priv, pub, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		log.Fatal(err)
	}
	fmt.Printf("VAPID_PUBLIC_KEY=%s\nVAPID_PRIVATE_KEY=%s\n", pub, priv)
}
