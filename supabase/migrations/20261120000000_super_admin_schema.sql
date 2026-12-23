-- ====================================================================
-- Super Admin Authentication & Admin Dashboard Schema Migration
-- Migration: 20261120000000_super_admin_schema.sql
-- ====================================================================

-- 1. Extend public.profiles with application-level roles and status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'app_role'
  ) THEN
    ALTER TABLE public.profiles 
      ADD COLUMN app_role TEXT NOT NULL DEFAULT 'user' CHECK (app_role IN ('user', 'super_admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'is_suspended'
  ) THEN
    ALTER TABLE public.profiles 
      ADD COLUMN is_suspended BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'must_change_password'
  ) THEN
    ALTER TABLE public.profiles 
      ADD COLUMN must_change_password BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'suspended_at'
  ) THEN
    ALTER TABLE public.profiles 
      ADD COLUMN suspended_at TIMESTAMPTZ;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'suspension_reason'
  ) THEN
    ALTER TABLE public.profiles 
      ADD COLUMN suspension_reason TEXT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_app_role ON public.profiles(app_role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_suspended ON public.profiles(is_suspended);

-- 2. Helper function to check if a user has active super_admin privileges
CREATE OR REPLACE FUNCTION public.is_super_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = check_user_id 
      AND app_role = 'super_admin' 
      AND is_suspended = false
  );
$$;

-- 3. Prevent privilege escalation: only service_role or active super admins can change app_role or suspension
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  super_admin_count INT;
BEGIN
  -- Always allow internal service role / admin scripts
  IF current_user IN ('postgres', 'service_role') OR current_setting('role', true) = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Normal users cannot alter app_role or suspension flags
  IF NOT public.is_super_admin(auth.uid()) THEN
    IF (NEW.app_role IS DISTINCT FROM OLD.app_role) THEN
      RAISE EXCEPTION 'Unauthorized: only super administrators can alter app_role';
    END IF;
    IF (NEW.is_suspended IS DISTINCT FROM OLD.is_suspended) THEN
      RAISE EXCEPTION 'Unauthorized: only super administrators can alter suspension status';
    END IF;
    -- Users can only clear their own must_change_password flag, not set it
    IF (NEW.must_change_password = true AND OLD.must_change_password = false) THEN
      RAISE EXCEPTION 'Unauthorized: cannot force password change';
    END IF;
  END IF;

  -- Guard against self-demotion if this is the only active super_admin
  IF OLD.app_role = 'super_admin' AND (NEW.app_role != 'super_admin' OR NEW.is_suspended = true) THEN
    SELECT count(*) INTO super_admin_count
    FROM public.profiles
    WHERE app_role = 'super_admin' AND is_suspended = false AND id != OLD.id;
    
    IF super_admin_count = 0 THEN
      RAISE EXCEPTION 'Operation blocked: Cannot demote or suspend the only active Super Administrator in the system.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 4. Admin Audit Logs table
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.admin_audit_logs(actor_id);
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Audit Logs RLS: Super Admins can read, nobody can delete or update
CREATE POLICY "Super Admins can read audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_super_admin(auth.uid()));

CREATE POLICY "System and super admins can insert audit logs"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (
    public.is_super_admin(auth.uid()) OR 
    current_setting('role', true) = 'service_role' OR
    auth.uid() IS NOT NULL
  );

-- 5. Application Settings table
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- App Settings RLS
CREATE POLICY "Authenticated users can read app settings"
  ON public.app_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Super Admins can modify app settings"
  ON public.app_settings FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Insert default app settings
INSERT INTO public.app_settings (key, value, description)
VALUES
  ('allow_registration', 'true'::jsonb, 'Whether new user registrations are permitted'),
  ('maintenance_mode', 'false'::jsonb, 'Whether maintenance mode is active across the application'),
  ('allowed_domains', '[]'::jsonb, 'Restrict registrations to specific email domains (empty = all)'),
  ('max_upload_size_mb', '25'::jsonb, 'Maximum single file upload size in megabytes'),
  ('session_timeout_hours', '72'::jsonb, 'Default session duration in hours')
ON CONFLICT (key) DO NOTHING;

-- 6. Grant Super Admin administrative visibility across application tables
-- Workspaces
DROP POLICY IF EXISTS "Super Admins can manage all workspaces" ON public.workspaces;
CREATE POLICY "Super Admins can manage all workspaces"
  ON public.workspaces FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Workspace Members
DROP POLICY IF EXISTS "Super Admins can manage all workspace members" ON public.workspace_members;
CREATE POLICY "Super Admins can manage all workspace members"
  ON public.workspace_members FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Boards
DROP POLICY IF EXISTS "Super Admins can manage all boards" ON public.boards;
CREATE POLICY "Super Admins can manage all boards"
  ON public.boards FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Board Elements
DROP POLICY IF EXISTS "Super Admins can manage all board elements" ON public.board_elements;
CREATE POLICY "Super Admins can manage all board elements"
  ON public.board_elements FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Board Shares
DROP POLICY IF EXISTS "Super Admins can manage all board shares" ON public.board_shares;
CREATE POLICY "Super Admins can manage all board shares"
  ON public.board_shares FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Board Assets
DROP POLICY IF EXISTS "Super Admins can manage all board assets" ON public.board_assets;
CREATE POLICY "Super Admins can manage all board assets"
  ON public.board_assets FOR ALL
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- Profiles: Super admin can read and update all profiles
DROP POLICY IF EXISTS "Super Admins can view all profiles" ON public.profiles;
CREATE POLICY "Super Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Super Admins can update all profiles" ON public.profiles;
CREATE POLICY "Super Admins can update all profiles"
  ON public.profiles FOR UPDATE
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));
