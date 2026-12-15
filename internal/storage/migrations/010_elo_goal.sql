-- Цель по ELO (раздел ELO в профиле и строка в еженедельном письме). NULL — цели нет.
ALTER TABLE users ADD COLUMN IF NOT EXISTS elo_goal INTEGER CHECK (elo_goal BETWEEN 100 AND 10000);
