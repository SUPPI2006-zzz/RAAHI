# RAAHI — Production Deployment Checklist

Complete these checks before deploying RAAHI to **Netlify** (frontend), **Render** (backend), and **Supabase** (database/auth):

## 1. Supabase (Database & Auth)
- [ ] Verify `database/setup.sql` and `database/migrations/phase10_security_hardening.sql` have been executed in Supabase SQL Editor.
- [ ] Confirm RLS is enabled on all 10 tables and `public.is_admin()` is executable by `authenticated` only.
- [ ] Confirm **Email** confirmation is enabled under **Authentication → Providers → Email**.
- [ ] Configure production **Site URL** and **Redirect URLs** (`https://<your-netlify-domain>/**`) under **Authentication → URL Configuration**.
- [ ] Configure custom SMTP in Supabase Auth if high-volume signup/recovery emails are expected.

## 2. Render (Flask Backend)
- [ ] Set `FLASK_ENV=production` and `FLASK_DEBUG=0`.
- [ ] Set `ALLOWED_ORIGINS=https://<your-netlify-domain>` (comma-separated if multiple; never `*`).
- [ ] Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_JWT_AUDIENCE=authenticated`.
- [ ] Provision Redis and set `RATELIMIT_STORAGE_URI=rediss://...` for shared rate-limit counters.
- [ ] Confirm `TRUSTED_PROXY_COUNT=1` (default in `ProductionConfig`).
- [ ] Start with Gunicorn: `gunicorn -w 2 -b 0.0.0.0:$PORT "app:create_app('production')"`.

## 3. Netlify (React Frontend)
- [ ] Set `VITE_API_BASE_URL=https://<your-render-backend-domain>`.
- [ ] Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- [ ] Confirm `frontend/netlify.toml` is deployed so SPA redirects and CSP/HSTS/security headers apply.
- [ ] Verify `connect-src` in `frontend/netlify.toml` includes your exact Render backend domain.

## 4. Known Limitations
- Demonstration campus dataset uses local 2D metric coordinates (`demo_campus`); navigation is simulated (no live GPS).
- Development dependency `vitest@3.2.7` reports upstream dev-only advisories in `@vitest/mocker`/`tinypool` (requires breaking upgrade to `vitest@4.x`); production bundle (`npm audit --omit=dev`) has `0` vulnerabilities.
- Email inbox delivery of confirmation/reset emails requires manual verification with a real inbox.
