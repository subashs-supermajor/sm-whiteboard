-- ====================================================================
-- Phase 2.12 — Board comments and threaded replies
-- Versioned Migration: 20261122000000_board_comments.sql
--
-- Requires 20261120000000_phase2_11_security_fixes.sql (app_private.*).
-- Additive only: two new tables, their policies and triggers.
--
-- Rules (mirrors src/lib/comments/commentService.ts):
--   read      anyone who can read the board
--   create    anyone who can edit the board (viewers cannot comment)
--   edit text the author only, while they can still edit the board
--   move      the author, or a board manager (board owner, workspace owner/admin)
--   delete    the author, or a board manager
--   author_id, author_name, author_avatar and timestamps are set by the
--   database, never trusted from the client.
-- ====================================================================

DO $$
BEGIN
  IF to_regprocedure('app_private.can_edit_board(uuid)') IS NULL THEN
    RAISE EXCEPTION 'Apply 20261120000000_phase2_11_security_fixes.sql first.';
  END IF;
END
$$;

-- ---------------------------------------------------------------- tables
CREATE TABLE IF NOT EXISTS public.board_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '',
  author_avatar TEXT,
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000),
  position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
  position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
  -- No foreign key: deleting the card keeps the comment ("attachment unavailable")
  attached_element_id UUID,
  attach_offset_x DOUBLE PRECISION,
  attach_offset_y DOUBLE PRECISION,
  resolved BOOLEAN NOT NULL DEFAULT false,
  edited BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_board_comments_id_board UNIQUE (id, board_id),
  CONSTRAINT ck_board_comments_attachment CHECK (
    (attached_element_id IS NULL AND attach_offset_x IS NULL AND attach_offset_y IS NULL)
    OR (attached_element_id IS NOT NULL AND attach_offset_x IS NOT NULL AND attach_offset_y IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS public.board_comment_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL,
  board_id UUID NOT NULL,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT '',
  author_avatar TEXT,
  body TEXT NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 5000),
  edited BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- A reply always belongs to a comment on the same board; deleting the
  -- comment deletes its replies
  CONSTRAINT fk_replies_comment_same_board FOREIGN KEY (comment_id, board_id)
    REFERENCES public.board_comments(id, board_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_board_comments_board ON public.board_comments(board_id, created_at);
CREATE INDEX IF NOT EXISTS idx_board_comment_replies_comment ON public.board_comment_replies(comment_id, created_at);
CREATE INDEX IF NOT EXISTS idx_board_comment_replies_board ON public.board_comment_replies(board_id);

ALTER TABLE public.board_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_comment_replies ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.board_comments, public.board_comment_replies FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_comments, public.board_comment_replies TO authenticated;

-- ---------------------------------------------------------------- guards
-- SECURITY INVOKER: current_user is the real caller; trusted backend roles
-- (migrations, service_role) are exempt, as in the Phase 2.11 guards.
CREATE OR REPLACE FUNCTION app_private.guard_board_comment()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_name TEXT;
  v_avatar TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT app_private.is_trusted_role() THEN
      -- Authorship comes from the session, never from the client
      SELECT p.display_name, p.avatar_url INTO v_name, v_avatar
      FROM public.profiles p WHERE p.id = auth.uid();
      NEW.author_id := auth.uid();
      NEW.author_name := COALESCE(NULLIF(btrim(v_name), ''), 'User');
      NEW.author_avatar := v_avatar;
      NEW.created_at := now();
      NEW.updated_at := now();
      NEW.edited := false;
    END IF;
    NEW.body := btrim(NEW.body);
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.board_id IS DISTINCT FROM OLD.board_id
     OR NEW.author_id IS DISTINCT FROM OLD.author_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Board, author and creation time of a comment cannot change.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF app_private.is_trusted_role() THEN
    RETURN NEW;
  END IF;

  NEW.author_name := OLD.author_name;
  NEW.author_avatar := OLD.author_avatar;
  NEW.body := btrim(NEW.body);

  IF NEW.body IS DISTINCT FROM OLD.body THEN
    IF OLD.author_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Only the author can edit a comment.' USING ERRCODE = 'insufficient_privilege';
    END IF;
    NEW.edited := true;
    NEW.updated_at := now();
  ELSE
    NEW.edited := OLD.edited;
    NEW.updated_at := OLD.updated_at;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.guard_board_comment_reply()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_name TEXT;
  v_avatar TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT app_private.is_trusted_role() THEN
      SELECT p.display_name, p.avatar_url INTO v_name, v_avatar
      FROM public.profiles p WHERE p.id = auth.uid();
      NEW.author_id := auth.uid();
      NEW.author_name := COALESCE(NULLIF(btrim(v_name), ''), 'User');
      NEW.author_avatar := v_avatar;
      NEW.created_at := now();
      NEW.updated_at := now();
      NEW.edited := false;
    END IF;
    NEW.body := btrim(NEW.body);
    RETURN NEW;
  END IF;

  IF NEW.comment_id IS DISTINCT FROM OLD.comment_id
     OR NEW.board_id IS DISTINCT FROM OLD.board_id
     OR NEW.author_id IS DISTINCT FROM OLD.author_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Comment, board, author and creation time of a reply cannot change.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF app_private.is_trusted_role() THEN
    RETURN NEW;
  END IF;

  NEW.author_name := OLD.author_name;
  NEW.author_avatar := OLD.author_avatar;
  NEW.body := btrim(NEW.body);
  IF NEW.body IS DISTINCT FROM OLD.body THEN
    NEW.edited := true;
    NEW.updated_at := now();
  ELSE
    NEW.edited := OLD.edited;
    NEW.updated_at := OLD.updated_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_board_comment ON public.board_comments;
CREATE TRIGGER trg_guard_board_comment
  BEFORE INSERT OR UPDATE ON public.board_comments
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_board_comment();

DROP TRIGGER IF EXISTS trg_guard_board_comment_reply ON public.board_comment_replies;
CREATE TRIGGER trg_guard_board_comment_reply
  BEFORE INSERT OR UPDATE ON public.board_comment_replies
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_board_comment_reply();

REVOKE ALL ON FUNCTION app_private.guard_board_comment(), app_private.guard_board_comment_reply()
  FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------- policies
DROP POLICY IF EXISTS "p212 comments select" ON public.board_comments;
DROP POLICY IF EXISTS "p212 comments insert" ON public.board_comments;
DROP POLICY IF EXISTS "p212 comments update" ON public.board_comments;
DROP POLICY IF EXISTS "p212 comments delete" ON public.board_comments;

CREATE POLICY "p212 comments select" ON public.board_comments
  FOR SELECT TO authenticated USING (app_private.can_read_board(board_id));

CREATE POLICY "p212 comments insert" ON public.board_comments
  FOR INSERT TO authenticated
  WITH CHECK (app_private.can_edit_board(board_id) AND author_id = auth.uid());

-- Text changes are further restricted to the author by the guard trigger
CREATE POLICY "p212 comments update" ON public.board_comments
  FOR UPDATE TO authenticated
  USING (
    (author_id = auth.uid() AND app_private.can_edit_board(board_id))
    OR app_private.can_manage_board(board_id)
  )
  WITH CHECK (
    (author_id = auth.uid() AND app_private.can_edit_board(board_id))
    OR app_private.can_manage_board(board_id)
  );

CREATE POLICY "p212 comments delete" ON public.board_comments
  FOR DELETE TO authenticated
  USING (
    (author_id = auth.uid() AND app_private.can_edit_board(board_id))
    OR app_private.can_manage_board(board_id)
  );

DROP POLICY IF EXISTS "p212 replies select" ON public.board_comment_replies;
DROP POLICY IF EXISTS "p212 replies insert" ON public.board_comment_replies;
DROP POLICY IF EXISTS "p212 replies update" ON public.board_comment_replies;
DROP POLICY IF EXISTS "p212 replies delete" ON public.board_comment_replies;

CREATE POLICY "p212 replies select" ON public.board_comment_replies
  FOR SELECT TO authenticated USING (app_private.can_read_board(board_id));

CREATE POLICY "p212 replies insert" ON public.board_comment_replies
  FOR INSERT TO authenticated
  WITH CHECK (app_private.can_edit_board(board_id) AND author_id = auth.uid());

CREATE POLICY "p212 replies update" ON public.board_comment_replies
  FOR UPDATE TO authenticated
  USING (author_id = auth.uid() AND app_private.can_edit_board(board_id))
  WITH CHECK (author_id = auth.uid() AND app_private.can_edit_board(board_id));

CREATE POLICY "p212 replies delete" ON public.board_comment_replies
  FOR DELETE TO authenticated
  USING (
    (author_id = auth.uid() AND app_private.can_edit_board(board_id))
    OR app_private.can_manage_board(board_id)
  );
