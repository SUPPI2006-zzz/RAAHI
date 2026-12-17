-- RAAHI — Intelligent Campus Navigation System
-- Phase 5: PostgreSQL Database Schema for Supabase
-- Execute this file FIRST in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. User Profiles (linked 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'visitor', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Campuses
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

-- 3. Campus Locations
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

-- 4. Graph Nodes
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

-- 5. Graph Edges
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

-- 6. Blocked Paths (Admin-managed closures)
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

-- 7. Personal Favourite Locations
CREATE TABLE IF NOT EXISTS public.favourite_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  location_id TEXT NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_favourite_user_location UNIQUE (user_id, location_id)
);

-- 8. Personal Saved Routes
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

-- 9. Route History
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

-- 10. User Preferences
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

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_locations_campus_category ON public.locations (campus_id, category);
CREATE INDEX IF NOT EXISTS idx_graph_edges_campus ON public.graph_edges (campus_id);
CREATE INDEX IF NOT EXISTS idx_blocked_paths_active ON public.blocked_paths (campus_id, is_active);
CREATE INDEX IF NOT EXISTS idx_favourites_user ON public.favourite_locations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_routes_user ON public.saved_routes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_route_history_user ON public.route_history (user_id, created_at DESC);

-- Updated_at triggers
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

-- Automatically provision profile + default preferences on new user signup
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
