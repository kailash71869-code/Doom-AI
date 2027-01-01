# Quick AI (Doom.AI)

[![CI](https://github.com/kailash71869-code/Doom-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/kailash71869-code/Doom-AI/actions/workflows/ci.yml)

Full-stack AI content creation platform built with **React 19**, **Express 5**, **Redis**, **Neon PostgreSQL**, **Clerk**, **Google Gemini**, **Clipdrop**, and **Cloudinary**.

Deployed with **Vercel** (frontend), **Render** (Docker backend + Redis), and **GitHub Actions** (CI/CD).

> See [ARCHITECTURE.md](ARCHITECTURE.md) for the full system design and request-flow Mermaid diagrams.

---

## Features

- **Write Article** — generate short, medium, or long articles with Google Gemini.
- **Blog Titles** — generate blog title ideas across multiple categories.
- **Generate Images** *(Premium)* — text-to-image generation via Clipdrop, stored on Cloudinary.
- **Remove Background** *(Premium)* — automatic background removal with Cloudinary transforms.
- **Remove Object** *(Premium)* — single-object removal with Cloudinary transforms.
- **Review Resume** *(Premium)* — upload a PDF resume (parsed with `pdf-parse` 2.4.5) and get structured AI feedback via Gemini.
- **Community Gallery** — browse published creations and toggle likes with Redis cache invalidation.
- **Demo Mode** — try the full dashboard and plan-gating flow without signing in (`Watch Demo` / `/demo`).
- **Feedback & Subscribe** — public endpoint (`POST /api/public/subscribe`) persisted to DB and optionally emailed via Gmail SMTP.
- **Redis Caching & Rate Limiting** — 30 req / 60s rate limiter on `/api/ai/*` (fail-open) and 60s TTL read caches for creations and usage counts.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, Clerk React, Lucide |
| Backend | Node.js 22, Express 5, Multer, `pdf-parse` 2.4.5, Nodemailer, `@clerk/express` |
| Cache / Rate Limit | Redis 7 (`redis` v6 client, fail-open) |
| Database | Neon PostgreSQL (`@neondatabase/serverless`) with local JSON fallback (`server/.data/store.json`) |
| AI & Media | Google Gemini (`gemini-flash-latest`), Clipdrop API, Cloudinary |
| Testing | Playwright E2E (`tests/e2e/`), Oxlint (`client/`) |
| Containers & CI/CD | Docker, Docker Compose, Nginx, GitHub Actions (`ci.yml` + `cd.yml`) |
| Hosting | Vercel (frontend), Render Docker Web Service + Render Key Value Redis (backend) |

---

## Project Structure

```text
.
├── .github/workflows/
│   ├── ci.yml                  # Lint, build, syntax check, Docker check, Playwright E2E
│   └── cd.yml                  # Triggers Render & Vercel deploy hooks after CI passes
├── client/                     # React + Vite frontend (Vercel)
│   ├── src/
│   │   ├── components/         # Navbar, Sidebar, Hero, AiTools, Plan, Testimonial, Footer
│   │   ├── pages/              # Home, Layout, Dashboard, Community, AI tool pages
│   │   └── utils/demo.js       # Demo mode helpers
│   ├── Dockerfile              # Multi-stage build served by Nginx
│   ├── nginx.conf              # Proxies /api/ to backend container
│   └── vercel.json             # SPA rewrite rule for Vercel
├── server/                     # Express 5 API (Render Docker)
│   ├── configs/                # cloudinary.js, db.js, multer.js, redis.js, store.js
│   ├── controllers/            # aiController.js, userController.js
│   ├── Middleware/             # auth.js (Clerk + demo plan), rateLimit.js (Redis)
│   ├── routes/                 # aiRoutes.js, userRoutes.js
│   ├── Dockerfile              # node:22-alpine production image
│   └── server.js               # App entry point
├── tests/e2e/                  # Playwright E2E test suite
├── docker-compose.yml          # Local Redis + server + client/Nginx stack
├── playwright.config.js
├── QuickAI.postman_collection.json
└── ARCHITECTURE.md             # System & sequence Mermaid diagrams
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | Public | Health check (`server is Live!`) |
| `POST` | `/api/public/subscribe` | Public | Save feedback/subscription (+ optional email) |
| `POST` | `/api/ai/generate-article` | Clerk / Demo | Generate an article (Gemini) |
| `POST` | `/api/ai/generate-blog-title` | Clerk / Demo | Generate blog titles (Gemini) |
| `POST` | `/api/ai/generate-image` | Clerk / Demo *(Premium)* | Generate image (Clipdrop + Cloudinary) |
| `POST` | `/api/ai/remove-image-background` | Clerk / Demo *(Premium)* | Remove image background (Cloudinary) |
| `POST` | `/api/ai/remove-image-object` | Clerk / Demo *(Premium)* | Remove single object (Cloudinary) |
| `POST` | `/api/ai/resume-review` | Clerk / Demo *(Premium)* | Review uploaded PDF resume (Gemini) |
| `GET` | `/api/user/get-user-creations` | Clerk / Demo | List current user's creations (Redis-cached) |
| `GET` | `/api/user/get-published-creations` | Clerk / Demo | List published creations (Redis-cached) |
| `POST` | `/api/user/toggle-like-creation` | Clerk / Demo | Like/unlike creation and invalidate cache |

All `/api/ai/*` routes are rate-limited to **30 requests per 60 seconds** per user via Redis.

---

## Local Setup

### Prerequisites
- Node.js 22+
- Redis (optional locally — the server runs without cache if Redis is unavailable)
- Optional: Docker & Docker Compose

### 1. Environment Variables

**`server/.env`**
```env
DATABASE_URL=your_neon_postgresql_url
REDIS_URL=redis://127.0.0.1:6379
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-flash-latest
CLIPDROP_API_KEY=your_clipdrop_api_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_16_char_gmail_app_password
```

**`client/.env`**
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_BASE_URL=http://localhost:3000
```

> If `DATABASE_URL` is unreachable during local testing or CI, [store.js](server/configs/store.js) falls back to `server/.data/store.json` with 3 seeded community creations.

### 2. Install & Run (Manual)

```bash
# Install dependencies
npm ci
npm --prefix client ci
npm --prefix server ci

# Start backend (port 3000)
npm --prefix server run server

# Start frontend (port 5173)
npm --prefix client run dev
```

### 3. Run with Docker Compose

```bash
docker compose up --build
```

- Frontend (Nginx): `http://localhost`
- Backend API: `http://localhost:3001`
- Redis: internal service on `redis://redis:6379`

---

## Testing & Linting

```bash
# Client lint & production build
npm --prefix client run lint
npm --prefix client run build

# Playwright E2E tests (runs against local server + client)
npm run test:e2e
npm run test:e2e:ui        # Interactive UI mode
npm run test:e2e:report    # View HTML report
```

Optional flags for live external integration tests (skipped by default):
- `RUN_LIVE_AI=true` — enables live Gemini article generation E2E test.
- `RUN_LIVE_EMAIL=true` — enables live `POST /api/public/subscribe` email test.

---

## CI/CD & Deployment

- **CI ([ci.yml](.github/workflows/ci.yml))** runs on every push/PR to `main`:
  1. Client lint (`oxlint`) & production build (`vite build`)
  2. Server syntax check (`node --check` on all `.js` files)
  3. Docker Compose validation + `server` & `client` Docker image builds
  4. Playwright E2E tests against a `redis:7-alpine` service container
- **CD ([cd.yml](.github/workflows/cd.yml))** runs automatically after **CI succeeds on `main`** (or manually via `workflow_dispatch`):
  - Triggers **Render** backend deploy via `RENDER_DEPLOY_HOOK_URL` secret.
  - Triggers **Vercel** frontend deploy via `VERCEL_DEPLOY_HOOK_URL` secret.

**Live Backend Health Check**: `https://doom-ai-4ayi.onrender.com/`
