# RAAHI — Security Architecture & Controls

This document summarizes the defensive security controls implemented in RAAHI across the React frontend, Python Flask API, and Supabase PostgreSQL database.

## 1. Authentication & Token Verification
- **Identity Provider:** Supabase Auth (`ES256`/`RS256` JWTs verified via `/auth/v1/.well-known/jwks.json`, or `HS256` only when explicitly configured).
- **Backend Verification:** Every protected endpoint (`/api/profile`, `/api/favourites`, `/api/saved-routes`, `/api/history`, `/api/preferences`) enforces `@require_auth` in `backend/middleware/auth_middleware.py`, validating JWT signature, `iss`, `aud`, `exp`, and non-empty `sub`.
- **Identity Integrity:** Frontend-supplied user IDs are never trusted; `g.current_user_id` is derived exclusively from verified JWT `sub` claims.
- **Guest Mode:** Public campus exploration, search, route calculation, and algorithm visualization work without authentication and never touch personal database tables.
- **Email Confirmation:** Normal email confirmation remains enabled on Supabase Auth. Supabase's own `/auth/v1/*` endpoints are governed by Supabase Auth rate limits (outside Flask-Limiter).

## 2. PostgreSQL & Row Level Security (RLS)
- **RLS Enabled:** All 10 tables in `public` have Row Level Security enabled (`database/setup.sql`, `database/policies.sql`).
- **Ownership Policies:** `favourite_locations`, `saved_routes`, `route_history`, and `user_preferences` enforce `auth.uid() = user_id` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
- **Role-Escalation Prevention:** `profiles` restricts updates to `auth.uid() = id` and requires `role` to match the existing stored role.
- **Public vs Admin Separation:** Public read policies explicitly target `TO anon, authenticated`; admin write policies explicitly target `TO authenticated` and call `public.is_admin()`.
- **Helper Functions:**
  - `public.is_admin()` is `SECURITY DEFINER` with `SET search_path = public`, `REVOKE ALL ... FROM PUBLIC, anon`, and `GRANT EXECUTE ... TO authenticated`.
  - `public.handle_new_user()` and `public.set_updated_at()` have direct execution revoked from `PUBLIC, anon, authenticated` (`database/migrations/phase10_security_hardening.sql`) so internal trigger functions are not callable via PostgREST RPC.

## 3. Input Validation & Abuse Protection
- **Payload Limits:** `MAX_CONTENT_LENGTH` defaults to `1 MB` (`413 PAYLOAD_TOO_LARGE` when exceeded).
- **String & Query Bounds:** Required strings bounded to `120` chars (`require_non_empty_str`), search queries bounded to `100` chars (`limit` `1`–`50`), walking speed bounded to `0.2`–`5.0 m/s`, and `execution_trace` capped at `MAX_TRACE_EVENTS` (`2000`).
- **Safe Error Handling:** Centralized error handlers (`backend/middleware/error_handler.py`) return structured JSON without stack traces or internal database details.
- **Request Logging:** Every request receives an `X-Request-ID` and logs method, path, status, and duration (`401`/`403`/`429` at `WARNING` level) without logging tokens, passwords, or request bodies.

## 4. Transport, Headers & CORS
- **Backend Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(), microphone=(), camera=()`, `Cache-Control: no-store` on personal endpoints, and `Strict-Transport-Security` over HTTPS in production.
- **Frontend Hosting Headers (`frontend/netlify.toml`):** Enforces CSP (no `'unsafe-eval'`), `frame-ancestors 'none'`, `HSTS`, `nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **CORS:** Explicit `ALLOWED_ORIGINS` allowlist only (never `*` on authenticated endpoints).

## 5. Secrets & Git Hygiene
- `.env`, `.env.local`, and `.env.*` (except `*.example`) are excluded in `.gitignore`.
- Why only SQL files were committed in Phase 9.2: live `.env`, `.env.local`, and `.env.test.local` files contain environment-specific or test credentials and are intentionally excluded from version control. Reusable verification scripts belong in `backend/scripts/` and read credentials from local ignored `.env*` files at runtime.
