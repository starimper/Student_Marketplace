# Бесплатный хостинг: сайт работает 24/7 с любого устройства

Схема: **Render** (один бесплатный сервер: сайт + API) + **Neon** (бесплатная PostgreSQL).

```
Любой телефон / ноутбук
        │  https://student-marketplace-xxxx.onrender.com
        ▼
Render (Docker): React-сайт + Spring Boot API   ← собирается из этого репозитория
        │  JDBC (SSL)
        ▼
Neon PostgreSQL: все таблицы + фотографии (photo_files)
```

Что уже подготовлено в проекте:
- `Dockerfile` в корне — собирает React, кладёт его внутрь Spring Boot и запускает с настройками памяти под бесплатный тариф (512 МБ).
- `render.yaml` — описание сервиса для Render (Blueprint).
- Фото хранятся в базе (`PHOTO_STORAGE=db`, миграция `V7__photo_files.sql`), потому что у бесплатного Render нет постоянного диска.
- Все прямые ссылки (`/admin`, `/listing/L-101`) открывают сайт, `/api/**` — сервер.

Регистрироваться нужно самому (это ваши аккаунты). Пароли никому не отправляйте.

---

## Шаг 0. Код должен быть на GitHub
Render берёт код из GitHub. Убедитесь, что последняя версия проекта (с `Dockerfile` и `render.yaml` в корне) запушена в ваш репозиторий.

## Шаг 1. База данных Neon (≈5 минут)
1. Откройте https://neon.tech → **Sign up** (удобно через GitHub).
2. **Create project**: имя `student-marketplace`, PostgreSQL 16, регион **AWS Europe Central (Frankfurt)** — ближе к Казахстану.
3. На странице проекта нажмите **Connect** и выключите **Connection pooling** (нужен прямой адрес, без `-pooler`).
4. Запишите три значения:
   - **host** — например `ep-cool-name-123456.eu-central-1.aws.neon.tech`
   - **user** — например `neondb_owner`
   - **password**
   - имя базы — обычно `neondb`
5. Соберите строку для `DB_URL`:
   ```
   jdbc:postgresql://<host>/neondb?sslmode=require
   ```

## Шаг 2. Сервер Render (≈10 минут + сборка)
1. Откройте https://render.com → **Get Started** → войдите через **GitHub** и разрешите доступ к репозиторию проекта.
2. **New +** → **Blueprint** → выберите репозиторий. Render прочитает `render.yaml`.
3. Заполните переменные, которые он попросит:
   | Переменная | Что вписать |
   |---|---|
   | `DB_URL` | строка из шага 1 (`jdbc:postgresql://…?sslmode=require`) |
   | `DB_USER` | user из Neon |
   | `DB_PASSWORD` | password из Neon |
   | `ADMIN_PASSWORD` | придумайте надёжный пароль администратора (admin@kbtu.kz) |
   | `OPENROUTER_API_KEY` | ключ с https://openrouter.ai/keys — можно оставить пустым, тогда не будет только AI-чата |
   `JWT_SECRET` Render сгенерирует сам.
4. Нажмите **Apply**. Первая сборка идёт 5–10 минут (видно в **Logs**).
5. Когда статус станет **Live**, сверху будет адрес вида `https://student-marketplace-xxxx.onrender.com`.

## Шаг 3. Проверка
1. Откройте `https://…onrender.com/actuator/health` → должно быть `{"status":"UP"}`.
2. Откройте сайт, зарегистрируйтесь, создайте объявление с фото.
3. Войдите как `admin@kbtu.kz` с вашим `ADMIN_PASSWORD` → ссылка **Admin** в шапке.
4. Откройте ту же ссылку с телефона через мобильный интернет — всё должно работать.

---

## Важно знать про бесплатный тариф
- **Засыпание:** если сайт никто не открывал ~15 минут, Render его усыпляет. Первое открытие после этого — 30–60 секунд. **Перед защитой откройте сайт за пару минут заранее.**
- **Данные не пропадают:** они в Neon, а не на Render. Перезапуск сервера ничего не удаляет.
- **Автообновление:** после каждого `git push` в ветку Render сам пересобирает сайт.
- Лимиты бесплатных тарифов (часы работы, размер базы) могут меняться — актуальные смотрите на сайтах Render и Neon. Для учебного проекта их хватает.

## Если что-то не работает
| Симптом в Logs | Что сделать |
|---|---|
| `Connection to … refused` / `SSL` | проверьте `DB_URL`: нужен `?sslmode=require` и адрес **без** `-pooler` |
| `password authentication failed` | неверные `DB_USER` / `DB_PASSWORD` |
| `JWT secret must be at least 32 …` | удалите `JWT_SECRET` и нажмите Generate в Environment |
| сборка падает на `npm ci` | убедитесь, что `package-lock.json` запушен |
| AI пишет «not configured» | добавьте `OPENROUTER_API_KEY` в Environment и нажмите **Manual Deploy** |
| сайт открывается очень долго | это пробуждение после сна, подождите до минуты |

Локальный запуск не изменился: `./start.sh` (фото на диске, `PHOTO_STORAGE=disk` по умолчанию).
