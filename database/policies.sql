-- RAAHI — Intelligent Campus Navigation System
-- Phase 5: Row Level Security (RLS) Policies
-- Execute this file SECOND in the Supabase SQL Editor (after schema.sql).

-- Helper: check whether the authenticated user has admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.graph_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.graph_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourite_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 1. PROFILES: users can read/update own profile; cannot escalate role
-- ============================================================
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own non-admin profile" ON public.profiles;
CREATE POLICY "Users can insert own non-admin profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role IN ('student', 'faculty', 'visitor'));

DROP POLICY IF EXISTS "Users can update own profile without role escalation" ON public.profiles;
CREATE POLICY "Users can update own profile without role escalation"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

-- ============================================================
-- 2. PUBLIC CAMPUS NAVIGATION DATA: read-only for all, write for admins only
-- ============================================================
DROP POLICY IF EXISTS "Public read campuses" ON public.campuses;
CREATE POLICY "Public read campuses"
  ON public.campuses FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admin write campuses" ON public.campuses;
CREATE POLICY "Admin write campuses"
  ON public.campuses FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read locations" ON public.locations;
CREATE POLICY "Public read locations"
  ON public.locations FOR SELECT
  TO anon, authenticated
  USING (active = TRUE);

DROP POLICY IF EXISTS "Admin write locations" ON public.locations;
CREATE POLICY "Admin write locations"
  ON public.locations FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read graph nodes" ON public.graph_nodes;
CREATE POLICY "Public read graph nodes"
  ON public.graph_nodes FOR SELECT
  TO anon, authenticated
  USING (active = TRUE);

DROP POLICY IF EXISTS "Admin write graph nodes" ON public.graph_nodes;
CREATE POLICY "Admin write graph nodes"
  ON public.graph_nodes FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read graph edges" ON public.graph_edges;
CREATE POLICY "Public read graph edges"
  ON public.graph_edges FOR SELECT
  TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin write graph edges" ON public.graph_edges;
CREATE POLICY "Admin write graph edges"
  ON public.graph_edges FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read active blocked paths" ON public.blocked_paths;
CREATE POLICY "Public read active blocked paths"
  ON public.blocked_paths FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Admin manage blocked paths" ON public.blocked_paths;
CREATE POLICY "Admin manage blocked paths"
  ON public.blocked_paths FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================
-- 3. PERSONAL USER TABLES: strict auth.uid() ownership
-- ============================================================
DROP POLICY IF EXISTS "Users manage own favourites" ON public.favourite_locations;
CREATE POLICY "Users manage own favourites"
  ON public.favourite_locations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own saved routes" ON public.saved_routes;
CREATE POLICY "Users manage own saved routes"
  ON public.saved_routes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own route history" ON public.route_history;
CREATE POLICY "Users manage own route history"
  ON public.route_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own preferences" ON public.user_preferences;
CREATE POLICY "Users manage own preferences"
  ON public.user_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
