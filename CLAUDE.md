# FACEIT Stats — контекст проекта

Бесплатная платформа статистики FACEIT CS2: профиль игрока, определение роли (райфлер, снайпер, энтри, саппорт), сравнение игроков, история ELO, аккаунты, друзья и рейтинг друзей по ролям.

Бэкенд на Go + PostgreSQL, фронтенд на React + Vite + Tailwind.

## Как работать с автором проекта

Автор — Марко, он учится программировать на Go. Это важнее скорости:

- **Отвечай и объясняй по-русски**, простыми словами.
- **Маленькими шагами.** После каждого логического шага остановись, коротко объясни, что изменил и почему, и только потом иди дальше.
- **Не переписывай большие файлы целиком без необходимости.** Меняй только то, что нужно для задачи.
- **Перед крупным рефакторингом или изменением структуры — спроси.**
- Когда используешь приём Go, которого раньше не было в проекте, — объясни его в 1–2 предложениях.
- **Не делай `git commit` и `git push`, пока Марко не попросит.**

## Безопасность — обязательно

- **Никогда не выводи, не логируй и не копируй содержимое `.env`.** Там `FACEIT_API_KEY`, `DATABASE_URL` с паролем и `JWT_SECRET`.
- Секреты — только из переменных окружения. Никогда не пиши их в код.
- `.env` уже в `.gitignore` — не трогай это.
- PostgreSQL на этом Mac **общий с другими проектами Марко**. Работай только с базой `faceit_stats` и пользователем `faceit_app`. Никогда не выполняй `DROP DATABASE`, не останавливай и не перезапускай сервис PostgreSQL, не трогай другие базы.
- Никаких `DROP TABLE` и `DELETE` без `WHERE`.
- SQL — только с параметрами `$1, $2...`, никогда не склеивай запрос из строк.
- Не используй неофициальные/внутренние эндпоинты FACEIT. Только официальный Data API v4: `https://open.faceit.com/data/v4`.
- Данные одного пользователя (друзья, профиль) определяются по `user_id` **из JWT-токена**, а не из запроса.

## Запуск

```bash
# бэкенд, из корня проекта
go run ./cmd/server          # порт 8080, сам применяет миграции и запускает трекер

# фронтенд, из папки web
npm run dev                  # порт 5173, /api проксируется на 8080

# тесты
go test ./...
```

Переменные в `.env` (корень): `FACEIT_API_KEY`, `DATABASE_URL`, `JWT_SECRET`, `TRACK_INTERVAL` (необязательно, по умолчанию `1h`).

## Структура бэкенда

```
cmd/server/main.go           запуск: env, база, миграции, трекер, маршруты, graceful shutdown
internal/faceit/
  client.go                  Client, общий get(ctx, path, out), ErrNotFound, GetPlayer, GetStats, тип Player
  stats.go                   PlayerStats (с json-тегами), Summary(), num()/toFloat() — число даже из строки
  byid.go                    GetPlayerByID
  matches.go                 Match, GetRecentMatches (кэш 5 мин + защита от одновременных промахов)
  playerid.go                PlayerID — кэш ник → id на 1 час (там, где свежий ELO не нужен)
internal/stats/
  roles.go                   MainRole(ps) → "rifler" | "sniper" | "entry" | "support"
  compare.go                 Compare(a, b), CompareForm(a, b) → []Row{name, a, b}
  form.go                    Form, RecentForm(matches) — форма за последние матчи
internal/handlers/
  handlers.go                интерфейсы FaceitAPI и Store; Handler: load(), Player, Matches, History, Compare, Track
                             (тесты — handlers_test.go с поддельными FACEIT и базой)
  auth.go                    Auth{store, secret}: Register, Login, makeToken (JWT HS256, 24 часа)
  authmw.go                  RequireAuth, parseToken, userIDFrom(ctx), Me
  friends.go                 AddFriend, ListFriends, RemoveFriend, FriendsLeaderboard (лимит 20 друзей)
internal/storage/
  storage.go                 pgxpool, SaveElo (пишет только если ELO изменился), History
  migrate.go                 встроенные миграции через //go:embed, журнал schema_migrations
  migrations/001..005_*.sql  elo_history, индекс, tracked_players, users, friends
  tracked.go, users.go, friends.go
internal/middleware/         Logger, RateLimiter (30 запросов/мин на IP, с Mutex)
internal/tracker/            фоновая горутина: раз в TRACK_INTERVAL записывает ELO отслеживаемых игроков
```

## API

| Метод | Путь | Доступ |
|---|---|---|
| GET | `/api/player/{nick}` | все |
| GET | `/api/player/{nick}/history` | все |
| GET | `/api/player/{nick}/matches?limit=20` | все |
| GET | `/api/compare?a=&b=` | все |
| POST | `/api/track/{nick}` | все |
| POST | `/api/register`, `/api/login` | все |
| GET | `/api/me` | с токеном |
| GET / POST / DELETE | `/api/friends`, `/api/friends/{nick}` | с токеном |
| GET | `/api/friends/leaderboard` | с токеном |

## Правила кода

- Маршруты в стиле Go 1.22: `mux.HandleFunc("GET /api/x/{id}", ...)`, `r.PathValue("id")`.
- Каждую ошибку проверять сразу. Заворачивать с контекстом: `fmt.Errorf("stats: %w", err)`.
- Ответы — только через `writeJSON` / `writeError`. `ErrNotFound` → 404, ошибка FACEIT → 502.
- Если вспомогательная операция упала (например, запись в базу), пишем в лог, но основной ответ пользователю всё равно отдаём.
- Горутины пишут в свои ячейки слайса — так не нужен Mutex. Общие данные — только под Mutex.
- Новые таблицы и изменения схемы — **только новой миграцией** со следующим номером (`006_...sql`). Уже применённые миграции не менять.
- Функции возвращают данные, печатает/отвечает только вызывающий код.
- Перед завершением задачи: `go build ./...`, `go vet ./...`, `go test ./...`.
- Методы FACEIT-клиента принимают `ctx` первым аргументом (в обработчиках — `r.Context()`).
- Кэшируются только последние матчи и соответствие ник → id. Профиль, ELO и lifetime-статистика — всегда свежие.

## Форма за последние матчи

- `/players/{id}/games/cs2/stats?limit=N` — статистика по матчам. В `Score` порядок «команда 1 / команда 2», наш счёт — `Final Score`.
- В данных матчей нет энтри, AWP и клатчей — эти метрики есть только «за всё время».
- `recent` в ответе = `null`, если матчи не загрузились или их 0. `/api/player/{nick}` также отдаёт `matches` (только профилю).

## Особенности данных FACEIT — важно

- `GET /players/{id}/stats/cs2` → блок `lifetime` — это статистика **за всё время, включая старые матчи CS:GO** (у игрока 911: 1326 матчей CS2 + 582 CS:GO = 1908 в API).
- Поле `K/D Ratio` в lifetime — это **сумма**, а не K/D. Настоящий — `Average K/D Ratio`. То же с `Total Headshots %` — нужен `Average Headshots %`.
- Числа могут приходить **строками** (`"1.21"`) — для этого есть `num()`.
- FACEIT делит игру на сезоны с 10 калибровочными матчами, но Data API **не отдаёт** границы сезонов. ELO в профиле может быть из прошлого сезона.
- Пороги уровней CS2 (минимальный ELO): 1:100, 2:501, 3:751, 4:901, 5:1051, 6:1201, 7:1351, 8:1531, 9:1751, 10:2001.

## Фронтенд (`web/`)

- React + Vite, Tailwind v4 через `@tailwindcss/vite`. Токены дизайна в `src/index.css` (`@theme`): `bg-ink`, `text-accent`, `text-rival`, `text-loss`, `text-muted`, `text-soft`, `font-display`.
- `src/api.js` — `request(url, {method, body, token})`, `getJSON(url)`.
- `src/auth.jsx` — `AuthProvider`, `useAuth()` → `{ token, me, login, register, logout, authed }`. Токен в localStorage.
- `src/components/ui.jsx` — `Card`, `StatCard`, `LevelRing`, `StyleBar`, `EloChart`, `ROLES`.
- `src/pages/` — `Profile`, `Compare`, `Friends`, `Login`. Навигация вкладками в `App.jsx`.

**Дизайн:** тёмный фон `#0B0D12`, полупрозрачные «стеклянные» карточки (`Card`), много воздуха, один бирюзовый акцент `#3DF5D0` (второй игрок в сравнении — `#A99BFF`, поражение — красный `#FF6B7A`, всегда вместе с текстом). Шрифты Manrope (заголовки) и Inter (текст). Интерфейс на русском. Иконки — только SVG, без эмодзи. Кнопки и поля не меньше 44px по высоте, у кнопок-иконок — `aria-label`.
