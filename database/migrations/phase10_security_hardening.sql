-- RAAHI Phase 10: Non-Destructive PostgreSQL Security Hardening Migration
-- Revokes direct PostgREST RPC execution on internal trigger functions while
-- preserving all tables, records, triggers, and RLS policies.

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
