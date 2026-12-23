-- ====================================================================
-- WORKSPACE INVITE NOTIFICATIONS
-- Run AFTER workspace_members_invite_2026-11-26.sql
-- (Supabase Dashboard -> SQL Editor). Safe to run more than once.
-- ====================================================================

-- 1. Invites can be declined
ALTER TABLE public.workspace_invites ADD COLUMN IF NOT EXISTS declined_at TIMESTAMPTZ;

-- 2. Notifications can be about a workspace invite
ALTER TABLE public.user_notifications
  ADD COLUMN IF NOT EXISTS workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE;
ALTER TABLE public.user_notifications
  ADD COLUMN IF NOT EXISTS invite_id UUID REFERENCES public.workspace_invites(id) ON DELETE SET NULL;

-- Replace the allowed kinds (drop whichever CHECK constraint covers "kind")
DO $$
DECLARE c RECORD;
BEGIN
  FOR c IN
    SELECT con.conname
    FROM pg_constraint con
    WHERE con.conrelid = 'public.user_notifications'::regclass
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%kind%'
  LOOP
    EXECUTE format('ALTER TABLE public.user_notifications DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.user_notifications
  ADD CONSTRAINT user_notifications_kind_check CHECK (kind IN (
    'board_edited', 'board_invite', 'board_comment',
    'workspace_invite', 'workspace_invite_accepted', 'workspace_invite_declined'
  ));

CREATE INDEX IF NOT EXISTS idx_user_notifications_invite ON public.user_notifications(invite_id);

-- 3. Invites are now accepted by the person, not automatically
DROP FUNCTION IF EXISTS public.accept_pending_workspace_invites(UUID, TEXT);
