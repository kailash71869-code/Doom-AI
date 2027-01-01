# Quick AI (Doom.AI) — System Architecture

## 1. Full System Architecture & CI/CD

```mermaid
flowchart TB
    User["User Browser"]

    subgraph Vercel["Vercel - Frontend SPA (client/)"]
        FE["React 19 + Vite + Tailwind v4<br/>React Router + Axios + ClerkProvider"]
        VRewrite["client/vercel.json<br/>SPA rewrite /* to /index.html"]
    end

    subgraph Render["Render - Backend Docker Service (server/)"]
        MW["Express 5 Middleware<br/>CORS + JSON + clerkMiddleware"]
        Pub["POST /api/public/subscribe"]
        Gate{"x-demo-mode: true?"}
        ReqAuth["Clerk requireAuth()"]
        RL["Redis Rate Limiter<br/>30 req / 60s per user"]
        AuthMW["Auth & Plan Middleware<br/>Free vs Premium + usage count"]

        subgraph AIRoutes["/api/ai/* (aiController.js)"]
            Art["POST /generate-article"]
            Title["POST /generate-blog-title"]
            Img["POST /generate-image"]
            Bg["POST /remove-image-background<br/>(multer image upload)"]
            Obj["POST /remove-image-object<br/>(multer image upload)"]
            Res["POST /resume-review<br/>(multer PDF + pdf-parse 2.4.5)"]
        end

        subgraph UserRoutes["/api/user/* (userController.js)"]
            GetU["GET /get-user-creations"]
            GetP["GET /get-published-creations"]
            Like["POST /toggle-like-creation"]
        end

        Store["store.js Data Layer<br/>Neon DB with JSON fallback"]
    end

    subgraph Data["Data & Cache Layer"]
        Redis["Render Key Value (Redis)<br/>ratelimit:ai:*<br/>user_free_usage:* (60s TTL)<br/>demo:free_usage<br/>user_creations:* (60s TTL)<br/>published_creations (60s TTL)"]
        Neon["Neon PostgreSQL<br/>creations + feedback_messages"]
        LocalJSON["Local Fallback Store<br/>server/.data/store.json"]
    end

    subgraph Ext["External Services"]
        Clerk["Clerk Auth & Billing<br/>JWT, Users, Plan Slugs"]
        Gemini["Google Gemini API<br/>gemini-flash-latest"]
        Clipdrop["Clipdrop API<br/>text-to-image v1"]
        Cloud["Cloudinary<br/>Image Storage & Transforms"]
        Gmail["Gmail SMTP<br/>Nodemailer Feedback Mail"]
    end

    subgraph CICD["GitHub Actions CI/CD (main branch)"]
        GH["GitHub Repo<br/>kailash71869-code/Doom-AI"]
        CI1["CI: Client Lint & Build<br/>oxlint + vite build"]
        CI2["CI: Server Syntax Check<br/>node --check server/**/*.js"]
        CI3["CI: Docker & Compose Check<br/>server + client images"]
        CI4["CI: Playwright E2E + Redis 7<br/>Demo mode, API contracts, UI"]
        CD["CD: cd.yml (on CI success)<br/>POST Render & Vercel Deploy Hooks"]
    end

    User --> FE
    VRewrite -.-> FE
    FE -->|"HTTPS + Bearer JWT or x-demo-mode"| MW
    FE -->|"Sign-in / Plan"| Clerk

    MW -->|"GET /"| User
    MW --> Pub
    Pub --> Store
    Pub -->|"If EMAIL_USER & EMAIL_PASS"| Gmail

    MW --> Gate
    Gate -->|"Yes (Demo)"| RL
    Gate -->|"Yes (Demo)"| UserRoutes
    Gate -->|"No"| ReqAuth
    ReqAuth --> Clerk
    ReqAuth --> RL
    ReqAuth --> UserRoutes

    RL --> AuthMW
    AuthMW --> AIRoutes
    AuthMW --> Clerk
    RL <-->|"Incr / Expire (fail-open)"| Redis
    AuthMW <-->|"Cache / Usage"| Redis

    Art --> Gemini
    Title --> Gemini
    Res --> Gemini
    Img --> Clipdrop
    Img --> Cloud
    Bg --> Cloud
    Obj --> Cloud

    AIRoutes --> Store
    AIRoutes -->|"Invalidate caches"| Redis
    UserRoutes <-->|"Get / Set 60s TTL"| Redis
    UserRoutes --> Store

    Store --> Neon
    Store -.->|"On DB connection error"| LocalJSON

    GH --> CI1 & CI2 & CI3 & CI4
    CI1 & CI2 & CI3 & CI4 -->|"All green"| CD
    CD -.->|"Redeploy"| Render
    CD -.->|"Redeploy"| Vercel
```

## 2. Runtime Request Flow (AI Tool & Community Caching)

```mermaid
sequenceDiagram
    participant U as Browser (React on Vercel)
    participant API as Express API (Render Docker)
    participant R as Redis (Render Key Value)
    participant K as Clerk
    participant AI as Gemini / Clipdrop / Cloudinary
    participant DB as Neon PostgreSQL (or JSON fallback)

    Note over U,API: Example 1 - AI Request (e.g. Write Article / Generate Image)
    U->>API: POST /api/ai/generate-article (JWT or x-demo-mode)
    API->>R: INCR ratelimit:ai:{userId} (max 30 / 60s)
    alt Limit exceeded
        API-->>U: 429 Too many requests
    else Allowed
        alt Demo Mode
            API->>R: GET demo:free_usage
        else Clerk User
            API->>K: Verify JWT & plan (free / premium)
            API->>R: GET user_free_usage:{userId}
            opt Cache miss
                API->>K: Fetch privateMetadata.free_usage
                API->>R: SETEX user_free_usage:{userId} 60s
            end
        end
        API->>API: Validate prompt, plan & free usage (< 10)
        API->>AI: Call Gemini / Clipdrop / Cloudinary
        AI-->>API: Generated content or image URL
        API->>DB: INSERT into creations
        API->>R: DEL user_creations:{userId}, published_creations
        API-->>U: 200 JSON { success: true, content }
    end

    Note over U,API: Example 2 - Community Gallery (Cache-Aside)
    U->>API: GET /api/user/get-published-creations
    API->>R: GET published_creations
    alt Cache hit
        R-->>API: Cached JSON
        API-->>U: 200 JSON (fast, no DB query)
    else Cache miss
        API->>DB: SELECT published creations ORDER BY created_at DESC
        DB-->>API: Rows
        API->>R: SETEX published_creations 60s
        API-->>U: 200 JSON
    end
```

## 3. Component Summary

- **Frontend (`client/` on Vercel)**: React 19 SPA built with Vite + Tailwind v4. Uses `VITE_BASE_URL` to call the Render backend and `VITE_CLERK_PUBLISHABLE_KEY` for auth. `client/vercel.json` rewrites SPA routes to `/index.html`.
- **Auth & Plan Gating**: Authenticated users go through Clerk (`free` vs `premium` / `fees` plan); visitors clicking **Watch Demo** send `x-demo-mode: true` and `x-demo-plan` so all routes and UI flows work without signing in.
- **Redis (`server/configs/redis.js`)**: Rate limiting (`30 req / 60s`, fail-open if Redis is unavailable), usage counters, and 60-second read caches for dashboard and community listings. Invalidated automatically on new creations and likes.
- **Database (`server/configs/store.js`)**: Writes to **Neon PostgreSQL** (`creations`, `feedback_messages`) and falls back to `server/.data/store.json` (with 3 seeded creations) if the DB is unreachable.
- **AI & Media Integrations**:
  - **Google Gemini** (`gemini-flash-latest`): article generation, blog titles, and resume review (with `pdf-parse` 2.4.5).
  - **Clipdrop**: text-to-image generation (uploaded to Cloudinary).
  - **Cloudinary**: image storage, background removal, and object removal transforms.
  - **Nodemailer (Gmail SMTP)**: newsletter and feedback email delivery on `/api/public/subscribe`.
- **Local Development**: `docker-compose.yml` mirrors production locally with `redis:7-alpine`, `server`, and `client` behind Nginx (proxying `/api/` to `http://server:3000`).
- **CI/CD**:
  - [ci.yml](.github/workflows/ci.yml): runs Client Lint & Build, Server Syntax Check, Docker & Compose Validation, and Playwright E2E tests against Redis 7.
  - [cd.yml](.github/workflows/cd.yml): triggers Render and Vercel deploy hooks only after CI passes on `main`.
