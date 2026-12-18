# RAAHI — Intelligent Campus Navigation System

**Every step, the right way.**

RAAHI is a full-stack intelligent campus navigation system built with **React 19**, **React Leaflet**, **Tailwind CSS**, **Motion for React**, **Python Flask**, custom **Graph Data Structures & Algorithms**, and **Supabase PostgreSQL / Authentication**.

> **Important Notice:** The included campus dataset (`28` nodes, `47` pathways) is an **explicitly labelled demonstration campus** using local metric coordinates (`L.CRS.Simple`). Route previews are **simulated** (no live GPS tracking). Live Supabase PostgreSQL persistence, Row Level Security (RLS), and confirmed-account authentication are verified; email inbox delivery for new signups/password resets requires manual inbox verification when using Supabase's default email provider.

---

## Key Features

- **Interactive React Leaflet Campus Map (`L.CRS.Simple`):**
  - Three distinct map representations: **Campus**, **Blueprint**, and **Graph** modes with hexagonal mode transitions.
  - Zoom, pan, reset, fit campus, fit route, fullscreen mode, toggleable labels, pathways, accessibility overlays, edge weights, and intersections.
- **Genuine Graph Pathfinding & Algorithm Lab:**
  - Custom Python implementations of **Dijkstra's Shortest Path**, **Breadth-First Search (BFS)**, **Iterative Depth-First Search (DFS)**, and **Yen's K-Shortest Loopless Alternative Routes** (`k = 3`).
  - Step-by-step live execution trace playback (`0.5x`–`8x`), queue/stack/priority-queue state inspection, and side-by-side algorithm comparison.
- **Accessible & Dynamic Routing:**
  - Strict verified-accessible routing (excludes stairs, restricted shortcuts, and unverified `accessible: null` pathways).
  - Per-request temporary pathway blocking and automatic rerouting without mutating the shared campus graph.
- **Simulated Journey Preview (Route Replay):**
  - Play, pause, resume, restart, step-by-step instruction synchronization, remaining distance/duration estimates, and optional camera follow.
- **Guest Mode & Account Sync:**
  - Immediate guest exploration and route calculation without sign-in.
  - Supabase Auth & PostgreSQL RLS support for profiles, favourite locations, saved routes, navigation history, and user preferences.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 6 (route lazy-loading + vendor chunking), Tailwind CSS 4, Motion for React, React Router 7, React Leaflet 5, Leaflet, Lucide React, Self-hosted `@fontsource` fonts (Inter, Space Grotesk, IBM Plex Mono), Supabase JS SDK |
| **Backend** | Python 3.13, Flask 3.1, Flask-CORS, Flask-Limiter (Redis-ready), PyJWT (with cryptography), HTTPX, Gunicorn |
| **Database & Auth** | Supabase PostgreSQL (Row Level Security), Supabase Authentication |
| **Testing** | Pytest (40 backend tests), Vitest 4 & React Testing Library (13 frontend tests), Playwright Chromium (8-viewport E2E + live auth E2E) |

---

## System Architecture

```mermaid
flowchart LR
  User["Browser (React 19 + React Leaflet)"] -->|"REST JSON /api/*"| Flask["Flask API (Blueprints + Limiter)"]
  User -->|"Auth (Email / OAuth)"| SupaAuth["Supabase Auth"]
  Flask -->|"Pathfinding & Traces"| Engine["Custom Python Graph Engine"]
  Engine -->|"Loads Startup Graph"| Dataset["demo_campus.json (28 nodes, 47 edges)"]
  Flask -->|"JWT Verify + RLS Forward"| SupaDB["Supabase PostgreSQL (RLS)"]
```

---

## Data Structures & Algorithms

All graph structures and pathfinding algorithms are implemented manually in `backend/algorithms/` without external graph libraries:

| Component | Implementation | Time Complexity | Auxiliary Space | Purpose |
|---|---|---|---|---|
| **WeightedGraph** | Hash-map adjacency list | $O(V + E)$ storage | $O(V + E)$ | Stores locations, intersections, and weighted directed/bidirectional pathways |
| **Queue / Stack** | `collections.deque` / LIFO list | $O(1)$ push/pop | $O(V)$ | Powers BFS level exploration, DFS traversal, and Stack path reconstruction |
| **PriorityQueue** | Binary min-heap (`heapq`) | $O(\log V)$ insert/extract | $O(V)$ | Deterministic FIFO tie-breaking for Dijkstra & Yen's candidate ranking |
| **BFS** | Manual FIFO Queue | $O(V + E)$ | $O(V)$ | Minimum-edge (fewest hops) route & reachability |
| **DFS** | Iterative LIFO Stack | $O(V + E)$ | $O(V)$ | Cycle-safe connectivity exploration (does not guarantee shortest path) |
| **Dijkstra** | Manual Min-Heap PriorityQueue | $O((V + E) \log V)$ | $O(V + E)$ | Default minimum-distance walking route |
| **Yen's K-Shortest** | Loopless spur-path Dijkstra | $O(K \cdot V (V + E) \log V)$ | $O(K \cdot V)$ | Up to 3 distinct ranked alternative routes |

---

## Verified Screenshots

### Explore Campus (Desktop `1440x900`)
![Explore Campus Desktop](docs/screenshots/desktop_explore.png)

### Route Planning & Simulated Journey Preview (`1440x900`)
![Route Replay Desktop](docs/screenshots/desktop_navigate_replay.png)

### Algorithm Lab (`1440x900`)
![Algorithm Lab Desktop](docs/screenshots/desktop_algorithm_lab.png)

### Mobile Responsive View (`390x844`)
![Explore Campus Mobile](docs/screenshots/mobile_explore_390.png)

---

## Installation & Local Setup

### 1. Backend Setup (Python Flask)
```powershell
Set-Location "backend"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe app.py
```
Backend runs at `http://127.0.0.1:5000`.

### 2. Frontend Setup (React + Vite)
```powershell
Set-Location "frontend"
npm install
Copy-Item .env.example .env.local
npm run dev
```
Frontend runs at `http://localhost:5173`.

### 3. Supabase & Security Configuration (Optional for Guest Mode)
See [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) to execute `database/setup.sql` and `database/migrations/phase10_security_hardening.sql` and configure `.env` / `.env.local`.

### 4. Security & Deployment Guides
- [`docs/SECURITY.md`](docs/SECURITY.md) — Authentication, RLS, headers, CSP, and validation controls.
- [`docs/RATE_LIMITING.md`](docs/RATE_LIMITING.md) — Flask-Limiter thresholds, Redis setup, and `TRUSTED_PROXY_COUNT`.
- [`docs/PRODUCTION_CHECKLIST.md`](docs/PRODUCTION_CHECKLIST.md) — Netlify (`frontend/netlify.toml`), Render (`render.yaml`), Supabase, and managed Redis deployment checklist.

---

## API Documentation

Full endpoint specifications, request/response schemas, and an importable Postman collection are available in:
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md)
- [`docs/raahi_postman_collection.json`](docs/raahi_postman_collection.json)

---

## Testing

```powershell
# Backend (40 pytest tests)
Set-Location "backend"
.\.venv\Scripts\python.exe -m pytest -v

# Live Supabase verification (requires backend/.env and backend/.env.test.local)
.\.venv\Scripts\python.exe scripts\verify_live_supabase.py

# Frontend (ESLint, 13 Vitest tests, Production Build)
Set-Location "frontend"
npm run lint
npm test
npm run build
```

---

## Current Limitations & Future Improvements

- **Limitations:**
  - Uses a fictional demonstration campus (`demo_campus.json`) with local metric coordinates rather than verified real-world GIS coordinates.
  - Route replay is a simulated preview with no live GPS tracking.
  - Email inbox delivery for signup confirmation / password resets requires configuring custom SMTP or verifying delivery in a personal inbox.
- **Future Improvements:**
  - Import verified real-world campus GIS geojson/coordinates.
  - Complete production cloud deployment (Netlify + Render + managed Redis).
