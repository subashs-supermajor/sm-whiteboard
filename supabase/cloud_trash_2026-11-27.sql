-- ====================================================================
-- Shared Trash: deleted cards are kept for 30 days in the cloud, so anyone
-- in the workspace can see and restore them, on any computer.
--
-- One row per deleted card, holding a full copy of it. Restoring puts the
-- copy back on the board and removes the row; deleting it for good removes
-- the row (the app then releases its uploaded file if nothing else uses it).
-- Rows survive their board being deleted (board_id becomes NULL), and go
-- when the workspace is deleted. Safe to run more than once.
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.board_trash (
  element_id UUID PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  board_id UUID REFERENCES public.boards(id) ON DELETE SET NULL,
  board_title TEXT,
  element JSONB NOT NULL,
  deleted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_by_name TEXT,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_board_trash_workspace ON public.board_trash(workspace_id, deleted_at DESC);

ALTER TABLE public.board_trash ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_trash TO authenticated;

-- Everyone in the workspace sees its Trash
DROP POLICY IF EXISTS "board_trash select" ON public.board_trash;
CREATE POLICY "board_trash select" ON public.board_trash
  FOR SELECT TO authenticated
  USING (app_private.workspace_role(workspace_id) IS NOT NULL OR public.is_super_admin(auth.uid()));

-- People who can edit the workspace add, restore and delete; a card is only
-- trashed into the workspace its board belongs to, under the person's own name
DROP POLICY IF EXISTS "board_trash insert" ON public.board_trash;
CREATE POLICY "board_trash insert" ON public.board_trash
  FOR INSERT TO authenticated
  WITH CHECK (
    (app_private.workspace_role(workspace_id) IN ('owner', 'admin', 'member') OR public.is_super_admin(auth.uid()))
    AND deleted_by = auth.uid()
    AND (board_id IS NULL OR EXISTS (
      SELECT 1 FROM public.boards b WHERE b.id = board_id AND b.workspace_id = board_trash.workspace_id
    ))
  );

DROP POLICY IF EXISTS "board_trash update" ON public.board_trash;
CREATE POLICY "board_trash update" ON public.board_trash
  FOR UPDATE TO authenticated
  USING (app_private.workspace_role(workspace_id) IN ('owner', 'admin', 'member') OR public.is_super_admin(auth.uid()))
  WITH CHECK (
    (app_private.workspace_role(workspace_id) IN ('owner', 'admin', 'member') OR public.is_super_admin(auth.uid()))
    AND deleted_by = auth.uid()
  );

DROP POLICY IF EXISTS "board_trash delete" ON public.board_trash;
CREATE POLICY "board_trash delete" ON public.board_trash
  FOR DELETE TO authenticated
  USING (app_private.workspace_role(workspace_id) IN ('owner', 'admin', 'member') OR public.is_super_admin(auth.uid()));
