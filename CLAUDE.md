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

## Сервер

- Hetzner, `root@5.222.26.121`, ключ `~/.ssh/cs2form`. Выкладка: `./deploy/deploy.sh` (ставит и `deploy/Caddyfile` и `deploy/cs2form.service` — **правь их в репозитории, не на сервере**). Caddy отдаёт файлы из `/var/www/cs2form`, всё остальное — в Go (страницы с заголовками). Секреты — `/etc/cs2form/env` (только root).
- Резервные копии: таймер `cs2form-backup.timer`, каждую ночь в 04:00 UTC → `/var/backups/cs2form`, хранятся 14 дней. Восстановление — в начале `deploy/backup.sh`.

## Запуск

```bash
# бэкенд, из корня проекта
go run ./cmd/server          # порт 8080, сам применяет миграции и запускает трекер

# фронтенд, из папки web
npm run dev                  # порт 5173, /api проксируется на 8080

# тесты
go test ./...
# тесты базы — только на отдельной базе *_test (на GitHub CI это делает сам):
# TEST_DATABASE_URL=postgres://.../faceit_stats_test go test ./internal/storage/
```

Переменные в `.env` (корень): `FACEIT_API_KEY`, `DATABASE_URL`, `JWT_SECRET`, `TRACK_INTERVAL` (необязательно, по умолчанию `1h`).
`RATE_LIMIT` — лимит запросов с IP в минуту (по умолчанию 30). Только для разработки, например для проверки вёрстки, которая открывает много страниц подряд. На сервере не задаём.
Push-уведомления: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (создать один раз: `go run ./cmd/vapidkeys >> .env`, на сервер — `go run ./cmd/vapidkeys | ssh root@... 'cat >> /etc/cs2form/env'`; новые ключи отключат все включённые уведомления), `VAPID_SUBJECT` (необязательно, по умолчанию `https://cs2form.com`). Без ключей уведомления выключены, раздел в настройках не показывается.
Почта: `SMTP_HOST`, `SMTP_PORT` (587), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_URL` (адрес сайта для ссылок в письмах, по умолчанию `http://localhost:5173`). **Без `SMTP_HOST` письма не отправляются, а пишутся в лог сервера** — только для разработки, на сервере `SMTP_HOST` обязателен.

## Структура бэкенда

```
cmd/server/main.go           запуск: env, база, миграции, трекер, маршруты, graceful shutdown
internal/faceit/
  client.go                  Client, общий get(ctx, path, out), ErrNotFound, GetPlayer, GetStats, тип Player
  stats.go                   PlayerStats (с json-тегами), Summary(), num()/toFloat() — число даже из строки
  byid.go                    GetPlayerByID
  matches.go                 Match, GetRecentMatches (кэш 5 мин + защита от одновременных промахов)
  matchdetail.go             GetMatchStats — таблица матча (обе команды), /matches/{id}/stats
  search.go                  SearchPlayers — подсказки ников, /search/players
  history.go                 GetHistory — /players/{id}/history: матчи с составами команд (до 100), SideOf
  room.go                    GetRoom — /matches/{id}: составы и пул карт (после вето FACEIT часто отдаёт только выбранную карту)
  year.go                    GetYearMatches — все матчи года: листаем ПО ВРЕМЕНИ (to/from в мс), т.к. FACEIT не даёт offset > 200 (400); до 1000 матчей. GetHistorySince — история с from (секунды)
  rankings.go                GetRanking — /rankings/games/cs2/regions/{EU|NA|SA|SEA|OCE}?country=
  maps.go                    MapStats, Stats.Maps() — статистика по картам из segments (K/D = Kills/Deaths)
internal/stats/
  roles.go                   MainRole(ps) → "rifler" | "sniper" | "entry" | "support"
  compare.go                 Compare/CompareForm(a, b, eloA, eloB) → []Row{name, a, b, adj_a, adj_b, adjusted}; Strength — «игра тянет на N ELO»
  form.go                    Form, RecentForm(matches) — форма за последние матчи
  maps.go                    MapsFromMatches, RecentMaps (последние 10 матчей) — карты из списка матчей
  teammates.go               FindTeammates (лучший дуэт — от 5 матчей вместе; пати/соло — «постоянный напарник» = 3+ матча из 100), FindMet
  prolike.go                 StyleSimilarity — «на какого про ты похож»: только СТИЛЬ (AWP, HS%, первые дуэли, флешки, гранаты), не сила; e^(−d²/2)
  card.go                    PlayerCard — карточка «как в FIFA»: оценки 30–99 (scale: «средний игрок» → 50, «про» → 95), общий = 60% игра + 40% ELO; Badges — значки (id + value, тексты на сайте)
  activity.go                Activity — матчи по дням (календарь), FormBefore — форма за 20 матчей до даты («сейчас и в прошлом»)
  wrapped.go                 YearRecap — «Итоги года»: матчи, лучший/активный месяц, карты, матч года (больше всего убийств), серии, любимый день и время (в поясе игрока), звание года (id)
  teams.go                   SummarizeTeam (средние, роли, каких ролей нет), WinChance — формула Эло по «силе» команд
  picker.go                  PickMaps — команда на карте = сумма матчей/побед игроков; перевес — от 20 матчей у каждой
internal/handlers/
  handlers.go                интерфейсы FaceitAPI и Store; Handler: load(), Player, Matches, History, Compare, Track
                             (тесты — handlers_test.go с поддельными FACEIT и базой)
  auth.go                    Auth{store, secret}: Register, Login, makeToken (JWT HS256, 24 часа)
  authmw.go                  RequireAuth, parseToken, userIDFrom(ctx), Me
  account.go                 UpdateNickname, ChangePassword, DeleteAccount (настройки)
  letters.go                 тексты писем на 9 языках, letterFor(lang, kind, link), normLang (неизвестный → en), langPrefix (ссылки из писем ведут на версию сайта на языке письма)
  inventory.go               инвентарь CS2: Steam ID из профиля FACEIT → steam.Inventory + steam.Prices; кэш 6 ч (скрытый — 1 ч), «Steam занят» → 503. Каждый просмотр пишет стоимость за день (inventory_values, viewed) и отдаёт history за 90 дней
  inventory_history.go       RunInventoryHistory — раз в час обновляет стоимость инвентарей, которые открывали на сайте за 30 дней (до 60 за заход, пауза 20 с между запросами к Steam)
  activity.go                календарь и «сейчас и в прошлом»: матчи за 365 дней (GetYearMatches), форма 1/3/6 месяцев назад, ELO тогда — из elo_history (0 — не знаем); кэш 1 ч
  live.go                    виджет для стримеров: ELO, уровень, W/L за сегодня (в поясе tz), последний матч; кэш 30 с
  prolike.go                 «на какого про ты похож»: статистика всех найденных про — кэш 6 ч (через cachedPros + семафор 4)
  pros.go + pros.json        про-команды: список ведём вручную (ник на FACEIT ≠ игровой!). Показываем только аккаунты с галочкой FACEIT (`verified`) — под ником про часто сидит случайный человек. К FACEIT — не больше 4 запросов одновременно (семафор), иначе 429
  teams.go                   сравнение команд: 2 запроса к FACEIT на игрока, не больше prosParallel (4) сразу
  friends.go                 AddFriend, ListFriends, RemoveFriend, FriendsLeaderboard (лимит 20 друзей)
internal/storage/
  storage.go                 pgxpool, SaveElo (пишет только если ELO изменился), History
  migrate.go                 встроенные миграции через //go:embed, журнал schema_migrations
  migrations/001..012_*.sql  elo_history, индекс, tracked_players, users, friends, почта, письмо, языки, 010 — users.elo_goal, 011 — inventory_values, 012 — push_subscriptions, push_state
  push.go                    устройства для уведомлений (endpoint — ключ; тот же браузер у другого аккаунта переходит к нему), push_state, LatestElos
  inventory.go               стоимость инвентаря по дням (в центах), StaleInventories — кого обновить фоном
  tracked.go (AddTracked, IsTracked), users.go, friends.go
  email_tokens.go            коды из писем (храним SHA-256), UseEmailToken (UPDATE … RETURNING), ResetPassword (транзакция)
  storage_test.go            тесты базы: запускаются только с TEST_DATABASE_URL на базе с именем *_test
  elo_change.go              EloBaselines — ELO неделю назад (DISTINCT ON) для рейтинга роста
internal/web/                HTML-страницы для поисковиков: берёт собранный index.html (STATIC_DIR, по умолчанию web/dist), между <!--seo--> и <!--/seo--> вставляет title/description/canonical/hreflang/og, в #root — короткий текст (React его заменит). Профиль и сравнение — данные от FACEIT, 404 для несуществующих. sitemap.xml (игроки из elo_history), robots.txt. Статьи — guides/*.html (go:embed, в начале комментарий title/description/h1), /api/guides. Тексты SEO — texts.go (9 языков; TestTextsComplete проверяет, что всё заполнено). Английский — без приставки, остальные — /ru/..., /uz/...; старые /en/... → 301 на адрес без приставки. hreflang на все языки, x-default — английский. Статьи — на русском и английском (в начале файла `lang:` и `pair:` — slug перевода). Открываются на любом языке интерфейса, но canonical — адрес на языке самой статьи, у пары ru ↔ en — hreflang друг на друга. /overlay/<ник> — noindex
internal/steam/             инвентарь Steam (steamcommunity.com/inventory/{id}/730/2: не чаще раза в 3 с, 403 → ErrPrivate, 429 → ErrBusy) и цены Skinport (api.skinport.com/v1/items: бесплатно, без ключа, все цены одним запросом, только brotli → библиотека andybalholm/brotli; держим час)
internal/digest/            еженедельное письмо: Run (понедельник с 09:00 UTC, раз в час проверка), Compose (9 языков),
                             ссылка отписки — id + HMAC от JWT_SECRET (UnsubscribeToken / ParseUnsubscribe)
internal/push/               push-уведомления (Web Push, библиотека webpush-go): Sender (шифрует и подписывает VAPID; адрес устройства — только https на сервисах Google/Mozilla/Apple/Microsoft — `AllowedEndpoint`, иначе через нас можно слать запросы куда угодно), 410/404 → ErrGone → подписку удаляем.
                             Notifier.Run — раз в час: друг обогнал / ты обогнал (ELO друзей — из elo_history, свой — у FACEIT), цель достигнута (один раз на цель), итоги недели (понедельник с 09:00 UTC). Decide — чистая функция; первая проверка только запоминает (push_state), ничего не шлёт. Тексты — texts.go (9 языков)
internal/mail/                Sender: SMTP (Brevo, STARTTLS) и Log (письмо в лог, для разработки)
internal/middleware/         Logger, RateLimiter (30 запросов/мин на IP, с Mutex)
internal/tracker/            фоновая горутина: раз в TRACK_INTERVAL записывает ELO отслеживаемых игроков
```

## API

| Метод | Путь | Доступ |
|---|---|---|
| GET | `/api/player/{nick}` | все |
| GET | `/api/player/{nick}/history` | все |
| GET | `/api/match/{id}` | все |
| GET | `/api/search?q=` (3–32 символа) | все |
| GET | `/api/player/{nick}/teammates` — тиммейты, соперники, лучший дуэт (последние 100 матчей) | все |
| GET | `/api/met?a=&b=` — играли ли вместе / против (в последних 100 матчах a) | все |
| GET | `/api/picker?match=<ссылка на комнату>` — винрейт обеих команд по картам матча | все |
| GET | `/api/top?region=EU&country=uz` — ТОП-100 региона (кэш 10 мин) | все |
| GET | `/api/pros` — про-команды из `handlers/pros.json` (кэш 10 мин, 1 мин при сбое) | все |
| GET | `/api/player/{nick}/wrapped?tz=<минуты>` — итоги года (кэш 6 ч, до 500 записей) | все |
| GET | `/api/player/{nick}/activity?tz=<минуты>` — календарь за год (`days`: только дни с матчами), `now` и `past` (1/3/6 мес., только где хватило матчей) | все |
| GET | `/api/player/{nick}/inventory` — инвентарь CS2 и стоимость (status: ok / private / no_steam; 503 — Steam просит подождать), `history` — стоимость по дням | все |
| GET | `/api/player/{nick}/live?tz=<минуты>` — для виджета OBS (кэш 30 с) | все |
| GET | `/api/player/{nick}/pro-like` — самые похожие по стилю про (топ-3, `enough=false` — меньше 20 матчей) | все |
| GET | `/api/compare?a=&b=` | все |
| GET | `/api/teams?a=n1,n2&b=n3,n4` — сравнение команд (1–5 игроков в каждой): средние, роли, карты (`PickMaps`), `win_chance`. Не найден игрок → 404 с `nickname` | все |
| GET | `/api/health` (база отвечает? для UptimeRobot) | все |
| POST | `/api/track/{nick}` (потолок `maxTracked` = 1000 игроков) | с токеном |
| POST | `/api/register`, `/api/login` | все |
| POST | `/api/verify-email`, `/api/resend-verification`, `/api/forgot-password`, `/api/reset-password` | все |
| GET / DELETE | `/api/me` (DELETE — удалить аккаунт, нужен пароль) | с токеном |
| PUT | `/api/me/nickname` (ник проверяется у FACEIT) | с токеном |
| PUT | `/api/me/digest` `{enabled}` (нужен ник), `/api/me/lang` `{lang}`, `/api/me/goal` `{goal}` (100–10000 или null) | с токеном |
| POST | `/api/unsubscribe` `{token}` — отписка из письма без входа | все |
| GET | `/api/push/key` — `{enabled, key}` | все |
| POST / DELETE | `/api/push/subscribe` `{endpoint, keys}` (до 10 устройств, нужен ник) / `{endpoint}` | с токеном |
| POST | `/api/push/test` — проверочное на все устройства | с токеном |
| POST | `/api/me/password` (старые входы гаснут, отдаёт новый токен) | с токеном |
| POST / DELETE | `/api/friends/{nick}` | с токеном |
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
- Кэшируются только последние матчи, соответствие ник → id, ТОП-100 и про-команды (10 минут), итоги года, инвентарь и статистика про для «на кого похож» (6 часов), календарь активности (1 час), цены скинов (1 час), виджет для стримеров (30 секунд). Профиль, ELO и lifetime-статистика — всегда свежие.

## Форма за последние матчи

- `/players/{id}/games/cs2/stats?limit=N` — статистика по матчам. В `Score` порядок «команда 1 / команда 2», наш счёт — `Final Score`.
- В списке матчей игрока (`/games/cs2/stats`) нет энтри, AWP и клатчей. Они есть в `/matches/{id}/stats`, но это отдельный запрос на каждый матч — для формы слишком дорого.
- `/api/me` отдаёт и `avatar` — берёт у FACEIT по нику пользователя (таймаут 3 с; не ответил — `""`, шапка покажет инкогнито). В базе аватарку не храним.
- `avatar` и `faceit_url` из профиля FACEIT пропускаем только через `safeURL` (только `https://`). `{lang}` в `faceit_url` заменяем на `ru`.
- `recent.last_played` — дата последнего матча; старше 30 дней — профиль предупреждает «Форма устарела».
- `recent` в ответе = `null`, если матчи не загрузились или их 0. `/api/player/{nick}` также отдаёт `matches`, `maps` (всё время) и `recent_maps` (последние 10; `null`, если матчи не загрузились) — через `loadProfile`.
- `/api/compare` отдаёт `maps: {a: {all, recent}, b: {all, recent}}`. Победителя на карте выбираем, только если у обоих от 3 матчей (последние 10) или от 10 (всё время) — `MIN_MATCHES` в `web/src/maps.js`.
- В рейтинге друзей `elo_week` — рост ELO за 7 дней по нашей `elo_history`; `elo_week_from` — дата начала, если истории меньше недели (иначе `null`). Записи с ELO 0 не учитываются.

## Почта и вход

- Регистрация: проверка адреса (`net/mail` + MX-запись домена, `checkEmail`), письмо со ссылкой `#verify/<код>` на 24 часа. **Без подтверждения войти нельзя** (`403 email not verified`, проверяется после пароля).
- «Забыли пароль?»: ответ всегда одинаковый (не раскрываем, есть ли аккаунт), ссылка `#reset/<код>` на 1 час, одноразовая. После смены пароля токены входа, выданные раньше, отклоняются (`password_changed_at` в `RequireAuth`), уходит письмо «Пароль изменён».
- Письма одного типа — не чаще раза в минуту на пользователя. Письма уходят в фоне (горутина со своим контекстом).
- Фронтенд убирает код из адресной строки (`history.replaceState`); `VerifyEmail` защищён `useRef` от двойного запуска эффекта в StrictMode.

## Особенности данных FACEIT — важно

- `GET /players/{id}/stats/cs2` → блок `lifetime` — это статистика **за всё время, включая старые матчи CS:GO** (у игрока 911: 1326 матчей CS2 + 582 CS:GO = 1908 в API).
- Поле `K/D Ratio` в lifetime и в картах — это **сумма K/D по матчам**, а не K/D. Готовые поля (`Average K/D Ratio`, `Win Rate %`, `Entry Success Rate`…) **округлены** — считаем точно из сумм через `ratio()` в `faceit/stats.go`, готовое поле только запасное.
- **Сравнение игроков — с учётом уровня соперников** (`stats/compare.go`): FACEIT подбирает соперников по ELO, поэтому сырые K/D разных уровней сравнивать нельзя. Цифры слабейшего пересчитываем в лобби сильнейшего: `EloDoubling = 1000` ELO = «вдвое сложнее» — K/D и шансы на победу (винрейт, первые дуэли, клатчи) ×2^(Δ/1000), ADR — корень из этого, хедшоты не меняем. Победителя строки выбираем по `adj_*`.
- **Единые формулы везде** (всё время, форма, карты, сравнение): K/D = среднее K/D за матч (как у FACEIT); ADR = урон / раунды; HS% = среднее за матч; винрейт = Wins / Matches. Форма и карты из матчей считаются одной функцией `RecentForm`.
- `Sniper Kill Rate` — это AWP-убийства **на раунд**, а не доля. Доля = `Total Sniper Kills / Total Kills with extended stats`. Роль «снайпер» — от 35% убийств с AWP.
- `Rounds` в картах включает раунды CS:GO без урона — для ADR и раундовых показателей делим на `Total Rounds with extended stats`.
- Числа могут приходить **строками** (`"1.21"`) — для этого есть `num()`.
- FACEIT делит игру на сезоны с 10 калибровочными матчами, но Data API **не отдаёт** границы сезонов. ELO в профиле может быть из прошлого сезона.
- Пороги уровней CS2 (минимальный ELO): 1:100, 2:501, 3:751, 4:901, 5:1051, 6:1201, 7:1351, 8:1531, 9:1751, 10:2001.

## Фронтенд (`web/`)

- **9 языков: en (основной), ru, uz, uk, pt (бразильский), es, de, pl, tr.** Список — `LANGS` в `src/route.js` (и `langs` в `internal/web/texts.go`, `siteLangs` в `handlers/letters.go`, миграция 009 — меняй вместе). `src/lang.js`: `useT(T)`, `pick(T, lang)` (без хука), `useLang()`, `locale(lang)`, `enPlural`, `pl(lang, n, {one, few, many, other})` — множественное число для любого языка (Intl.PluralRules). Тексты каждого файла — в нём же, в `const T = { ru: {...}, en: {...}, uz: ..., ... }`; в компоненте `const t = useT(T)`. **Новый текст — сразу во все языки, ключи одинаковые** (пропущенный ключ покажется по-английски). Роли — `useT(ROLES)`. Выбор в переключателе (список в шапке) хранится в localStorage `lang`; первый заход без выбора — на языке браузера, если он у нас есть. У вошедшего язык сохраняется и на сервере (`users.lang`, по умолчанию `en`) — на нём приходят письма.
- Еженедельное письмо выключено по умолчанию, включается в настройках; `/#unsubscribe/<код>` — страница отписки.

- React + Vite, Tailwind v4 через `@tailwindcss/vite`. Токены дизайна в `src/index.css` (`@theme`): `bg-ink`, `text-accent`, `text-rival`, `text-loss`, `text-muted`, `text-soft`, `font-display`.
- `src/api.js` — `request(url, {method, body, token})`, `getJSON(url)`.
- `src/auth.jsx` — `AuthProvider`, `useAuth()` → `{ token, me, login, register, logout, authed }`. Токен в localStorage.
- `src/components/ui.jsx` — `Card`, `StatCard`, `LevelRing` (прогресс и запас до понижения), `StyleBar`, `EloChart`, `Segmented`, `FormStreak`. `MapStats.jsx` — таблица карт профиля, `CompareMaps.jsx` — карты в сравнении. `ROLES` — в `src/roles.js`.
- `auth.jsx`: из аккаунта выходим только при 401, не при 429/сбое сети.
- `src/pages/` — `Profile`, `Compare`, `Friends`, `Login`, `Info` (справка для новичков; пороги ролей там дублируют `roles.go` — меняй вместе).
- `components/NickField.jsx` + `useSuggestions.js` — поле ника с подсказками (debounce 350 мс, от 3 символов). `Avatar` в `ui.jsx` — без картинки показывает значок-инкогнито. `MatchDetails.jsx` — раскрытый матч.
- `.github/workflows/ci.yml` — на каждый push: gofmt, vet, build, тесты (с временной базой), eslint, сборка фронтенда.
- **Профиль разбит на разделы** (вкладки под значками): Обзор, Прогресс (`progress`), Стиль (`style` — карточка + «на кого похож»), Карты, Матчи, С кем играет (`mates`), Инвентарь — `SECTIONS` в `Profile.jsx`, выбранный раздел — `?tab=` в адресе (обзор — без параметра). Старые `?tab=elo|card|pro` и похожие слова переводит `SECTION_ALIASES`. Тиммейты, инвентарь, «на кого похож» и активность грузятся, только когда раздел открыли. Значков (`Badges.jsx`) сразу видно 3, остальные — «+N»; «10 уровень» не показываем. Роль — только от 10 матчей. «Запас до понижения» на 10 уровне не показываем.
- Раздел «Прогресс»: график ELO (от 2 точек, иначе одна строка), `EloGoal.jsx` — цель по ELO (свой профиль — на сервере, `users.elo_goal`, строка в еженедельном письме; чужой — localStorage), темп по истории за 4 недели; `Activity.jsx` — календарь активности и «сейчас и в прошлом»; `OverlayLink.jsx` — ссылка на виджет (только в своём профиле).
- **Виджет для стримеров** `/overlay/<ник>` (`pages/Overlay.jsx`): без шапки и подвала, прозрачный фон, опрос раз в минуту; «за стрим» — от первого ELO, увиденного сегодня (localStorage).
- **Меню — 5 пунктов** (`TABS` в `route.js`): Профиль, Сравнение, Рейтинги (`/top`; «Про» — вкладка `RankingsSwitch` в `components/PageSwitch.jsx`), Друзья, Статьи (справка `/info` — первой карточкой на `/guides`). «Итоги года» — кнопкой в профиле и баннером на главной (декабрь–январь).
- **Главная** (профиль без ника): `components/Home.jsx` — `HomeHero` над поиском, `HomeBody` под ним (примеры игроков, 4 карточки «что умеет», вошедшему — свои ссылки, без ника — «укажи ник»).
- Страницы, кроме профиля, грузятся отдельными файлами (`lazy` в `App.jsx`, общий `<Suspense>`).
- **Друзья:** сверху таблица (переключатель «последние / всё время» — в ней, меняет K/D), под ней карточки по ролям; пустые («вырос» без изменений, инвентарь, снайпер меньше 15% AWP) не показываем.
- **Команды** — `/teams?a=n1,n2&b=n3` (`pages/Teams.jsx`): своя команда хранится в localStorage `cs2form-my-team`, вошедший может добавить игроков из друзей. В меню отдельного пункта нет — переключатель «1 на 1 / 5 на 5» (`ModeSwitch`) вверху «Сравнения» и «Команд».
- **Приложение на телефон (PWA):** `public/manifest.webmanifest`, иконки `icon-192/512.png`, `apple-touch-icon.png`, `public/sw.js` (кэширует только `/assets/*`, без интернета — `offline.html`; API и страницы НЕ кэширует). Регистрируется только в собранной версии (`main.jsx`). Кнопка «Установить приложение» — в меню на телефоне (`useInstall.js`), на iPhone — подсказка. Меняешь логику `sw.js` — увеличь `CACHE` (сейчас `cs2form-v3` следующая). `sw.js` также показывает push-уведомления (`push`) и по нажатию открывает `url` только нашего сайта (`notificationclick`). Переключатель — `components/PushSettings.jsx` в настройках (на iPhone — только в установленном приложении; в режиме разработки service worker нет — раздел пишет «браузер не умеет»).
- Пороги уровней и `ELO_PER_WIN` — `src/levels.js`.
- «Итоги года» — `/wrapped/<ник>` (`pages/Wrapped.jsx`, картинка 1080×1350 — `wrappedCard.js`), кнопка в профиле и баннер на главной.
- «Пик карт» (`/picker`, `pages/Picker.jsx`, `/api/picker`) **спрятан**: нет в меню и sitemap, `NoIndex`. Вернуть — см. комментарий у `TABS` в `route.js`.
- **Адреса — настоящие пути** (`src/route.js`: `parseRoute`, `playerHref`, `compareHref`, `pageHref`, `go`, `switchLangPath`): `/player/<ник>`, `/compare/<a>-vs-<b>` (сравнение сразу), `/compare`, `/friends`, `/info`, `/settings`, `/privacy`, `/guides`, `/guides/<slug>`; английский — без приставки, остальные языки — те же пути с `/ru`, `/uz`, ... впереди (статьи — на русском и английском; на других языках интерфейс свой, статья — английская, со ссылкой на русскую пару). Ссылки из писем — после `#` на главной версии языка письма: `/ru/#verify/`, `/#reset/`, `/de/#unsubscribe/`. Старые ссылки `#player/...` `main.jsx` переводит в новые до отрисовки. Все ссылки — обычные `<a href>`; клики перехватывает `App.jsx` и переходит через `go()` без перезагрузки. Язык задаёт адрес; выбор в переключателе сохраняется в localStorage и при следующем заходе ведёт на свою версию. `Profile` и `Compare` получают ники из адреса и `key` — новый ник пересоздаёт страницу.
- Профиль: кнопки «Сравнить» (вошёл — себя с игроком), «Ссылка», «Картинка» (`src/shareCard.js`, canvas 1200×630, без аватарки — иначе canvas не сохранить). «Следить за ELO» — только после входа.
- Инвентарь в профиле (`components/Inventory.jsx`) грузится **только по кнопке** — у Steam жёсткий лимит запросов. Картинки предметов — с CDN Steam, цвет редкости сервер пропускает только как hex.
- `Settings.jsx` — ник, пароль, удаление аккаунта; `Privacy.jsx` — что храним (меняешь данные в базе — обнови текст). Совет по вето — `vetoAdvice` в `maps.js`.
- Название сайта — **CS2 Form** (cs2form.com). Ключ токена в localStorage остался `faceit-stats-token` — не менять, иначе всех разлогинит.

**Адаптивность (телефон 320 px → монитор 1440+):**
- Шапка: от `lg` (1024 px) всё в одну строку; уже — логотип, вход и кнопка «меню», пункты открываются списком. На телефоне (< `sm`) выбор языка — внутри меню. До `xl` «Выйти» — только иконка (иначе длинные пункты ru/de/uk налезают).
- Карточки: отступы `p-5 sm:p-7` (не `p-7` всегда).
- Таблицы — без прокрутки вбок на телефоне: второстепенные столбцы `hidden sm:table-cell` (или `md:`), их значения мелкой строкой под главной ячейкой (`sm:hidden`). Столбцу с ником — `w-full max-w-0` + `truncate`.
- Сетки `minmax(Nrem,1fr)` — только как `minmax(min(Nrem,100%),1fr)`, иначе на 320 px колонка шире экрана.
- Ничего не делать `flex-none` шире 280 px — на телефоне оно обрежется (так было с ELO в профиле).
- Новый текст проверяй на длинных языках (de, uk, ru) на 320 и 1024 px.

**Дизайн:** тёмный фон `#0B0D12`, полупрозрачные «стеклянные» карточки (`Card`), много воздуха, один бирюзовый акцент `#3DF5D0` (второй игрок в сравнении — `#A99BFF`, поражение — красный `#FF6B7A`, всегда вместе с текстом). Шрифты Manrope (заголовки) и Inter (текст). Интерфейс на 9 языках (основной — английский). Иконки — только SVG, без эмодзи. Кнопки и поля не меньше 44px по высоте, у кнопок-иконок — `aria-label`.
