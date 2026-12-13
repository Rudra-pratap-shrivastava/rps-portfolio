-- ==============================================================================
-- RUDRA PRATAP SHRIVASTAVA PORTFOLIO — DEDICATED SUPABASE SCHEMA & RLS
-- Target Project Name: rudra-portfolio (DO NOT run on older unrelated projects)
-- Matches live hardened schema on ovbltlsopylslenvxrhp.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------------------------
-- 1. SINGLETON ADMIN TABLE & HARDENED AUTHORIZATION FUNCTIONS
-- Enforces at most ONE designated administrator user UUID in the database.
-- Internal SECURITY DEFINER helper lives in unexposed private schema.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.portfolio_admins (
  singleton_key BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton_key = TRUE),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.portfolio_admins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin can verify own identity" ON public.portfolio_admins;
CREATE POLICY "Admin can verify own identity"
  ON public.portfolio_admins
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_portfolio_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.portfolio_admins
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION private.is_portfolio_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_portfolio_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.check_is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT COALESCE((SELECT auth.uid()) IS NOT NULL, FALSE)
    AND EXISTS (
      SELECT 1
      FROM public.portfolio_admins
      WHERE user_id = (SELECT auth.uid())
    );
$$;

REVOKE ALL ON FUNCTION public.check_is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_is_admin() TO authenticated;

-- ------------------------------------------------------------------------------
-- 2. SHARED UPDATED_AT TRIGGER FUNCTION
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. PROJECTS TABLE (PART 5, PART 12 & EV3 EXTENDED SPECS)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 160),
  short_description TEXT NOT NULL CHECK (char_length(trim(short_description)) >= 8),
  detailed_description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Software Engineering',
  thumbnail_path TEXT NOT NULL DEFAULT '',
  gallery_paths TEXT[] NOT NULL DEFAULT '{}',
  technology_stack TEXT[] NOT NULL DEFAULT '{}',
  tools_used TEXT[] NOT NULL DEFAULT '{}',
  features TEXT[] NOT NULL DEFAULT '{}',
  role TEXT NOT NULL DEFAULT '',
  highlights TEXT[] NOT NULL DEFAULT '{}',
  hardware_specs TEXT[] NOT NULL DEFAULT '{}',
  software_specs TEXT[] NOT NULL DEFAULT '{}',
  challenges TEXT[] NOT NULL DEFAULT '{}',
  github_url TEXT NOT NULL DEFAULT '',
  source_code_url TEXT NOT NULL DEFAULT '',
  live_demo_url TEXT NOT NULL DEFAULT '',
  documentation_url TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL DEFAULT '',
  external_references JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'completed')),
  is_placeholder_entry BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read projects" ON public.projects;
CREATE POLICY "Public can read projects"
  ON public.projects FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can insert projects" ON public.projects;
CREATE POLICY "Admin can insert projects"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update projects" ON public.projects;
CREATE POLICY "Admin can update projects"
  ON public.projects FOR UPDATE TO authenticated
  USING (private.is_portfolio_admin())
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete projects" ON public.projects;
CREATE POLICY "Admin can delete projects"
  ON public.projects FOR DELETE TO authenticated
  USING (private.is_portfolio_admin());

-- ------------------------------------------------------------------------------
-- 4. TECHNOLOGY CATEGORIES & TECHNOLOGIES (PART 6 & PART 12)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.technology_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'Terminal',
  accent TEXT NOT NULL DEFAULT 'lime',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_tech_categories_updated_at ON public.technology_categories;
CREATE TRIGGER trg_tech_categories_updated_at
  BEFORE UPDATE ON public.technology_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.technology_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read technology categories" ON public.technology_categories;
CREATE POLICY "Public can read technology categories"
  ON public.technology_categories FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can insert technology categories" ON public.technology_categories;
CREATE POLICY "Admin can insert technology categories"
  ON public.technology_categories FOR INSERT TO authenticated
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update technology categories" ON public.technology_categories;
CREATE POLICY "Admin can update technology categories"
  ON public.technology_categories FOR UPDATE TO authenticated
  USING (private.is_portfolio_admin())
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete technology categories" ON public.technology_categories;
CREATE POLICY "Admin can delete technology categories"
  ON public.technology_categories FOR DELETE TO authenticated
  USING (private.is_portfolio_admin());

CREATE TABLE IF NOT EXISTS public.technologies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.technology_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  icon TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_technologies_category_id
  ON public.technologies (category_id);

DROP TRIGGER IF EXISTS trg_technologies_updated_at ON public.technologies;
CREATE TRIGGER trg_technologies_updated_at
  BEFORE UPDATE ON public.technologies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.technologies ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read technologies" ON public.technologies;
CREATE POLICY "Public can read technologies"
  ON public.technologies FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can insert technologies" ON public.technologies;
CREATE POLICY "Admin can insert technologies"
  ON public.technologies FOR INSERT TO authenticated
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update technologies" ON public.technologies;
CREATE POLICY "Admin can update technologies"
  ON public.technologies FOR UPDATE TO authenticated
  USING (private.is_portfolio_admin())
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete technologies" ON public.technologies;
CREATE POLICY "Admin can delete technologies"
  ON public.technologies FOR DELETE TO authenticated
  USING (private.is_portfolio_admin());

-- ------------------------------------------------------------------------------
-- 5. CURRENT LEARNING GOALS (PART 7 & PART 12)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_learning_goals_updated_at ON public.learning_goals;
CREATE TRIGGER trg_learning_goals_updated_at
  BEFORE UPDATE ON public.learning_goals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.learning_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read learning goals" ON public.learning_goals;
CREATE POLICY "Public can read learning goals"
  ON public.learning_goals FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Admin can insert learning goals" ON public.learning_goals;
CREATE POLICY "Admin can insert learning goals"
  ON public.learning_goals FOR INSERT TO authenticated
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update learning goals" ON public.learning_goals;
CREATE POLICY "Admin can update learning goals"
  ON public.learning_goals FOR UPDATE TO authenticated
  USING (private.is_portfolio_admin())
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete learning goals" ON public.learning_goals;
CREATE POLICY "Admin can delete learning goals"
  ON public.learning_goals FOR DELETE TO authenticated
  USING (private.is_portfolio_admin());

-- ------------------------------------------------------------------------------
-- 6. RESUME METADATA (PART 4 & PART 12)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resume_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0 AND file_size_bytes <= 10485760),
  mime_type TEXT NOT NULL DEFAULT 'application/pdf' CHECK (mime_type = 'application/pdf'),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_resume_single_active
  ON public.resume_metadata (is_active)
  WHERE is_active = TRUE;

ALTER TABLE public.resume_metadata ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anon can read active resume metadata" ON public.resume_metadata;
CREATE POLICY "Anon can read active resume metadata"
  ON public.resume_metadata FOR SELECT TO anon
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Authenticated can read resume metadata" ON public.resume_metadata;
CREATE POLICY "Authenticated can read resume metadata"
  ON public.resume_metadata FOR SELECT TO authenticated
  USING (is_active = TRUE OR private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can insert resume metadata" ON public.resume_metadata;
CREATE POLICY "Admin can insert resume metadata"
  ON public.resume_metadata FOR INSERT TO authenticated
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can update resume metadata" ON public.resume_metadata;
CREATE POLICY "Admin can update resume metadata"
  ON public.resume_metadata FOR UPDATE TO authenticated
  USING (private.is_portfolio_admin())
  WITH CHECK (private.is_portfolio_admin());

DROP POLICY IF EXISTS "Admin can delete resume metadata" ON public.resume_metadata;
CREATE POLICY "Admin can delete resume metadata"
  ON public.resume_metadata FOR DELETE TO authenticated
  USING (private.is_portfolio_admin());

-- ------------------------------------------------------------------------------
-- 7. SUPABASE STORAGE BUCKETS & POLICIES (PDF RESUME + PROJECT MEDIA)
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('portfolio-resume', 'portfolio-resume', TRUE, 10485760, ARRAY['application/pdf']),
  ('portfolio-media', 'portfolio-media', TRUE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read portfolio storage" ON storage.objects;
CREATE POLICY "Public read portfolio storage"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('portfolio-resume', 'portfolio-media'));

DROP POLICY IF EXISTS "Admin upload portfolio storage" ON storage.objects;
CREATE POLICY "Admin upload portfolio storage"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('portfolio-resume', 'portfolio-media')
    AND private.is_portfolio_admin()
  );

DROP POLICY IF EXISTS "Admin update portfolio storage" ON storage.objects;
CREATE POLICY "Admin update portfolio storage"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('portfolio-resume', 'portfolio-media')
    AND private.is_portfolio_admin()
  )
  WITH CHECK (
    bucket_id IN ('portfolio-resume', 'portfolio-media')
    AND private.is_portfolio_admin()
  );

DROP POLICY IF EXISTS "Admin delete portfolio storage" ON storage.objects;
CREATE POLICY "Admin delete portfolio storage"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('portfolio-resume', 'portfolio-media')
    AND private.is_portfolio_admin()
  );

-- ------------------------------------------------------------------------------
-- 8. TABLE & SCHEMA GRANTS (REQUIRED ALONGSIDE RLS POLICIES)
-- ------------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.projects TO anon, authenticated;
GRANT SELECT ON public.technology_categories TO anon, authenticated;
GRANT SELECT ON public.technologies TO anon, authenticated;
GRANT SELECT ON public.learning_goals TO anon, authenticated;
GRANT SELECT ON public.resume_metadata TO anon, authenticated;

GRANT SELECT ON public.portfolio_admins TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.technology_categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.technologies TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.learning_goals TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.resume_metadata TO authenticated;
