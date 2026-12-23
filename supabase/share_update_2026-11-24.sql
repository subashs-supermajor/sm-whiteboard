-- Run this whole file once in Supabase -> SQL Editor (safe to run again).
-- It adds what the Share dialog and notifications need. Same as
-- supabase/migrations/20261126000000_board_share_settings.sql

-- ====================================================================
-- Share dialog: read-only and editor links, their options, and
-- "someone edited your board" notifications.
-- Versioned Migration: 20261126000000_board_share_settings.sql
--
-- Requires 20261120000000_phase2_11_security_fixes.sql (board_shares
-- link rows, resolve_share_token).
-- Additive and safe to run more than once.
--
-- board_share_settings is server-only: RLS is on with no policies, so only
-- the Next.js API (service role, after checking the caller manages the
-- board) can read or write it. The link tokens are stored here so the owner
-- can copy the link again later; board_shares keeps only their hash, which
-- is what a visitor's link is checked against.
-- ====================================================================

DO $$
BEGIN
  IF to_regprocedure('public.resolve_share_token(text)') IS NULL THEN
    RAISE EXCEPTION 'Apply 20261120000000_phase2_11_security_fixes.sql first.';
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.board_share_settings (
  board_id UUID PRIMARY KEY REFERENCES public.boards(id) ON DELETE CASCADE,
  read_token TEXT CHECK (read_token IS NULL OR read_token ~ '^[0-9a-f]{64}$'),
  edit_token TEXT CHECK (edit_token IS NULL OR edit_token ~ '^[0-9a-f]{64}$'),
  allow_comments BOOLEAN NOT NULL DEFAULT true,
  show_download_links BOOLEAN NOT NULL DEFAULT true,
  welcome_enabled BOOLEAN NOT NULL DEFAULT false,
  welcome_message TEXT NOT NULL DEFAULT '' CHECK (char_length(welcome_message) <= 500),
  password_hash TEXT,
  embed_enabled BOOLEAN NOT NULL DEFAULT false,
  notify_on_edit BOOLEAN NOT NULL DEFAULT false,
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.board_share_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.board_share_settings FROM anon, authenticated;

-- ---------------------------------------------------------------- notifications
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('board_edited', 'board_invite', 'board_comment')),
  board_id UUID REFERENCES public.boards(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) <= 200),
  body TEXT NOT NULL DEFAULT '' CHECK (char_length(body) <= 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON public.user_notifications(user_id, created_at DESC);

ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_notifications FROM anon;
GRANT SELECT, UPDATE ON public.user_notifications TO authenticated;

DROP POLICY IF EXISTS "p_notifications_select_own" ON public.user_notifications;
CREATE POLICY "p_notifications_select_own" ON public.user_notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "p_notifications_mark_read_own" ON public.user_notifications;
CREATE POLICY "p_notifications_mark_read_own" ON public.user_notifications
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- People may only mark their notifications read; nothing else changes
CREATE OR REPLACE FUNCTION app_private.guard_user_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF app_private.is_trusted_role() THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.kind IS DISTINCT FROM OLD.kind
     OR NEW.board_id IS DISTINCT FROM OLD.board_id
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.body IS DISTINCT FROM OLD.body
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Only read_at can be changed.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_notifications ON public.user_notifications;
CREATE TRIGGER trg_guard_user_notifications
  BEFORE UPDATE ON public.user_notifications
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_user_notifications();
