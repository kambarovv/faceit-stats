-- Подтверждение почты и сброс пароля.
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
-- NULL — пароль ни разу не меняли. После смены пароля токены входа, выданные раньше, недействительны.
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

-- Аккаунты, созданные до этой миграции, считаем подтверждёнными, чтобы никого не выкинуло.
UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL;

-- Одноразовые коды из писем. Храним не сам код, а его SHA-256: утечка базы не даст войти.
CREATE TABLE IF NOT EXISTS email_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose    TEXT NOT NULL CHECK (purpose IN ('verify', 'reset')),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_email_tokens_user ON email_tokens (user_id, purpose, created_at DESC);
