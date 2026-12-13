-- ==============================================================================
-- REQUIRED POSTGRESQL TABLE & SCHEMA GRANTS (RUN IN SUPABASE SQL EDITOR)
-- Target project: ovbltlsopylslenvxrhp ("rudra-portfolio")
-- Keeps Row Level Security (RLS) strictly enabled while granting minimum
-- PostgreSQL role privileges needed before RLS policies are evaluated.
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public portfolio read-only privileges (RLS still filters resume_metadata to is_active = TRUE for anon)
GRANT SELECT ON public.projects TO anon, authenticated;
GRANT SELECT ON public.technology_categories TO anon, authenticated;
GRANT SELECT ON public.technologies TO anon, authenticated;
GRANT SELECT ON public.learning_goals TO anon, authenticated;
GRANT SELECT ON public.resume_metadata TO anon, authenticated;

-- Admin lookup (RLS restricts rows to auth.uid() = user_id)
GRANT SELECT ON public.portfolio_admins TO authenticated;

-- Admin mutation privileges (RLS restricts INSERT/UPDATE/DELETE to public.is_portfolio_admin())
GRANT INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.technology_categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.technologies TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.learning_goals TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resume_metadata TO authenticated;

GRANT EXECUTE ON FUNCTION public.check_is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_portfolio_admin() TO anon, authenticated;

-- Optional verification check in SQL Editor (should list anon SELECT and authenticated CRUD rows):
-- SELECT grantee, table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public'
--   AND table_name IN ('resume_metadata', 'projects', 'technology_categories', 'technologies', 'learning_goals', 'portfolio_admins')
-- ORDER BY table_name, grantee, privilege_type;
