# Student Marketplace

> **Final build for the defense.** Run `./start.sh` from this folder. Who did what: `CONTRIBUTIONS_RU.md`. How AI was used: `AI_USAGE.md`.
> Features: catalog, listings with photos and time-based discounts, reviews, TikTok-style feed (`/feed`), AI assistant (`/ai`), dark mode and RU / KZ / EN languages (header switchers), high-availability PostgreSQL (`student-marketplace/docker-compose.ha.yml`).

A university campus marketplace: students buy and sell textbooks, electronics, dorm essentials,
furniture, clothes and sports gear. Sellers have public profiles with reviews, 🎓 rating badges and
trust statistics.

This repository contains the full-stack project:

```
student-marketplace/        Spring Boot backend (Java 21, PostgreSQL, Flyway, JWT)
student-marketplace-main/   React + Vite frontend (TypeScript, Tailwind, React Router v7)
data/photos/                Uploaded listing photos (runtime data, not committed)
```

## Admin panel, global search, languages (exam requirements)

| Requirement | Where |
| --- | --- |
| **Admin panel** (CRUD + roles) | `/admin` page (`src/pages/AdminPanel.tsx`), visible only when `/api/client/auth/me` returns `role: "admin"` (`AdminRoute`). Tabs: overview (stats), users (block/unblock, make admin/student), categories (create, read, update, activate/deactivate, delete), listings (search, hide/restore, delete). Server side: `/api/admin/**` requires `ROLE_ADMIN` (URL rule in `SecurityConfig` + `@PreAuthorize` on `AdminController`) — a student gets **403**. |
| **Search across 3 data types** | `GET /api/client/search?q=` (`ClientSearchService`) returns listings (title, description, seller name, category name), sellers (name, faculty) and categories (name, slug, description). The catalog shows matching categories and sellers above the listing results. |
| **EN + RU + KZ** | `src/i18n/en.ts`, `ru.ts`, `kk.ts` (same keys, checked by `strings.test.ts`); switcher in the header. |

`./start.sh` creates an administrator on first run: `admin@kbtu.kz`, password = `ADMIN_PASSWORD` in `student-marketplace/.env`.
If you already have a `.env`, add `ADMIN_EMAIL=admin@kbtu.kz` and `ADMIN_PASSWORD=<strong password>` there yourself.

## Free hosting (works from any device, 24/7)

`Dockerfile` (repository root) builds the React app into the Spring Boot jar, and `render.yaml` deploys it as one free
Render web service with a free Neon PostgreSQL. Photos are kept in the database (`PHOTO_STORAGE=db`) because free hosts
have no persistent disk. Step-by-step guide (in Russian): [`DEPLOY_FREE_RU.md`](DEPLOY_FREE_RU.md).

## How the frontend picks its data source

The frontend is hybrid, so the same code works locally and on GitHub Pages:

| Where it runs | Auth / data | How |
| --- | --- | --- |
| Local development (`npm run dev`) | Real Spring Boot backend with JWT | Vite proxies `/api` to `http://localhost:8080` |
| Docker / production build (`npm run build`) | Real backend on the same origin | `VITE_API_BASE_URL=/api/client`, Nginx proxies `/api` |
| GitHub Pages (`npm run deploy`) | In-browser demo (mock adapter + `localStorage`) | `npm run build:pages` (`--mode pages`); runtime also forces mock on `*.github.io` |

The reviews system (ratings, tags, seller badges, top sellers) is implemented in both modes.
With the Spring Boot backend, reviews are stored in PostgreSQL (`reviews` table, Flyway `V5`) and
served by `/api/client/reviews`, `/api/client/sellers/{id}/reviews` and
`/api/client/sellers/{id}/profile`, so every account and device sees the same feedback. Seller
statistics and badges are computed by the backend with the same rules as the mock adapter.

Listings support **time-based discounts** (Flyway `V6`): a fixed percentage, progressive steps
(for example −5% on day 3, −10% on day 6) or a free-after-N-days rule. Sellers configure the rule
in the create/edit form. The effective price is used by the catalog filters, price sorting and the
purchase transaction, and the mock adapter reproduces the same formula so the GitHub Pages demo
shows all three discount modes.

## Quick start (local, full stack)

### 1. Backend

```bash
cd student-marketplace
export JWT_SECRET="$(openssl rand -hex 32)"
export OPENROUTER_API_KEY="YOUR_NEW_OPENROUTER_KEY"
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

Dev profile uses in-memory H2. No default administrator password is created; register a normal account or explicitly set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` if you need an administrator. Swagger UI: <http://localhost:8080/swagger-ui.html>. PostgreSQL setup: see `student-marketplace/README.md`.

### 2. Frontend

```bash
cd student-marketplace-main
npm install
npm run dev
```

Open <http://localhost:5173>. The demo login button signs in without the backend; regular
sign-in/sign-up goes to the Spring Boot API.

## Deploy to GitHub Pages

```bash
cd student-marketplace-main
npm run deploy        # build:pages + publish dist/ to the gh-pages branch
```

Published at <https://orazbaevdnr.github.io/student-marketplace/>. The Pages build uses the mock
adapter, so the site is fully interactive without a server (data is stored per browser).

## Deploy the real stack

Docker Compose + Nginx + HTTPS instructions are in
[`student-marketplace-main/deploy/DEPLOYMENT.md`](student-marketplace-main/deploy/DEPLOYMENT.md).
Security notes and residual risks are in
[`student-marketplace-main/deploy/SECURITY_REVIEW.md`](student-marketplace-main/deploy/SECURITY_REVIEW.md).

## Documentation

- `student-marketplace-main/README.md` — frontend features, scripts and configuration
- `student-marketplace/README.md` — backend architecture, API and database
- `student-marketplace-main/API_CONTRACT.md` — REST contract used by the frontend
- `student-marketplace-main/PROJECT_GUIDE.md` — architecture walkthrough
- `student-marketplace-main/DEMO_SCRIPT.md` — demo/defense scenario

## AI Assistant (optional)

The app includes an authenticated AI assistant at `/ai`. The backend calls OpenRouter; the API key is never sent to the browser. For a free-model setup, create an OpenRouter API key at https://openrouter.ai/keys and set `OPENROUTER_API_KEY` in the backend environment. The default model router is `openrouter/free`; you can pin a currently available free model by setting `OPENROUTER_MODEL` to its exact `:free` model ID. Free models are rate-limited (currently 20 requests/minute and 50/day on an unfunded account), and availability can vary. Do not commit API keys.

For local development, add these variables to the backend environment or `.env` file used by your run configuration:

```env
OPENROUTER_API_KEY=your_key_here
OPENROUTER_MODEL=openrouter/free
```

The chat endpoint is `POST /api/ai/chat` and requires the normal JWT Bearer token. Request body: `{"message":"Help me write a listing for a laptop"}`.
