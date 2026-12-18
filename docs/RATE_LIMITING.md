# RAAHI — Rate Limiting Configuration

RAAHI uses **Flask-Limiter** (`backend/extensions.py`, `backend/config.py`) to protect API endpoints from excessive or automated requests.

## Configured Limits

| API Category | Env Variable | Default Limit (req/min) | Keying Strategy |
|---|---|---:|---|
| General API | `RATE_LIMIT_DEFAULT` | `120 per minute` | Client IP |
| Location Search | `RATE_LIMIT_SEARCH` | `60 per minute` | Client IP |
| Route Calculation (`/shortest`, `/accessible`, `/recalculate`) | `RATE_LIMIT_ROUTES` | `30 per minute` | Client IP |
| Alternative Routes (`/alternatives`) | `RATE_LIMIT_ALTERNATIVES` | `15 per minute` | Client IP |
| Algorithm Execution (`/bfs`, `/dfs`, `/dijkstra`) | `RATE_LIMIT_ALGORITHMS` | `30 per minute` | Client IP |
| Algorithm Comparison (`/compare`) | `RATE_LIMIT_ALGORITHM_COMPARE` | `10 per minute` | Client IP |
| Personal Data Writes (`POST`/`PATCH`/`DELETE` on `/profile`, `/favourites`, `/saved-routes`, `/history`, `/preferences`) | `RATE_LIMIT_PERSONAL_WRITES` | `30 per minute` | Verified `user:<sub_id>` |

## Response Format & Recovery
- Exceeded limits return HTTP `429 Too Many Requests` with JSON error code `RATE_LIMIT_EXCEEDED`, `Retry-After` header, and `X-RateLimit-*` headers.
- The frontend (`frontend/src/services/apiClient.js`) parses `Retry-After`, surfaces a friendly wait message, debounces search inputs, and aborts superseded requests.

## Production & Reverse Proxy Setup
- **Development:** Uses `RATELIMIT_STORAGE_URI=memory://` and `TRUSTED_PROXY_COUNT=0` (spoofed `X-Forwarded-For` headers are ignored).
- **Production (Multi-Instance Render):**
  1. Provision a managed Redis instance and set `RATELIMIT_STORAGE_URI=redis://...` (or `rediss://...` with TLS).
  2. Set `TRUSTED_PROXY_COUNT=1` (already default in `ProductionConfig`) so `ProxyFix` resolves the real client IP from Render's reverse proxy without trusting arbitrary client headers.
- **Note on Supabase Auth:** Direct `/auth/v1/*` requests (signup, login, password reset) are rate-limited by Supabase Auth itself, independent of Flask-Limiter.
