// Package mail отправляет письма: настоящие через SMTP (Brevo) или «в лог» для разработки.
package mail

import (
	"bytes"
	"context"
	"crypto/tls"
	"fmt"
	"log"
	"mime"
	"mime/quotedprintable"
	"net"
	"net/mail"
	"net/smtp"
	"time"
)

// Sender — то, что умеет отправить письмо. Обработчикам всё равно, куда оно уйдёт.
type Sender interface {
	Send(ctx context.Context, to, subject, body string) error
}

// Log не отправляет письма, а пишет их в лог сервера. Только для разработки:
// в письмах одноразовые ссылки, на настоящем сервере их в логе быть не должно.
type Log struct{}

func (Log) Send(_ context.Context, to, subject, body string) error {
	log.Printf("MAIL (не отправлено, SMTP не настроен)\nКому: %s\nТема: %s\n%s", to, subject, body)
	return nil
}

// SMTP отправляет письма через почтовый сервер (у Brevo: smtp-relay.brevo.com:587).
type SMTP struct {
	Host, Port     string
	User, Password string
	From           string // адрес отправителя, подтверждённый в Brevo
	FromName       string
}

// Send подключается к серверу, включает шифрование (STARTTLS), входит и отправляет письмо.
// Стандартный smtp.SendMail не умеет ctx и таймауты, поэтому шаги расписаны вручную.
func (s SMTP) Send(ctx context.Context, to, subject, body string) error {
	if _, err := mail.ParseAddress(to); err != nil {
		return fmt.Errorf("mail: bad address: %w", err)
	}
	msg, err := s.message(to, subject, body)
	if err != nil {
		return err
	}

	addr := net.JoinHostPort(s.Host, s.Port)
	conn, err := (&net.Dialer{Timeout: 10 * time.Second}).DialContext(ctx, "tcp", addr)
	if err != nil {
		return fmt.Errorf("mail: dial: %w", err)
	}
	// Общий срок на весь разговор с сервером — чтобы зависший сервер не держал запрос вечно.
	conn.SetDeadline(time.Now().Add(30 * time.Second))

	c, err := smtp.NewClient(conn, s.Host)
	if err != nil {
		conn.Close()
		return fmt.Errorf("mail: client: %w", err)
	}
	defer c.Close()

	if err := c.StartTLS(&tls.Config{ServerName: s.Host}); err != nil {
		return fmt.Errorf("mail: starttls: %w", err)
	}
	if err := c.Auth(smtp.PlainAuth("", s.User, s.Password, s.Host)); err != nil {
		return fmt.Errorf("mail: auth: %w", err)
	}
	if err := c.Mail(s.From); err != nil {
		return fmt.Errorf("mail: from: %w", err)
	}
	if err := c.Rcpt(to); err != nil {
		return fmt.Errorf("mail: rcpt: %w", err)
	}
	w, err := c.Data()
	if err != nil {
		return fmt.Errorf("mail: data: %w", err)
	}
	if _, err := w.Write(msg); err != nil {
		return fmt.Errorf("mail: write: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("mail: send: %w", err)
	}
	return c.Quit()
}

// message собирает письмо: заголовки + текст в UTF-8.
// Тема кодируется по RFC 2047 (=?utf-8?q?...?=), иначе кириллица в теме сломается.
func (s SMTP) message(to, subject, body string) ([]byte, error) {
	from := (&mail.Address{Name: s.FromName, Address: s.From}).String()
	var b bytes.Buffer
	fmt.Fprintf(&b, "From: %s\r\n", from)
	fmt.Fprintf(&b, "To: %s\r\n", to)
	fmt.Fprintf(&b, "Subject: %s\r\n", mime.QEncoding.Encode("utf-8", subject))
	fmt.Fprintf(&b, "Date: %s\r\n", time.Now().Format(time.RFC1123Z))
	b.WriteString("MIME-Version: 1.0\r\n")
	b.WriteString("Content-Type: text/plain; charset=utf-8\r\n")
	b.WriteString("Content-Transfer-Encoding: quoted-printable\r\n\r\n")

	qp := quotedprintable.NewWriter(&b)
	if _, err := qp.Write([]byte(body)); err != nil {
		return nil, err
	}
	if err := qp.Close(); err != nil {
		return nil, err
	}
	return b.Bytes(), nil
}
