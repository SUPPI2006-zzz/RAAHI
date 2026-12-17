# RAAHI — Supabase Database & Authentication Setup Guide

Follow these steps to connect your own Supabase project to RAAHI.
**Never commit `.env`, `.env.local`, or secret keys to Git.**

---

## Step 1: Create a Supabase Project
1. Sign in at the Supabase Dashboard and click **New Project**.
2. Choose your organization, give the project a name (e.g., `raahi-campus-nav`), set a strong database password, and select a region close to you.
3. Wait for the project provisioning to finish.

---

## Step 2: Execute SQL Setup Scripts (Exact Order)
1. In the left sidebar, open **SQL Editor** and click **New query**.
2. Run the three SQL files in this **exact order**:
   1. **`database/schema.sql`** — Creates all 10 tables (`profiles`, `campuses`, `locations`, `graph_nodes`, `graph_edges`, `blocked_paths`, `favourite_locations`, `saved_routes`, `route_history`, `user_preferences`), constraints, indexes, and the new-user profile trigger.
   2. **`database/policies.sql`** — Enables Row Level Security (RLS) on all 10 tables, sets `auth.uid()` ownership policies on personal tables, grants public read-only access to active campus data, and restricts campus/closure writes to `admin` profiles.
   3. **`database/seed.sql`** — Seeds the demonstration campus (`28` nodes and `47` pathway edges) idempotently using `ON CONFLICT DO UPDATE`. Re-running it will not duplicate records.

---

## Step 3: Find Your Project URL & Publishable Key
1. In the left sidebar, open **Project Settings** (gear icon) → **API** (or **API Keys** / **Data API**).
2. Copy:
   - **Project URL** (looks like `https://your-project-ref.supabase.co`)
   - **Publishable key** (safe for client-side use; do **not** use `service_role` or secret keys in frontend or backend user-scoped requests).

---

## Step 4: Configure Authentication & Redirect URLs
1. Open **Authentication** → **Providers**:
   - Ensure **Email** provider is enabled (with email confirmation enabled for production or as desired).
   - *(Optional)* Enable **Google** provider later if you add Google OAuth credentials.
2. Open **Authentication** → **URL Configuration**:
   - Set **Site URL** to `http://localhost:5173`
   - Add **Redirect URLs**:
     - `http://localhost:5173/**`
     - `http://localhost:5173/auth`
     - `http://localhost:5173/reset-password`

---

## Step 5: Configure Local Environment Files

Create `frontend/.env.local` (copy from `frontend/.env.example`):
```ini
VITE_API_BASE_URL=http://127.0.0.1:5000
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Create `backend/.env` (copy from `backend/.env.example`):
```ini
FLASK_ENV=development
FLASK_DEBUG=1
PORT=5000
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
RATELIMIT_STORAGE_URI=memory://
MAX_CONTENT_LENGTH=1048576
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
SUPABASE_JWT_AUDIENCE=authenticated
```

*(Note: RAAHI verifies modern asymmetric Supabase JWTs automatically via `SUPABASE_URL/auth/v1/.well-known/jwks.json`. You do not need to enter a secret key unless your project uses legacy HS256 signing.)*

---

## Step 6: Verify Connectivity
1. In Supabase **Table Editor**, confirm `campuses` has `1` row, `locations` has `28` rows, and `graph_edges` has `47` rows.
2. Start the Flask backend and verify `GET http://127.0.0.1:5000/api/health` returns `200 OK`.
3. Sign up a test user via the frontend or Supabase Auth, and verify `GET http://127.0.0.1:5000/api/profile` with `Authorization: Bearer <access_token>` returns your profile.
