-- ====================================================================
-- User activity log: what every user does in the app, for Super Admins
-- Versioned Migration: 20261125000000_user_activity_logs.sql
--
-- * Any signed-in user can add records about THEMSELVES only. Who did it
--   (actor_id, actor_email) and when (created_at) are set by the database,
--   so they cannot be forged from the browser.
-- * Only active Super Admins can read the log (public.is_super_admin from
--   20261120000000_super_admin_schema.sql).
-- * Records are immutable: nobody can update or delete them through the API.
-- * Additive only: creates one table, no existing data is changed.
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.user_activity_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email  TEXT,
  action       TEXT NOT NULL CHECK (char_length(action) BETWEEN 1 AND 64 AND action ~ '^[a-z0-9_.]+$'),
  target_type  TEXT CHECK (target_type IS NULL OR char_length(target_type) <= 32),
  target_id    TEXT CHECK (target_id IS NULL OR char_length(target_id) <= 64),
  target_title TEXT CHECK (target_title IS NULL OR char_length(target_title) <= 200),
  details      JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(details) <= 4096),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_activity_logs_created_at_idx ON public.user_activity_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS user_activity_logs_actor_idx ON public.user_activity_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_activity_logs_action_idx ON public.user_activity_logs (action);

-- Who and when come from the session, never from the request
CREATE OR REPLACE FUNCTION public.stamp_user_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- The service role (server code) may record activity for any user
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    NEW.actor_id := auth.uid();
    NEW.actor_email := (SELECT email FROM auth.users WHERE id = auth.uid());
  END IF;
  NEW.created_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stamp_user_activity ON public.user_activity_logs;
CREATE TRIGGER stamp_user_activity
  BEFORE INSERT ON public.user_activity_logs
  FOR EACH ROW EXECUTE FUNCTION public.stamp_user_activity();

ALTER TABLE public.user_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "activity: users add their own" ON public.user_activity_logs;
CREATE POLICY "activity: users add their own"
  ON public.user_activity_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

DROP POLICY IF EXISTS "activity: super admins read all" ON public.user_activity_logs;
CREATE POLICY "activity: super admins read all"
  ON public.user_activity_logs FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));

-- No UPDATE / DELETE policies: records cannot be changed or removed via the API
REVOKE ALL ON public.user_activity_logs FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE ON public.user_activity_logs FROM authenticated;
GRANT SELECT, INSERT ON public.user_activity_logs TO authenticated;
GRANT ALL ON public.user_activity_logs TO service_role;
