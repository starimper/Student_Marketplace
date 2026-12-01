# Student Marketplace — кто что сделал

Как в проекте использовался ИИ — в файле `AI_USAGE.md`.

Этот проект собран из GitHub-репозитория `orazbaevdnr/student-marketplace` (ветка `main`, последний коммит `f383285` от 1 декабря 2026) и трёх архивов. Каждый пункт ниже проверен по истории git или по сравнению архива с тем коммитом, на котором он основан.

| Участник | Часть проекта | Откуда взято |
|---|---|---|
| **Данияр** | Основа проекта: фронтенд, бэкенд, база данных, дизайн, отзывы, скидки, фото-просмотрщик, тесты фронтенда, деплой | GitHub, аккаунт `orazbaevdnr` |
| **Нурлыбек** | Тестирование безопасности (20 сценариев) и исправление секретов; AI-ассистент | Архив `student-marketplace-security-tested-fixed.zip`, GitHub-аккаунт `weaklyspeed` |
| **Имангали** | Лента в стиле TikTok, тёмная тема, языки RU / KZ / EN, сборка финальной версии | Архив 11.zip + финальная сборка |
| **Руслан** | Отказоустойчивая база данных (Patroni, 2 узла PostgreSQL), 20 тестов бэкенда, Maven Wrapper | Архив `student-marketplace.zip` |

---

## Данияр — основа проекта

Всё, что есть на GitHub, кроме AI и security. 38 коммитов с 9 по 30 ноября 2026.

**Бэкенд (Java 21, Spring Boot 3.3, PostgreSQL)** — коммит `e764b1a`, 16 ноября:
- Слои: контроллеры → сервисы → репозитории: `student-marketplace/src/main/java/com/studentmarketplace/**`
- Безопасность и вход: `security/SecurityConfig.java`, `JwtService.java`, `JwtAuthFilter.java`, `LoginRateLimitFilter.java`, `auth/AuthService.java`
- API для фронтенда: `client/ClientListingService.java`, `ClientDtos.java`, `ClientMapper.java`
- Покупки и скрытие старых объявлений: `purchase/PurchaseService.java`, `stale/StaleListingService.java`
- Миграции базы: `db/migration/V1__create_schema.sql` … `V4__drop_firebase.sql`

**Отзывы в PostgreSQL** — `5247c8b`, 17 ноября:
`review/Review.java`, `ReviewRepository.java`, `client/ClientReviewController.java`, `ClientReviewService.java`, `V5__create_reviews.sql`, тест `ReviewsApiTest.java`.

**Скидки по времени** (фиксированная, ступенчатая, «бесплатно через N дней») — `faedbfb`, 30 ноября, 33 файла:
`listing/DiscountService.java`, `DiscountMode.java`, `ListingDiscountStep.java`, `V6__create_listing_discounts.sql`; фронтенд: `components/listings/DiscountEditor.tsx`, `PriceTag.tsx`, `utils/pricing.ts`.

**Фронтенд (React, TypeScript, Tailwind)**:
- Каталог, фильтры, объявления, избранное, профиль: `src/pages/*`, `src/components/listings/*`
- Слой API с двумя режимами (сервер / демо): `src/api/restAdapter.ts`, `mockAdapter.ts`, `index.ts`
- Дизайн-система «campus noticeboard» — `e79b915`, 32 файла: `tailwind.config.js`, `src/components/ui/*`, `src/components/reviews/*`
- Полноэкранный просмотр фото — `98347e2`, `d00b91d`: `components/listings/Lightbox.tsx`, `Gallery.tsx`
- 20 тестов на Vitest — `2ba316c`: `*.test.ts(x)`, `vitest.config.ts`, `src/test/setup.ts`

**Деплой** — `eab0aea`, `c97fa09`: Docker, Nginx, заголовки безопасности, GitHub Pages, инструкция для Render (`student-marketplace-main/deploy/*`).

---

## Нурлыбек — безопасность и AI

### 1. Тестирование безопасности (отчёт от 23 ноября 2026)

Это работа Нурлыбека, но на GitHub её закоммитил Данияр (коммит `1aa687e`).
- `security-testing/report.md` — отчёт: 20 сценариев (JWT, роли, чужие объявления, загрузка файлов, path traversal, перебор паролей, CORS, SQL-инъекции, секреты).
- `security-testing/test_results.csv` — таблица результатов по каждому сценарию.
- `security-testing/defects.md` — найденная уязвимость **SEC-01 (High)**: в конфиге были пароли по умолчанию `admin`, `Admin12345!` и предсказуемый JWT-секрет.
- `security-testing/security-fix.patch` — исправление.
- `student-marketplace/src/main/resources/application.yml` — пароль БД и JWT-секрет теперь обязательно задаются через переменные окружения, пароль админа по умолчанию пустой.

Позже, коммит `d956b49` от 1 декабря: убраны рабочие пароли из `application-dev.yml` и `.env.example`.

### 2. AI-ассистент (коммит `f383285`, 1 декабря, 19 файлов)

- Бэкенд: `ai/AiChatController.java` (`POST /api/ai/chat`, только после входа), `ai/AiChatService.java` (запрос к OpenRouter, память на 10 последних сообщений), `ai/AiChatDtos.java`, настройки `app.ai.*` в `application.yml`
- Фронтенд: `src/pages/AiAssistant.tsx` (страница `/ai`), `src/components/ai/AiChat.tsx`, `AiAssistantButton.tsx` (плавающая кнопка), ссылки в `Header.tsx`, `BottomNav.tsx`, `Layout.tsx`, `App.tsx`
- Документация и запуск: `AI_INTEGRATION_GUIDE_RU.md`, `DEFENSE_SCRIPT_RU.md`, `BEFORE_DEFENSE_CHECKLIST_RU.md`, `student-marketplace/LOCAL_SETUP_RU.md`, `start.sh`, `.maven-settings.xml`

API-ключ хранится только на сервере, браузер его не видит.

---

## Имангали — лента TikTok, тёмная тема, языки

Из архива 11.zip. Изменения сделаны поверх коммита `c97fa09`, на GitHub их не было.

- `src/pages/Feed.tsx` — **новый файл, 589 строк**. Страница `/feed`: объявления на весь экран, вертикальная прокрутка на CSS scroll-snap, листание фото свайпом, лайк двойным тапом с анимацией сердца, подгрузка по 8 штук, управление клавишами ↓/j, кнопка «Связаться» со ссылкой на Telegram, «Поделиться», фильтр по категориям.
- `src/App.tsx` — маршрут `/feed`, лента открывается на весь экран без шапки.
- `src/components/layout/Header.tsx` — кнопка «Feed» в шапке.
- `src/components/layout/BottomNav.tsx` — вкладка «Feed» в нижнем меню на телефоне.
- `src/components/listings/Filters.tsx` — кнопка «Feed» в каталоге, открывает ленту с теми же фильтрами.
- `src/i18n/strings.ts` — строка `nav.feed`.
- `src/index.css` — анимации ленты (`feed-heart`, `feed-sheet`) и скрытие полосы прокрутки.

При сборке ленту перевели на цвета дизайн-системы Данияра, а цена в ленте теперь учитывает скидки (`effectivePrice`).

**Тёмная тема и языки RU / KZ / EN** (добавлены при сборке финальной версии 1 декабря, с помощью Claude Code — см. `AI_USAGE.md`):
- `tailwind.config.js`, `src/index.css` — цвета на CSS-переменных, тёмная палитра.
- `src/hooks/useTheme.ts`, `public/theme-init.js` — переключение темы, сохранение выбора, по умолчанию тема системы.
- `src/components/layout/PreferencesSwitcher.tsx` — кнопка темы и выбор языка в шапке и на странице входа.
- `src/i18n/en.ts`, `ru.ts`, `kk.ts`, `strings.ts` — три словаря и выбор языка; `strings.test.ts` — 3 теста.

---

## Руслан — отказоустойчивая база данных и тесты бэкенда

Из архива `student-marketplace.zip`. Изменения сделаны поверх коммита `e764b1a`, на GitHub их не было.

- `docker-compose.ha.yml` — кластер: **etcd + 2 узла PostgreSQL 16 под Patroni** (основной и синхронная реплика) + приложение + ежедневный бэкап. Если основной узел падает, Patroni за 10–30 секунд переключает реплику на основной, без перезапуска приложения.
- `deploy/ha/patroni.Dockerfile`, `patroni.yml`, `post-bootstrap.sh`, `backup.sh` — настройка узлов; бэкап снимается с текущего основного узла.
- `docker-compose.ha.ports.yml` — открывает порты узлов для pgAdmin/DBeaver (только для разработки).
- `application.yml` — настройки переподключения HikariCP (`connection-timeout`, `keepalive-time`) и повторы Flyway при старте, пока кластер выбирает лидера.
- `src/test/java/com/studentmarketplace/BackendTest.java` — **20 новых тестов**: регистрация, домен почты, вход, права владельца, поиск, покупка и двойная покупка (409), избранное, профиль, админка.
- `mvnw`, `mvnw.cmd`, `.mvn/wrapper/` — Maven Wrapper: бэкенд собирается без установленного Maven.
- `.env.example`, `README.md` — переменные и раздел про HA.

---

## Проверка собранного проекта

- **Бэкенд:** `./mvnw verify` — BUILD SUCCESS, **44 теста** (24 с GitHub + 20 Руслана).
- **Фронтенд:** `tsc` без ошибок, `npx vitest run` — **23 теста** проходят (20 Данияра + 3 теста языков).
- **Вручную:** запущены бэкенд (H2) и фронтенд вместе. Проверены регистрация, создание объявления с фото, лента TikTok, страница AI, тёмная тема и переключение языков. Без ключа OpenRouter AI отвечает «AI assistant is not configured».

## Как запустить

```bash
./start.sh
```

Скрипт сам создаст `student-marketplace/.env` со случайным JWT-секретом, скачает Maven, запустит бэкенд на H2 и откроет сайт (обычно http://localhost:5173; если порт занят — следующий свободный, адрес будет в терминале). Чтобы заработал AI, впишите свой ключ в `OPENROUTER_API_KEY` в `student-marketplace/.env`.
