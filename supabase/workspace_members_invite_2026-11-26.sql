-- ====================================================================
-- WORKSPACE MEMBERS INVITE SYSTEM
-- Run in Supabase Dashboard -> SQL Editor
-- Date: 2026-11-26
-- ====================================================================

-- 1. workspace_invites: pending email invitations
CREATE TABLE IF NOT EXISTS public.workspace_invites (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  invited_email TEXT NOT NULL CHECK (invited_email = lower(trim(invited_email)) AND invited_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role         TEXT NOT NULL CHECK (role IN ('member', 'viewer')),
  invited_by   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token        TEXT NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at   TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  accepted_at  TIMESTAMPTZ,
  revoked_at   TIMESTAMPTZ,
  CONSTRAINT uq_workspace_invite_email UNIQUE (workspace_id, invited_email)
);

CREATE INDEX IF NOT EXISTS idx_workspace_invites_workspace ON public.workspace_invites(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_invites_email ON public.workspace_invites(invited_email);
CREATE INDEX IF NOT EXISTS idx_workspace_invites_token ON public.workspace_invites(token);

ALTER TABLE public.workspace_invites ENABLE ROW LEVEL SECURITY;

-- Only workspace owners/admins can see the invite list
DROP POLICY IF EXISTS "Workspace managers can manage invites" ON public.workspace_invites;
CREATE POLICY "Workspace managers can manage invites"
  ON public.workspace_invites FOR ALL
  USING (app_private.can_manage_workspace(workspace_id))
  WITH CHECK (app_private.can_manage_workspace(workspace_id));

-- Accepting by token is done server-side with the service role.

-- 2. Function: look up a user's UUID by their email (service role only)
CREATE OR REPLACE FUNCTION public.get_user_id_by_email(p_email TEXT)
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT id FROM auth.users
  WHERE email = lower(trim(p_email))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_user_id_by_email(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_id_by_email(TEXT) TO service_role;

-- 3. Function: auto-accept pending invites for a newly registered user
CREATE OR REPLACE FUNCTION public.accept_pending_workspace_invites(p_user_id UUID, p_email TEXT)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invite RECORD;
  v_accepted INT := 0;
BEGIN
  FOR v_invite IN
    SELECT * FROM public.workspace_invites
    WHERE invited_email = lower(trim(p_email))
      AND accepted_at IS NULL
      AND revoked_at IS NULL
      AND expires_at > now()
  LOOP
    -- Add to workspace_members (skip if already a member)
    INSERT INTO public.workspace_members (workspace_id, user_id, role)
    VALUES (v_invite.workspace_id, p_user_id, v_invite.role)
    ON CONFLICT (workspace_id, user_id) DO NOTHING;

    -- Mark as accepted
    UPDATE public.workspace_invites
    SET accepted_at = now()
    WHERE id = v_invite.id;

    v_accepted := v_accepted + 1;
  END LOOP;
  RETURN v_accepted;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_pending_workspace_invites(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_pending_workspace_invites(UUID, TEXT) TO service_role;

-- 4. Grant table access to service_role
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspace_invites TO service_role;
GRANT SELECT ON public.workspace_invites TO authenticated;

