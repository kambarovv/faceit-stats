-- Языков сайта теперь 9, основной — английский. Уже выбранный язык у старых аккаунтов не меняем.
ALTER TABLE users ALTER COLUMN lang SET DEFAULT 'en';
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_lang_check;
ALTER TABLE users ADD CONSTRAINT users_lang_check CHECK (lang IN ('en', 'ru', 'uz', 'uk', 'pt', 'es', 'de', 'pl', 'tr'));
