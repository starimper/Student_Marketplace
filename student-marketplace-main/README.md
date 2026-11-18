# Student Marketplace — Frontend

A university campus marketplace web application where students buy and sell textbooks, electronics, dorm essentials, furniture, clothes, and sports gear.

Built with **React 18 + Vite + TypeScript**, **Tailwind CSS**, **React Router v7**, and **Lucide React**. Data and authentication come from the Spring Boot backend (PostgreSQL, Flyway, JWT).

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
*(On Windows PowerShell: `Copy-Item .env.example .env`)*

Start the Spring Boot backend first (`mvn spring-boot:run -Dspring-boot.run.profiles=dev` or Docker Compose with PostgreSQL). Vite proxies `/api` to `http://localhost:8080`.

### 3. Run development server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Build for production
```bash
npm run build
```

### 5. Run the tests
```bash
npm test              # Vitest, one pass
npm run test:coverage # Vitest with v8 coverage
```

Vitest + React Testing Library on jsdom: **20 tests in 8 files**. See [`TEST_REPORT.md`](TEST_REPORT.md) for the results, the full test list and the manual checklist.

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `/api/client` | Base URL of the Spring Boot API. `/api/client` works both in development (Vite proxies `/api` to `http://localhost:8080`) and in production (Nginx proxies it on the same origin). |
| `VITE_BASE_PATH` | `/` | Public path of the built app, e.g. `/marketplace/` when served from a sub-directory. |

By default every screen reads and writes the backend. The GitHub Pages build (`npm run build:pages`, `VITE_USE_MOCK=true`) swaps in the in-browser `MockApiClient` for a static demo; Demo Login is rendered only in that mode. Reviews stay server-backed in REST mode.

---

## Authentication

Authentication is **JWT only**, issued by the Spring Boot backend:

1. `POST /api/client/auth/login` (or `/register`) returns `{ token, tokenType, expiresInSeconds, user }`.
2. `src/auth/session.ts` stores the token in `localStorage` under `sm_access_token`.
3. `src/api/restAdapter.ts` sends `Authorization: Bearer <token>` on every request.
4. `GET /api/client/auth/me` restores the session on page reload; a `401` clears the token and returns the user to `/login`.
5. `src/auth/ProtectedRoute.tsx` guards the private routes.

Passwords are hashed with BCrypt on the server; the frontend never stores or validates credentials beyond the minimum length check.

---

## Data Layer

All requests go through `src/api/`:

- `types.ts` — the `ApiClient` interface, the DTO types and the contract the backend implements;
- `restAdapter.ts` — talks to `/api/client/*` in REST mode;
- `mockAdapter.ts` — the in-browser demo used by the GitHub Pages build;
- `index.ts` — exports the `api` singleton.

Listings can carry a **time-based discount**: fixed percent, progressive steps or free after N
days. `src/utils/pricing.ts` contains the shared formula (percentages of the original price, a
90% cap, `Asia/Almaty` dates) used by the form preview, the cards/details pages and the mock
adapter. The same rule is stored by the backend and cached as `finalPrice` for filtering, sorting
and checkout.

`API_CONTRACT.md` is the authoritative description of the HTTP endpoints.

---

## Project Structure

```
src/
  api/
    types.ts            # Data models, query params, ApiClient contract
    restAdapter.ts      # REST API implementation (JWT + /api/client)
    index.ts            # `api` singleton
  auth/
    AuthContext.tsx     # Session state: signIn, signUp, signOut, updateCurrentUser
    ProtectedRoute.tsx  # Guard for private routes with return-path redirect
    session.ts          # JWT storage in localStorage + "auth expired" event
    errors.ts           # Friendly error messages mapping
  components/
    ui/                 # Button, Input, Select, Badge, Modal, Toast, Skeleton, EmptyState, Dropdown, SafeImage
    layout/             # Header, BottomNav, Layout
    listings/           # ListingCard, ListingGrid, Filters, ImageUploader, Gallery, Lightbox, DiscountEditor, PriceTag
  pages/
    Login.tsx           # Sign in / sign up (email + password)
    Catalog.tsx         # Main catalog with search, filters, sorting, load more
    ListingDetails.tsx  # Item details, gallery, seller contact, owner controls
    ListingForm.tsx     # Create & edit listing with client-side image compression
    MyListings.tsx      # Active / Sold / Reserved & hidden tabs, mark as sold, delete
    Favorites.tsx       # Saved items grid with instant toggle
    Profile.tsx         # User details, stats (active/sold), Telegram handle
    NotFound.tsx        # 404 page
  hooks/
    useDebounce.ts      # Debounced search (300ms)
    useFavorites.ts     # Optimistic favorites toggle and state
  i18n/
    strings.ts          # Centralized UI strings dictionary
  utils/
    format.ts           # Price, date, initials formatting
    pricing.ts          # Effective price / discount schedule shared by UI and mock API
    validation.ts       # Listing + discount draft validation & client image resize (1024px max)
    reviews.ts          # Seller stats, rating colours, tag groups
  test/
    setup.ts            # Testing Library cleanup, localStorage reset, polyfills
```

---

## Deployment

The production stack (Nginx + React + Spring Boot + PostgreSQL) lives in [`deploy/`](deploy/):

- [`deploy/DEPLOYMENT.md`](deploy/DEPLOYMENT.md) — step-by-step deployment, HTTPS, backups, operations;
- [`deploy/SECURITY_REVIEW.md`](deploy/SECURITY_REVIEW.md) — security findings, fixes and residual risks;
- [`deploy/docker-compose.prod.yml`](deploy/docker-compose.prod.yml) — the production Compose file.

```bash
cd deploy
cp .env.prod.example .env.prod      # fill in the secrets
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

Only ports 80/443 are published; the backend and PostgreSQL stay on the internal Docker network.
