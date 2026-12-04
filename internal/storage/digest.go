package storage

import (
	"context"
	"time"
)

// SetWeeklyDigest включает или выключает еженедельное письмо.
func (s *Storage) SetWeeklyDigest(ctx context.Context, userID int, on bool) error {
	_, err := s.pool.Exec(ctx, `UPDATE users SET weekly_digest = $2 WHERE id = $1`, userID, on)
	return err
}

// DigestRecipients — кому пора отправить письмо: включили письмо, подтвердили почту,
// указали ник и не получали письмо после sentBefore.
func (s *Storage) DigestRecipients(ctx context.Context, sentBefore time.Time) ([]User, error) {
	rows, err := s.pool.Query(ctx,
		`SELECT `+userColumns+` FROM users
		 WHERE weekly_digest AND email_verified_at IS NOT NULL AND faceit_nickname <> ''
		   AND (digest_sent_at IS NULL OR digest_sent_at < $1)
		 ORDER BY id`, sentBefore)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []User
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, u)
	}
	return list, rows.Err()
}

// MarkDigestSent запоминает, что письмо этому пользователю ушло.
func (s *Storage) MarkDigestSent(ctx context.Context, userID int) error {
	_, err := s.pool.Exec(ctx, `UPDATE users SET digest_sent_at = now() WHERE id = $1`, userID)
	return err
}
