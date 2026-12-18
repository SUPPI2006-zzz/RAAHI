-- ============================================================================
-- RAAHI — Intelligent Campus Navigation System
-- Unified Idempotent Supabase Setup Script (Schema + RLS + Grants + Seed)
--
-- Safe to run in Supabase SQL Editor on a fresh project or re-run idempotently.
-- Designed for projects with:
--   - Data API: Enabled
--   - Automatic API access for new tables: Disabled (explicit GRANTs below)
--   - Automatic Row Level Security: Enabled
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. TABLES (10 CORE TABLES IN DEPENDENCY ORDER)
-- ----------------------------------------------------------------------------

-- 2.1 User Profiles (linked 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'visitor', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.2 Campuses
CREATE TABLE IF NOT EXISTS public.campuses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  dataset_type TEXT NOT NULL DEFAULT 'demonstration',
  coordinate_system TEXT NOT NULL DEFAULT 'local_meters_2d',
  disclaimer TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.3 Campus Locations
CREATE TABLE IF NOT EXISTS public.locations (
  id TEXT PRIMARY KEY,
  campus_id TEXT NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  coord_x DOUBLE PRECISION NOT NULL,
  coord_y DOUBLE PRECISION NOT NULL,
  building_id TEXT,
  accessible BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  node_type TEXT NOT NULL DEFAULT 'building' CHECK (node_type IN ('building', 'intersection')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.4 Graph Nodes
CREATE TABLE IF NOT EXISTS public.graph_nodes (
  id TEXT PRIMARY KEY,
  campus_id TEXT NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  location_id TEXT UNIQUE REFERENCES public.locations(id) ON DELETE CASCADE,
  coord_x DOUBLE PRECISION NOT NULL,
  coord_y DOUBLE PRECISION NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.5 Graph Edges
CREATE TABLE IF NOT EXISTS public.graph_edges (
  id TEXT PRIMARY KEY,
  campus_id TEXT NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  source_node_id TEXT NOT NULL REFERENCES public.graph_nodes(id) ON DELETE CASCADE,
  destination_node_id TEXT NOT NULL REFERENCES public.graph_nodes(id) ON DELETE CASCADE,
  distance_meters DOUBLE PRECISION NOT NULL CHECK (distance_meters >= 0),
  pathway_type TEXT NOT NULL DEFAULT 'walkway',
  bidirectional BOOLEAN NOT NULL DEFAULT TRUE,
  blocked BOOLEAN NOT NULL DEFAULT FALSE,
  accessible BOOLEAN,
  waypoints JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.6 Blocked Paths (Admin-managed closures)
CREATE TABLE IF NOT EXISTS public.blocked_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campus_id TEXT NOT NULL REFERENCES public.campuses(id) ON DELETE CASCADE,
  edge_id TEXT NOT NULL REFERENCES public.graph_edges(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  reported_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.7 Personal Favourite Locations
CREATE TABLE IF NOT EXISTS public.favourite_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  location_id TEXT NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_favourite_user_location UNIQUE (user_id, location_id)
);

-- 2.8 Personal Saved Routes
CREATE TABLE IF NOT EXISTS public.saved_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  source_location_id TEXT NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  destination_location_id TEXT NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  accessible_only BOOLEAN NOT NULL DEFAULT FALSE,
  algorithm TEXT NOT NULL DEFAULT 'Dijkstra',
  distance_meters DOUBLE PRECISION NOT NULL CHECK (distance_meters >= 0),
  estimated_time_seconds DOUBLE PRECISION NOT NULL CHECK (estimated_time_seconds >= 0),
  path_node_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_saved_route_user_pair UNIQUE (user_id, source_location_id, destination_location_id, accessible_only)
);

-- 2.9 Route History
CREATE TABLE IF NOT EXISTS public.route_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_location_id TEXT NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  destination_location_id TEXT NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  algorithm TEXT NOT NULL DEFAULT 'Dijkstra',
  accessible_only BOOLEAN NOT NULL DEFAULT FALSE,
  distance_meters DOUBLE PRECISION NOT NULL CHECK (distance_meters >= 0),
  estimated_time_seconds DOUBLE PRECISION NOT NULL CHECK (estimated_time_seconds >= 0),
  path_node_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.10 User Preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light', 'system')),
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  walking_speed_mps DOUBLE PRECISION NOT NULL DEFAULT 1.4 CHECK (walking_speed_mps >= 0.2 AND walking_speed_mps <= 5.0),
  accessible_only BOOLEAN NOT NULL DEFAULT FALSE,
  default_start_location_id TEXT REFERENCES public.locations(id) ON DELETE SET NULL,
  preferred_route_type TEXT NOT NULL DEFAULT 'shortest' CHECK (preferred_route_type IN ('shortest', 'accessible', 'minimum_hops')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. INDEXES
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_locations_campus_category ON public.locations (campus_id, category);
CREATE INDEX IF NOT EXISTS idx_graph_edges_campus ON public.graph_edges (campus_id);
CREATE INDEX IF NOT EXISTS idx_blocked_paths_active ON public.blocked_paths (campus_id, is_active);
CREATE INDEX IF NOT EXISTS idx_favourites_user ON public.favourite_locations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_routes_user ON public.saved_routes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_route_history_user ON public.route_history (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. TRIGGERS & USER PROVISIONING
-- ----------------------------------------------------------------------------

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_campuses_updated_at ON public.campuses;
CREATE TRIGGER trg_campuses_updated_at BEFORE UPDATE ON public.campuses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_locations_updated_at ON public.locations;
CREATE TRIGGER trg_locations_updated_at BEFORE UPDATE ON public.locations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_graph_nodes_updated_at ON public.graph_nodes;
CREATE TRIGGER trg_graph_nodes_updated_at BEFORE UPDATE ON public.graph_nodes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_graph_edges_updated_at ON public.graph_edges;
CREATE TRIGGER trg_graph_edges_updated_at BEFORE UPDATE ON public.graph_edges FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_blocked_paths_updated_at ON public.blocked_paths;
CREATE TRIGGER trg_blocked_paths_updated_at BEFORE UPDATE ON public.blocked_paths FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'student'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 5. ADMIN ROLE CHECK & ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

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

-- 5.1 Profiles: users read/insert/update own profile only; role escalation blocked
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

-- 5.2 Public campus navigation data: read-only for all, write for admins only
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

-- 5.3 Personal user tables: strict auth.uid() ownership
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

-- ----------------------------------------------------------------------------
-- 6. EXPLICIT MINIMUM-REQUIRED POSTGRESQL GRANTS (Data API Exposure)
-- ----------------------------------------------------------------------------
-- Required because "Automatic API access for new tables" is Disabled.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Reset any implicit privileges on all 10 tables before applying minimum grants
REVOKE ALL ON TABLE
  public.profiles,
  public.campuses,
  public.locations,
  public.graph_nodes,
  public.graph_edges,
  public.blocked_paths,
  public.favourite_locations,
  public.saved_routes,
  public.route_history,
  public.user_preferences
FROM PUBLIC, anon, authenticated;

-- Public campus tables: read-only for anon; read + admin-gated writes for authenticated
GRANT SELECT ON TABLE
  public.campuses,
  public.locations,
  public.graph_nodes,
  public.graph_edges,
  public.blocked_paths
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.campuses,
  public.locations,
  public.graph_nodes,
  public.graph_edges,
  public.blocked_paths
TO authenticated;

-- Profiles: authenticated users can read/insert/update own profile (RLS prevents role escalation)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- Personal tables: authenticated users only (RLS enforces auth.uid() = user_id)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.favourite_locations,
  public.saved_routes,
  public.route_history,
  public.user_preferences
TO authenticated;

-- Restrict helper function execution to authenticated role only
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Trigger functions should never be directly callable via PostgREST RPC
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. DEMONSTRATION CAMPUS SEED DATA (28 NODES, 47 EDGES — IDEMPOTENT)
-- ----------------------------------------------------------------------------

INSERT INTO public.campuses (id, name, dataset_type, coordinate_system, disclaimer, is_active)
VALUES ('demo_campus', 'RAAHI Demonstration Campus (Fictional Local Grid)', 'demonstration', 'local_meters_2d', 'Explicitly fictional demonstration campus dataset using local metric coordinates. Does not represent KLE Institute of Technology or any real-world campus.', TRUE)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, dataset_type = EXCLUDED.dataset_type, coordinate_system = EXCLUDED.coordinate_system, disclaimer = EXCLUDED.disclaimer, is_active = EXCLUDED.is_active;

INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('bus_stop', 'demo_campus', 'Bus Stop', 'transit', 'Campus shuttle and city transit drop-off bay outside the main entrance.', 40.0, 220.0, 'EXT-BUS', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('main_gate', 'demo_campus', 'Main Gate', 'entrance', 'Primary pedestrian and vehicle entry checkpoint.', 90.0, 220.0, 'GATE-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('parking_area', 'demo_campus', 'Parking Area', 'parking', 'Two-wheeler and four-wheeler campus parking zone.', 110.0, 130.0, 'PKG-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('jct_plaza', 'demo_campus', 'Central Plaza Junction', 'intersection', 'Main pedestrian roundabout connecting gate, admin, and cafeteria.', 180.0, 220.0, NULL, TRUE, TRUE, 'intersection') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('admin_block', 'demo_campus', 'Administration Block', 'administration', 'Registrar, admissions, principal office, and student records.', 200.0, 300.0, 'ADM-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('exam_block', 'demo_campus', 'Examination Block', 'administration', 'Controller of examinations and assessment halls.', 260.0, 350.0, 'EXM-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('auditorium', 'demo_campus', 'Auditorium', 'events', 'Main 800-seat convocation and cultural auditorium.', 140.0, 350.0, 'AUD-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('seminar_hall', 'demo_campus', 'Seminar Hall', 'events', 'Air-conditioned lecture and symposium hall.', 210.0, 380.0, 'SEM-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('cafeteria', 'demo_campus', 'Cafeteria', 'dining', 'Central student dining hall and coffee counter.', 190.0, 140.0, 'CAF-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('stationery_store', 'demo_campus', 'Stationery Store', 'services', 'Printing, binding, and academic stationery counter.', 250.0, 110.0, 'STN-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('garden', 'demo_campus', 'Garden', 'recreation', 'Shaded botanical courtyard with benches.', 260.0, 210.0, 'GRD-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('central_library', 'demo_campus', 'Central Library', 'academic', 'Three-story reference library, digital archives, and reading rooms.', 300.0, 270.0, 'LIB-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('jct_academic', 'demo_campus', 'Academic Quad Junction', 'intersection', 'Pedestrian crossroads serving engineering departments.', 350.0, 220.0, NULL, TRUE, TRUE, 'intersection') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('cse_dept', 'demo_campus', 'CSE Department', 'academic', 'Department of Computer Science and Engineering.', 380.0, 310.0, 'CSE-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('aids_dept', 'demo_campus', 'AI and Data Science Department', 'academic', 'Department of Artificial Intelligence and Data Science.', 450.0, 310.0, 'AIDS-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('computer_lab', 'demo_campus', 'Computer Laboratory', 'laboratory', 'High-performance computing and systems laboratory wing.', 415.0, 250.0, 'LAB-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('ece_dept', 'demo_campus', 'ECE Department', 'academic', 'Department of Electronics and Communication Engineering.', 420.0, 170.0, 'ECE-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('mech_dept', 'demo_campus', 'Mechanical Department', 'academic', 'Department of Mechanical Engineering.', 340.0, 130.0, 'MECH-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('workshop', 'demo_campus', 'Workshop', 'laboratory', 'Machine shop, carpentry, and fabrication workshop.', 370.0, 70.0, 'WRK-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('civil_dept', 'demo_campus', 'Civil Department', 'academic', 'Department of Civil Engineering and structural testing lab.', 450.0, 100.0, 'CIV-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('medical_room', 'demo_campus', 'Medical Room', 'health', 'Campus first-aid clinic and nurse station.', 280.0, 150.0, 'MED-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('student_activity_centre', 'demo_campus', 'Student Activity Centre', 'recreation', 'Clubs, indoor games, and student council offices.', 330.0, 380.0, 'SAC-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('jct_sports', 'demo_campus', 'Sports Promenade Junction', 'intersection', 'Walkway junction leading to outdoor athletics and courts.', 490.0, 220.0, NULL, TRUE, TRUE, 'intersection') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('basketball_court', 'demo_campus', 'Basketball Court', 'sports', 'Outdoor floodlit basketball court.', 530.0, 170.0, 'BB-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('sports_ground', 'demo_campus', 'Sports Ground', 'sports', '400m athletics track and football/cricket field.', 560.0, 240.0, 'SPT-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('jct_hostel', 'demo_campus', 'Hostel Gate Junction', 'intersection', 'Residential zone walkway junction.', 500.0, 340.0, NULL, TRUE, TRUE, 'intersection') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('boys_hostel', 'demo_campus', 'Boys Hostel', 'residential', 'Men''s residential hall and mess.', 560.0, 340.0, 'BH-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;
INSERT INTO public.locations (id, campus_id, name, category, description, coord_x, coord_y, building_id, accessible, active, node_type) VALUES ('girls_hostel', 'demo_campus', 'Girls Hostel', 'residential', 'Women''s residential hall and mess.', 490.0, 400.0, 'GH-01', TRUE, TRUE, 'building') ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, description = EXCLUDED.description, coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, building_id = EXCLUDED.building_id, accessible = EXCLUDED.accessible, active = EXCLUDED.active, node_type = EXCLUDED.node_type;

INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('bus_stop', 'demo_campus', 'bus_stop', 40.0, 220.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('main_gate', 'demo_campus', 'main_gate', 90.0, 220.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('parking_area', 'demo_campus', 'parking_area', 110.0, 130.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('jct_plaza', 'demo_campus', 'jct_plaza', 180.0, 220.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('admin_block', 'demo_campus', 'admin_block', 200.0, 300.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('exam_block', 'demo_campus', 'exam_block', 260.0, 350.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('auditorium', 'demo_campus', 'auditorium', 140.0, 350.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('seminar_hall', 'demo_campus', 'seminar_hall', 210.0, 380.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('cafeteria', 'demo_campus', 'cafeteria', 190.0, 140.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('stationery_store', 'demo_campus', 'stationery_store', 250.0, 110.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('garden', 'demo_campus', 'garden', 260.0, 210.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('central_library', 'demo_campus', 'central_library', 300.0, 270.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('jct_academic', 'demo_campus', 'jct_academic', 350.0, 220.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('cse_dept', 'demo_campus', 'cse_dept', 380.0, 310.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('aids_dept', 'demo_campus', 'aids_dept', 450.0, 310.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('computer_lab', 'demo_campus', 'computer_lab', 415.0, 250.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('ece_dept', 'demo_campus', 'ece_dept', 420.0, 170.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('mech_dept', 'demo_campus', 'mech_dept', 340.0, 130.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('workshop', 'demo_campus', 'workshop', 370.0, 70.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('civil_dept', 'demo_campus', 'civil_dept', 450.0, 100.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('medical_room', 'demo_campus', 'medical_room', 280.0, 150.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('student_activity_centre', 'demo_campus', 'student_activity_centre', 330.0, 380.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('jct_sports', 'demo_campus', 'jct_sports', 490.0, 220.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('basketball_court', 'demo_campus', 'basketball_court', 530.0, 170.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('sports_ground', 'demo_campus', 'sports_ground', 560.0, 240.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('jct_hostel', 'demo_campus', 'jct_hostel', 500.0, 340.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('boys_hostel', 'demo_campus', 'boys_hostel', 560.0, 340.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;
INSERT INTO public.graph_nodes (id, campus_id, location_id, coord_x, coord_y, active) VALUES ('girls_hostel', 'demo_campus', 'girls_hostel', 490.0, 400.0, TRUE) ON CONFLICT (id) DO UPDATE SET coord_x = EXCLUDED.coord_x, coord_y = EXCLUDED.coord_y, active = EXCLUDED.active;

INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e01', 'demo_campus', 'bus_stop', 'main_gate', 50.0, 'walkway', TRUE, FALSE, TRUE, '[[40.0, 220.0], [90.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e02', 'demo_campus', 'main_gate', 'jct_plaza', 90.0, 'walkway', TRUE, FALSE, TRUE, '[[90.0, 220.0], [135.0, 220.0], [180.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e03', 'demo_campus', 'main_gate', 'parking_area', 95.0, 'walkway', TRUE, FALSE, TRUE, '[[90.0, 220.0], [90.0, 165.0], [110.0, 130.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e04', 'demo_campus', 'parking_area', 'jct_plaza', 115.0, 'walkway', FALSE, FALSE, TRUE, '[[110.0, 130.0], [150.0, 175.0], [180.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e05', 'demo_campus', 'parking_area', 'cafeteria', 82.0, 'walkway', TRUE, FALSE, TRUE, '[[110.0, 130.0], [150.0, 135.0], [190.0, 140.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e06', 'demo_campus', 'jct_plaza', 'cafeteria', 82.0, 'covered_corridor', TRUE, FALSE, TRUE, '[[180.0, 220.0], [185.0, 180.0], [190.0, 140.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e07', 'demo_campus', 'jct_plaza', 'admin_block', 85.0, 'covered_corridor', TRUE, FALSE, TRUE, '[[180.0, 220.0], [190.0, 260.0], [200.0, 300.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e08', 'demo_campus', 'main_gate', 'auditorium', 145.0, 'walkway', TRUE, FALSE, TRUE, '[[90.0, 220.0], [105.0, 290.0], [140.0, 350.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e09', 'demo_campus', 'auditorium', 'admin_block', 80.0, 'walkway', TRUE, FALSE, TRUE, '[[140.0, 350.0], [170.0, 325.0], [200.0, 300.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e10', 'demo_campus', 'auditorium', 'seminar_hall', 76.0, 'covered_corridor', TRUE, FALSE, TRUE, '[[140.0, 350.0], [175.0, 365.0], [210.0, 380.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e11', 'demo_campus', 'admin_block', 'seminar_hall', 82.0, 'stairs', TRUE, FALSE, FALSE, '[[200.0, 300.0], [205.0, 340.0], [210.0, 380.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e12', 'demo_campus', 'admin_block', 'exam_block', 78.0, 'ramp', TRUE, FALSE, TRUE, '[[200.0, 300.0], [230.0, 325.0], [260.0, 350.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e13', 'demo_campus', 'seminar_hall', 'exam_block', 60.0, 'walkway', TRUE, FALSE, TRUE, '[[210.0, 380.0], [235.0, 365.0], [260.0, 350.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e14', 'demo_campus', 'jct_plaza', 'garden', 82.0, 'walkway', TRUE, FALSE, TRUE, '[[180.0, 220.0], [220.0, 215.0], [260.0, 210.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e15', 'demo_campus', 'cafeteria', 'stationery_store', 68.0, 'walkway', TRUE, FALSE, TRUE, '[[190.0, 140.0], [220.0, 125.0], [250.0, 110.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e16', 'demo_campus', 'cafeteria', 'medical_room', 92.0, 'walkway', TRUE, FALSE, TRUE, '[[190.0, 140.0], [235.0, 145.0], [280.0, 150.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e17', 'demo_campus', 'stationery_store', 'medical_room', 52.0, 'walkway', TRUE, FALSE, TRUE, '[[250.0, 110.0], [265.0, 130.0], [280.0, 150.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e18', 'demo_campus', 'garden', 'medical_room', 64.0, 'walkway', TRUE, FALSE, TRUE, '[[260.0, 210.0], [270.0, 180.0], [280.0, 150.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e19', 'demo_campus', 'garden', 'central_library', 72.0, 'walkway', TRUE, FALSE, TRUE, '[[260.0, 210.0], [280.0, 240.0], [300.0, 270.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e20', 'demo_campus', 'admin_block', 'central_library', 105.0, 'walkway', TRUE, FALSE, TRUE, '[[200.0, 300.0], [250.0, 285.0], [300.0, 270.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e21', 'demo_campus', 'exam_block', 'student_activity_centre', 76.0, 'walkway', TRUE, FALSE, TRUE, '[[260.0, 350.0], [295.0, 365.0], [330.0, 380.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e22', 'demo_campus', 'central_library', 'jct_academic', 72.0, 'walkway', TRUE, FALSE, TRUE, '[[300.0, 270.0], [325.0, 245.0], [350.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e23', 'demo_campus', 'garden', 'jct_academic', 92.0, 'walkway', TRUE, FALSE, TRUE, '[[260.0, 210.0], [305.0, 215.0], [350.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e24', 'demo_campus', 'central_library', 'cse_dept', 90.0, 'stairs', TRUE, FALSE, FALSE, '[[300.0, 270.0], [340.0, 290.0], [380.0, 310.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e25', 'demo_campus', 'jct_academic', 'cse_dept', 96.0, 'ramp', TRUE, FALSE, TRUE, '[[350.0, 220.0], [365.0, 265.0], [380.0, 310.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e26', 'demo_campus', 'cse_dept', 'student_activity_centre', 86.0, 'walkway', TRUE, FALSE, TRUE, '[[380.0, 310.0], [355.0, 345.0], [330.0, 380.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e27', 'demo_campus', 'cse_dept', 'aids_dept', 70.0, 'covered_corridor', TRUE, FALSE, TRUE, '[[380.0, 310.0], [415.0, 310.0], [450.0, 310.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e28', 'demo_campus', 'cse_dept', 'computer_lab', 70.0, 'covered_corridor', TRUE, FALSE, TRUE, '[[380.0, 310.0], [398.0, 280.0], [415.0, 250.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e29', 'demo_campus', 'jct_academic', 'computer_lab', 72.0, 'walkway', TRUE, FALSE, TRUE, '[[350.0, 220.0], [382.0, 235.0], [415.0, 250.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e30', 'demo_campus', 'computer_lab', 'aids_dept', 70.0, 'walkway', TRUE, FALSE, TRUE, '[[415.0, 250.0], [432.0, 280.0], [450.0, 310.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e31', 'demo_campus', 'jct_academic', 'ece_dept', 86.0, 'walkway', TRUE, FALSE, TRUE, '[[350.0, 220.0], [385.0, 195.0], [420.0, 170.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e32', 'demo_campus', 'computer_lab', 'ece_dept', 80.0, 'walkway', FALSE, FALSE, TRUE, '[[415.0, 250.0], [418.0, 210.0], [420.0, 170.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e33', 'demo_campus', 'jct_academic', 'mech_dept', 92.0, 'walkway', TRUE, FALSE, TRUE, '[[350.0, 220.0], [345.0, 175.0], [340.0, 130.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e34', 'demo_campus', 'medical_room', 'mech_dept', 64.0, 'walkway', TRUE, FALSE, TRUE, '[[280.0, 150.0], [310.0, 140.0], [340.0, 130.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e35', 'demo_campus', 'mech_dept', 'workshop', 68.0, 'walkway', TRUE, FALSE, TRUE, '[[340.0, 130.0], [355.0, 100.0], [370.0, 70.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e36', 'demo_campus', 'workshop', 'civil_dept', 86.0, 'walkway', TRUE, FALSE, TRUE, '[[370.0, 70.0], [410.0, 85.0], [450.0, 100.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e37', 'demo_campus', 'ece_dept', 'civil_dept', 76.0, 'walkway', TRUE, FALSE, TRUE, '[[420.0, 170.0], [435.0, 135.0], [450.0, 100.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e38', 'demo_campus', 'ece_dept', 'jct_sports', 86.0, 'walkway', TRUE, FALSE, TRUE, '[[420.0, 170.0], [455.0, 195.0], [490.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e39', 'demo_campus', 'aids_dept', 'jct_sports', 98.0, 'walkway', TRUE, FALSE, TRUE, '[[450.0, 310.0], [470.0, 265.0], [490.0, 220.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e40', 'demo_campus', 'jct_sports', 'basketball_court', 64.0, 'walkway', TRUE, FALSE, TRUE, '[[490.0, 220.0], [510.0, 195.0], [530.0, 170.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e41', 'demo_campus', 'jct_sports', 'sports_ground', 74.0, 'walkway', TRUE, FALSE, TRUE, '[[490.0, 220.0], [525.0, 230.0], [560.0, 240.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e42', 'demo_campus', 'basketball_court', 'sports_ground', 78.0, 'inaccessible_shortcut', TRUE, FALSE, NULL, '[[530.0, 170.0], [545.0, 205.0], [560.0, 240.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e43', 'demo_campus', 'aids_dept', 'jct_hostel', 58.0, 'walkway', TRUE, FALSE, TRUE, '[[450.0, 310.0], [475.0, 325.0], [500.0, 340.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e44', 'demo_campus', 'jct_sports', 'jct_hostel', 122.0, 'walkway', TRUE, FALSE, TRUE, '[[490.0, 220.0], [495.0, 280.0], [500.0, 340.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e45', 'demo_campus', 'jct_hostel', 'boys_hostel', 60.0, 'walkway', TRUE, FALSE, TRUE, '[[500.0, 340.0], [530.0, 340.0], [560.0, 340.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e46', 'demo_campus', 'jct_hostel', 'girls_hostel', 62.0, 'walkway', TRUE, FALSE, TRUE, '[[500.0, 340.0], [495.0, 370.0], [490.0, 400.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
INSERT INTO public.graph_edges (id, campus_id, source_node_id, destination_node_id, distance_meters, pathway_type, bidirectional, blocked, accessible, waypoints) VALUES ('e47', 'demo_campus', 'student_activity_centre', 'girls_hostel', 165.0, 'walkway', TRUE, FALSE, TRUE, '[[330.0, 380.0], [410.0, 390.0], [490.0, 400.0]]'::jsonb) ON CONFLICT (id) DO UPDATE SET source_node_id = EXCLUDED.source_node_id, destination_node_id = EXCLUDED.destination_node_id, distance_meters = EXCLUDED.distance_meters, pathway_type = EXCLUDED.pathway_type, bidirectional = EXCLUDED.bidirectional, blocked = EXCLUDED.blocked, accessible = EXCLUDED.accessible, waypoints = EXCLUDED.waypoints;
