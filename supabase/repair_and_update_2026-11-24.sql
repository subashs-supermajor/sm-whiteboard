-- ====================================================================
-- Repair + update for the live database (2026-11-24)
-- Paste the WHOLE file into Supabase Dashboard -> SQL Editor and press Run.
--
-- Why: the live database still has an access rule on workspace_members
-- that checks workspace_members again ("infinite recursion detected in
-- policy for relation workspace_members"). Because of it NO user can open
-- a cloud workspace, so nothing anyone does is saved to the backend.
--
-- What this runs, in order (every step is safe to run more than once and
-- keeps all existing data):
--   1. 20261120000000_phase2_11_security_fixes.sql   rebuilds the access rules (fixes the recursion)
--   2. Super Admin access rules from 20261120000000_super_admin_schema.sql (step 1 resets them)
--   3. 20261121000000_board_elements_sort_order.sql  column card order
--   4. 20261122000000_board_comments.sql             comments + replies
--   5. 20261123000000_board_elements_more_types.sql  sketch/color/document/... cards
--   6. 20261124000000_board_elements_file_type.sql   dropped files (PDF, Word, ...)
--   7. 20261125000000_user_activity_logs.sql         user activity for Super Admins
-- ====================================================================

-- >>>>>>>>>>>>>>>>>>>> 20261120000000_phase2_11_security_fixes.sql
-- ====================================================================
-- Phase 2.11 — Security corrections for the existing schema
-- Versioned Migration: 20261120000000_phase2_11_security_fixes.sql
--
-- Applies on top of 20261119000000_phase2_11_schema.sql.
--
-- Guarantees:
--   * No table is dropped, truncated or recreated. No rows are deleted.
--   * New constraints are added NOT VALID (they apply to all new writes
--     immediately), then validated. If existing rows violate one, the
--     constraint stays NOT VALID and a WARNING is emitted instead of
--     failing the migration. See the verification queries in
--     supabase/tests/phase2_11_security_verification.sql.
--   * Old policies are dropped by their exact names and recreated.
--     Unknown policies are NOT dropped; they are reported with a WARNING
--     because any extra permissive policy re-opens access.
--   * Real public / link sharing is NOT activated. Link rows no longer
--     grant any RLS access. Token verification is server-side only
--     (service_role), and the link-minting RPC is not granted to clients.
-- ====================================================================


-- ====================================================================
-- 0. Preflight: the Phase 2.11 base schema must already exist
-- ====================================================================
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','workspaces','workspace_members','boards',
                           'board_elements','board_shares','board_assets','local_id_mappings']
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE EXCEPTION 'Preflight failed: table public.% does not exist. Apply 20261119000000_phase2_11_schema.sql first.', t;
    END IF;
  END LOOP;
END
$$;

-- Report any policy this migration does not know about (they are kept).
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE (schemaname = 'public' AND tablename IN ('profiles','workspaces','workspace_members','boards',
                                                    'board_elements','board_shares','board_assets','local_id_mappings')
           AND policyname NOT IN (
             'Users can read own profile','Users can update own profile',
             'Workspace members can view workspace','Users can create personal workspace',
             'Workspace owners can update workspace','Workspace owners can delete workspace',
             'Workspace members can view membership','Workspace owners can manage members',
             'Authorized users can view board','Workspace members can create boards',
             'Board editors and owners can update board','Board owners can delete board',
             'Authorized users can view board elements','Authorized editors can insert elements',
             'Authorized editors can update elements','Authorized editors can delete elements',
             'Authorized users can view share records','Board owners can manage share records',
             'Authorized users can view asset metadata','Authorized editors can upload assets',
             'Authorized editors can delete assets','Users can manage own ID mappings')
           AND policyname NOT LIKE 'p211 %')
       OR (schemaname = 'storage' AND tablename = 'objects'
           AND policyname NOT IN ('Board viewers can view storage assets',
                                  'Board editors can upload storage assets',
                                  'Board editors can delete storage assets')
           AND policyname NOT LIKE 'p211 %'
           AND (qual ILIKE '%board-assets%' OR with_check ILIKE '%board-assets%'))
  LOOP
    RAISE WARNING 'Unrecognised policy kept: %.% "%". Review it: permissive policies are OR-ed with the ones created here.',
      r.schemaname, r.tablename, r.policyname;
  END LOOP;
END
$$;


-- ====================================================================
-- 1. Private schema for RLS helpers (not exposed through the Data API)
-- ====================================================================
CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO authenticated, service_role;


-- ====================================================================
-- 2. Timestamp defaults
-- timezone('utc', now()) yields a timestamp WITHOUT time zone, which is
-- re-interpreted in the session TimeZone when stored in a timestamptz
-- column. now() is the correct default for timestamptz.
-- ====================================================================
ALTER TABLE public.profiles          ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.profiles          ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.workspaces        ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.workspaces        ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.workspace_members ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.boards            ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.boards            ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.board_elements    ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.board_elements    ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE public.board_shares      ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.board_assets      ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE public.local_id_mappings ALTER COLUMN created_at SET DEFAULT now();


-- ====================================================================
-- 3. board_shares: columns needed for invitations (app model has
--    email + pending/accepted status; the table had neither)
-- ====================================================================
ALTER TABLE public.board_shares ADD COLUMN IF NOT EXISTS invited_email TEXT;
ALTER TABLE public.board_shares ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.board_shares ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;


-- ====================================================================
-- 4. Access helper functions
--    * SECURITY DEFINER so they can read membership tables without
--      recursing through RLS.
--    * Take NO user-id argument: they always evaluate auth.uid(), so they
--      cannot be used as an oracle about other users.
--    * search_path = '' and fully qualified names.
--    * Live in app_private, which PostgREST does not expose.
-- ====================================================================

-- Caller's role in a workspace: 'owner' | 'admin' | 'member' | 'viewer' | NULL
CREATE OR REPLACE FUNCTION app_private.workspace_role(p_workspace_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN NULL
    WHEN EXISTS (SELECT 1 FROM public.workspaces w
                 WHERE w.id = p_workspace_id AND w.owner_id = auth.uid()) THEN 'owner'
    ELSE (SELECT CASE wm.role WHEN 'owner' THEN 'admin' ELSE wm.role END
          FROM public.workspace_members wm
          WHERE wm.workspace_id = p_workspace_id AND wm.user_id = auth.uid())
  END;
$$;
-- A workspace_members row with role 'owner' for someone who is not
-- workspaces.owner_id is treated as 'admin': ownership has one source.

CREATE OR REPLACE FUNCTION app_private.can_manage_workspace(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(app_private.workspace_role(p_workspace_id) IN ('owner','admin'), false);
$$;

CREATE OR REPLACE FUNCTION app_private.can_create_board_in(p_workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(app_private.workspace_role(p_workspace_id) IN ('owner','admin','member'), false);
$$;

-- Active, user-specific invitation on a board: 'editor' | 'viewer' | NULL.
-- Only access_type = 'invite' rows with a user_id count. Link, domain and
-- public rows never grant access through RLS.
CREATE OR REPLACE FUNCTION app_private.board_invite_role(p_board_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN bool_or(bs.role IN ('owner','editor')) THEN 'editor'
    WHEN bool_or(bs.role = 'viewer') THEN 'viewer'
  END
  FROM public.board_shares bs
  WHERE auth.uid() IS NOT NULL
    AND bs.board_id = p_board_id
    AND bs.user_id = auth.uid()
    AND bs.access_type = 'invite'
    AND bs.revoked_at IS NULL
    AND (bs.expires_at IS NULL OR bs.expires_at > now());
$$;
-- Legacy share rows with role 'owner' are treated as 'editor'. Board
-- ownership comes only from boards.owner_id / the workspace owner.

-- Effective role on a board: 'owner' | 'editor' | 'viewer' | NULL
--   owner : workspace owner, or the board owner while still in the workspace
--   editor: workspace admin/member, or an active editor invitation
--   viewer: workspace viewer, or an active viewer invitation
CREATE OR REPLACE FUNCTION app_private.board_role(p_board_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_workspace UUID;
  v_owner UUID;
  v_ws_role TEXT;
  v_invite TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT b.workspace_id, b.owner_id INTO v_workspace, v_owner
  FROM public.boards b WHERE b.id = p_board_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_ws_role := app_private.workspace_role(v_workspace);

  IF v_ws_role = 'owner' THEN
    RETURN 'owner';
  END IF;
  IF v_owner = auth.uid() AND v_ws_role IS NOT NULL THEN
    RETURN 'owner';
  END IF;
  IF v_ws_role IN ('admin','member') THEN
    RETURN 'editor';
  END IF;

  v_invite := app_private.board_invite_role(p_board_id);
  IF v_invite = 'editor' THEN
    RETURN 'editor';
  END IF;
  IF v_ws_role = 'viewer' OR v_invite = 'viewer' THEN
    RETURN 'viewer';
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.can_read_board(p_board_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT app_private.board_role(p_board_id) IS NOT NULL; $$;

CREATE OR REPLACE FUNCTION app_private.can_edit_board(p_board_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT COALESCE(app_private.board_role(p_board_id) IN ('owner','editor'), false); $$;

-- Who may delete the board or transfer its ownership
CREATE OR REPLACE FUNCTION app_private.is_board_owner(p_board_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT COALESCE(app_private.board_role(p_board_id) = 'owner', false); $$;

-- Who may see and manage invitations / share records for the board:
-- board owner, workspace owner, workspace admin.
CREATE OR REPLACE FUNCTION app_private.can_manage_board(p_board_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT app_private.is_board_owner(p_board_id)
      OR EXISTS (SELECT 1 FROM public.boards b
                 WHERE b.id = p_board_id
                   AND app_private.workspace_role(b.workspace_id) = 'admin');
$$;

-- Storage object path "<board-uuid>/<file>" -> board uuid, or NULL if the
-- path is malformed. The old policies cast with ::uuid, which raised an
-- error (and failed the whole query) for any object with a non-UUID path.
CREATE OR REPLACE FUNCTION app_private.storage_board_id(p_name TEXT)
RETURNS UUID
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      THEN split_part(p_name, '/', 1)::uuid
  END;
$$;

-- True when the current statement runs as a trusted backend role
-- (migrations, service_role, SECURITY DEFINER RPCs) rather than as an
-- end user through the Data API.
CREATE OR REPLACE FUNCTION app_private.is_trusted_role()
RETURNS BOOLEAN
LANGUAGE sql STABLE SET search_path = ''
AS $$ SELECT current_user NOT IN ('anon', 'authenticated'); $$;

CREATE OR REPLACE FUNCTION app_private.hash_share_token(p_token TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT encode(sha256(convert_to(p_token, 'UTF8')), 'hex'); $$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_private FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_private FROM anon;
GRANT EXECUTE ON FUNCTION
  app_private.workspace_role(UUID),
  app_private.can_manage_workspace(UUID),
  app_private.can_create_board_in(UUID),
  app_private.board_invite_role(UUID),
  app_private.board_role(UUID),
  app_private.can_read_board(UUID),
  app_private.can_edit_board(UUID),
  app_private.is_board_owner(UUID),
  app_private.can_manage_board(UUID),
  app_private.storage_board_id(TEXT),
  app_private.is_trusted_role()
TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION app_private.hash_share_token(TEXT) TO service_role;


-- ====================================================================
-- 5. Neutralise the old public SECURITY DEFINER helpers
-- They accepted an arbitrary user id (an access oracle callable through
-- /rest/v1/rpc) and can_read_board() treated any unrevoked 'link' or
-- 'public' share as readable by everyone, including anon. They are kept
-- (nothing is dropped) but now only answer for the caller and delegate
-- to the new logic, and clients can no longer execute them.
-- ====================================================================
CREATE OR REPLACE FUNCTION public.is_workspace_member(check_workspace_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT check_user_id IS NOT DISTINCT FROM auth.uid()
     AND app_private.workspace_role(check_workspace_id) IS NOT NULL;
$$;

CREATE OR REPLACE FUNCTION public.can_read_board(check_board_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT check_user_id IS NOT DISTINCT FROM auth.uid()
     AND app_private.can_read_board(check_board_id);
$$;

CREATE OR REPLACE FUNCTION public.can_edit_board(check_board_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT check_user_id IS NOT DISTINCT FROM auth.uid()
     AND app_private.can_edit_board(check_board_id);
$$;

REVOKE EXECUTE ON FUNCTION public.is_workspace_member(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.can_read_board(UUID, UUID)      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.can_edit_board(UUID, UUID)      FROM PUBLIC, anon, authenticated;


-- ====================================================================
-- 6. Profile trigger
-- The old trigger fired AFTER INSERT OR UPDATE on auth.users and
-- overwrote display_name/avatar_url on every auth update (each sign-in
-- updates auth.users), discarding profile edits. Now: insert only, and
-- never overwrite an existing profile.
-- ====================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name',
             NEW.raw_user_meta_data->>'display_name',
             split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Triggers do not need EXECUTE for the firing role.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;


-- ====================================================================
-- 7. Structural constraints
-- ====================================================================

-- 7a. Targets for composite foreign keys
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_boards_id_workspace'
                 AND conrelid = 'public.boards'::regclass) THEN
    ALTER TABLE public.boards ADD CONSTRAINT uq_boards_id_workspace UNIQUE (id, workspace_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uq_board_elements_id_board'
                 AND conrelid = 'public.board_elements'::regclass) THEN
    ALTER TABLE public.board_elements ADD CONSTRAINT uq_board_elements_id_board UNIQUE (id, board_id);
  END IF;
END
$$;

-- 7b. All NOT VALID constraints. Each is enforced for new writes at once.
DO $$
DECLARE
  c RECORD;
BEGIN
  FOR c IN SELECT * FROM (VALUES
    -- Nested boards must stay inside the parent's workspace
    ('public.boards', 'fk_boards_parent_same_workspace',
     'FOREIGN KEY (parent_id, workspace_id) REFERENCES public.boards(id, workspace_id) ON DELETE CASCADE'),
    ('public.boards', 'ck_boards_not_own_parent',
     'CHECK (parent_id IS NULL OR parent_id <> id)'),
    -- Column children must be on the same board as their column
    ('public.board_elements', 'fk_board_elements_parent_same_board',
     'FOREIGN KEY (parent_id, board_id) REFERENCES public.board_elements(id, board_id) ON DELETE CASCADE'),
    ('public.board_elements', 'ck_board_elements_not_own_parent',
     'CHECK (parent_id IS NULL OR parent_id <> id)'),
    -- Shares: ownership is never granted through a share
    ('public.board_shares', 'ck_board_shares_role',
     'CHECK (role IN (''editor'', ''viewer''))'),
    -- Only invitations and (inert, server-verified) links for now
    ('public.board_shares', 'ck_board_shares_access_type',
     'CHECK (access_type IN (''invite'', ''link''))'),
    ('public.board_shares', 'ck_board_shares_invite_shape',
     'CHECK (access_type <> ''invite'' OR ((user_id IS NOT NULL OR invited_email IS NOT NULL) AND token_hash IS NULL))'),
    ('public.board_shares', 'ck_board_shares_link_shape',
     'CHECK (access_type <> ''link'' OR (token_hash IS NOT NULL AND user_id IS NULL AND invited_email IS NULL))'),
    ('public.board_shares', 'ck_board_shares_token_hash_format',
     'CHECK (token_hash IS NULL OR token_hash ~ ''^[0-9a-f]{64}$'')'),
    ('public.board_shares', 'ck_board_shares_email_format',
     'CHECK (invited_email IS NULL OR (invited_email = lower(btrim(invited_email)) AND invited_email ~ ''^[^@\s]+@[^@\s]+\.[^@\s]+$''))'),
    -- Assets: no SVG until a sanitisation workflow exists; path must be
    -- inside the board's folder so storage RLS matches the metadata row
    ('public.board_assets', 'ck_board_assets_no_svg',
     'CHECK (lower(mime_type) NOT LIKE ''image/svg%'' AND lower(mime_type) NOT LIKE ''text/html%'' AND lower(mime_type) <> ''application/xhtml+xml'' AND lower(mime_type) NOT LIKE ''%javascript%'')'),
    ('public.board_assets', 'ck_board_assets_path_in_board',
     'CHECK (storage_path LIKE board_id::text || ''/%'' AND storage_path NOT LIKE ''%/../%'' AND storage_path NOT LIKE ''%..%'')'),
    ('public.board_assets', 'ck_board_assets_file_size',
     'CHECK (file_size > 0 AND file_size <= 52428800)')
  ) AS v(tbl, name, def)
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint
                   WHERE conname = c.name AND conrelid = c.tbl::regclass) THEN
      EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I %s NOT VALID', c.tbl, c.name, c.def);
    END IF;
  END LOOP;
END
$$;

-- 7c. Validate existing rows; keep the constraint NOT VALID on failure
DO $$
DECLARE
  c RECORD;
BEGIN
  FOR c IN
    SELECT conrelid::regclass::text AS tbl, conname
    FROM pg_constraint
    WHERE NOT convalidated
      AND conname IN ('fk_boards_parent_same_workspace','ck_boards_not_own_parent',
                      'fk_board_elements_parent_same_board','ck_board_elements_not_own_parent',
                      'ck_board_shares_role','ck_board_shares_access_type','ck_board_shares_invite_shape',
                      'ck_board_shares_link_shape','ck_board_shares_token_hash_format',
                      'ck_board_shares_email_format','ck_board_assets_no_svg',
                      'ck_board_assets_path_in_board','ck_board_assets_file_size')
  LOOP
    BEGIN
      EXECUTE format('ALTER TABLE %s VALIDATE CONSTRAINT %I', c.tbl, c.conname);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Constraint %.% left NOT VALID: existing rows violate it (%). New writes are still checked. Fix the rows, then run: ALTER TABLE % VALIDATE CONSTRAINT %;',
        c.tbl, c.conname, SQLERRM, c.tbl, c.conname;
    END;
  END LOOP;
END
$$;

-- 7d. Unique indexes (skipped with a WARNING if duplicates already exist)
DO $$
BEGIN
  IF to_regclass('public.uq_board_shares_token_hash') IS NULL THEN
    IF EXISTS (SELECT token_hash FROM public.board_shares WHERE token_hash IS NOT NULL
               GROUP BY token_hash HAVING count(*) > 1) THEN
      RAISE WARNING 'Duplicate board_shares.token_hash values exist; uq_board_shares_token_hash not created.';
    ELSE
      CREATE UNIQUE INDEX uq_board_shares_token_hash ON public.board_shares(token_hash) WHERE token_hash IS NOT NULL;
    END IF;
  END IF;

  IF to_regclass('public.uq_board_shares_active_user_invite') IS NULL THEN
    IF EXISTS (SELECT 1 FROM public.board_shares
               WHERE access_type = 'invite' AND user_id IS NOT NULL AND revoked_at IS NULL
               GROUP BY board_id, user_id HAVING count(*) > 1) THEN
      RAISE WARNING 'Duplicate active invitations per (board_id, user_id) exist; uq_board_shares_active_user_invite not created.';
    ELSE
      CREATE UNIQUE INDEX uq_board_shares_active_user_invite ON public.board_shares(board_id, user_id)
        WHERE access_type = 'invite' AND user_id IS NOT NULL AND revoked_at IS NULL;
    END IF;
  END IF;

  IF to_regclass('public.uq_board_assets_storage_path') IS NULL THEN
    IF EXISTS (SELECT storage_path FROM public.board_assets GROUP BY storage_path HAVING count(*) > 1) THEN
      RAISE WARNING 'Duplicate board_assets.storage_path values exist; uq_board_assets_storage_path not created.';
    ELSE
      CREATE UNIQUE INDEX uq_board_assets_storage_path ON public.board_assets(storage_path);
    END IF;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_board_shares_invited_email ON public.board_shares(invited_email) WHERE invited_email IS NOT NULL;


-- ====================================================================
-- 8. Guard triggers (privilege-escalation and integrity rules that RLS
--    alone cannot express). SECURITY INVOKER, so current_user is the
--    real caller; trusted backend roles are exempt.
-- ====================================================================

-- 8a. boards
CREATE OR REPLACE FUNCTION app_private.guard_boards()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_new_owner_role TEXT;
  v_cursor UUID;
  v_depth INT := 0;
BEGIN
  -- Cycle check applies to everyone, including trusted roles
  IF NEW.parent_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.parent_id IS DISTINCT FROM OLD.parent_id) THEN
    v_cursor := NEW.parent_id;
    WHILE v_cursor IS NOT NULL LOOP
      IF v_cursor = NEW.id THEN
        RAISE EXCEPTION 'A board cannot be nested inside itself or its own descendant.'
          USING ERRCODE = 'check_violation';
      END IF;
      v_depth := v_depth + 1;
      IF v_depth > 1000 THEN
        RAISE EXCEPTION 'Board nesting is too deep.' USING ERRCODE = 'check_violation';
      END IF;
      SELECT b.parent_id INTO v_cursor FROM public.boards b WHERE b.id = v_cursor;
    END LOOP;
  END IF;

  IF app_private.is_trusted_role() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.parent_id IS NOT NULL AND NOT app_private.can_edit_board(NEW.parent_id) THEN
      RAISE EXCEPTION 'You need edit access to the parent board to nest a board inside it.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id THEN
    RAISE EXCEPTION 'Boards cannot be moved to another workspace.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    IF NOT app_private.is_board_owner(OLD.id) THEN
      RAISE EXCEPTION 'Only the board owner or workspace owner can transfer board ownership.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    SELECT CASE WHEN w.owner_id = NEW.owner_id THEN 'owner' ELSE wm.role END
      INTO v_new_owner_role
    FROM public.workspaces w
    LEFT JOIN public.workspace_members wm
      ON wm.workspace_id = w.id AND wm.user_id = NEW.owner_id
    WHERE w.id = NEW.workspace_id;
    IF v_new_owner_role IS NULL OR v_new_owner_role = 'viewer' THEN
      RAISE EXCEPTION 'The new board owner must be an editing member of the workspace.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  IF NEW.parent_id IS DISTINCT FROM OLD.parent_id AND NEW.parent_id IS NOT NULL
     AND NOT app_private.can_edit_board(NEW.parent_id) THEN
    RAISE EXCEPTION 'You need edit access to the new parent board.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_boards ON public.boards;
CREATE TRIGGER trg_guard_boards
  BEFORE INSERT OR UPDATE ON public.boards
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_boards();

-- 8b. board_elements: a parent must be a column on the same board.
-- Deferred to end of statement so a batch upsert may list children
-- before their column.
CREATE OR REPLACE FUNCTION app_private.guard_board_element_parent()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.board_elements p
    WHERE p.id = NEW.parent_id AND p.board_id = NEW.board_id AND p.type = 'column'
  ) THEN
    RAISE EXCEPTION 'Element % can only be nested inside a column on the same board.', NEW.id
      USING ERRCODE = 'foreign_key_violation';
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_board_element_parent ON public.board_elements;
CREATE CONSTRAINT TRIGGER trg_guard_board_element_parent
  AFTER INSERT OR UPDATE OF parent_id, board_id ON public.board_elements
  DEFERRABLE INITIALLY IMMEDIATE
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_board_element_parent();

-- 8c. workspace_members: nobody can grant themselves a role; only the
-- workspace owner can create or change admins; the 'owner' role is only
-- valid for workspaces.owner_id.
CREATE OR REPLACE FUNCTION app_private.guard_workspace_members()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_ws UUID;
  v_ws_owner UUID;
  v_caller_role TEXT;
BEGIN
  IF app_private.is_trusted_role() THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  v_ws := COALESCE(NEW.workspace_id, OLD.workspace_id);
  SELECT w.owner_id INTO v_ws_owner FROM public.workspaces w WHERE w.id = v_ws;
  v_caller_role := app_private.workspace_role(v_ws);

  IF TG_OP = 'DELETE' THEN
    IF OLD.user_id = v_ws_owner THEN
      RAISE EXCEPTION 'The workspace owner''s membership cannot be removed.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF OLD.user_id <> auth.uid() AND OLD.role IN ('owner','admin') AND v_caller_role IS DISTINCT FROM 'owner' THEN
      RAISE EXCEPTION 'Only the workspace owner can remove an admin.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.workspace_id IS DISTINCT FROM OLD.workspace_id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Membership rows cannot be moved to another workspace or user.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF OLD.user_id = auth.uid() AND v_caller_role IS DISTINCT FROM 'owner' THEN
      RAISE EXCEPTION 'You cannot change your own workspace role.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF OLD.role IN ('owner','admin') AND v_caller_role IS DISTINCT FROM 'owner' THEN
      RAISE EXCEPTION 'Only the workspace owner can change an admin''s role.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  -- INSERT and UPDATE: rules for the resulting role
  IF NEW.role = 'owner' AND NEW.user_id IS DISTINCT FROM v_ws_owner THEN
    RAISE EXCEPTION 'The owner role is reserved for the workspace owner.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW.role = 'owner' AND v_caller_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'Only the workspace owner can hold the owner role.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW.role = 'admin' AND v_caller_role IS DISTINCT FROM 'owner' THEN
    RAISE EXCEPTION 'Only the workspace owner can grant the admin role.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF TG_OP = 'INSERT' AND NEW.user_id = auth.uid() AND NEW.user_id IS DISTINCT FROM v_ws_owner THEN
    RAISE EXCEPTION 'You cannot add yourself to a workspace.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_workspace_members ON public.workspace_members;
CREATE TRIGGER trg_guard_workspace_members
  BEFORE INSERT OR UPDATE OR DELETE ON public.workspace_members
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_workspace_members();

-- 8d. workspaces: ownership transfer is a backend operation for now
CREATE OR REPLACE FUNCTION app_private.guard_workspaces()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NOT app_private.is_trusted_role() AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    RAISE EXCEPTION 'Workspace ownership cannot be changed from the client.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_workspaces ON public.workspaces;
CREATE TRIGGER trg_guard_workspaces
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_workspaces();

-- 8e. board_shares: clients may only write invitations; links are created
-- by the server-side RPC. No self-invites, no ownership grants.
CREATE OR REPLACE FUNCTION app_private.guard_board_shares()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.invited_email IS NOT NULL THEN
    NEW.invited_email := lower(btrim(NEW.invited_email));
  END IF;

  IF app_private.is_trusted_role() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.invited_by := auth.uid();
    NEW.accepted_at := NULL;
    IF NEW.access_type <> 'invite' THEN
      RAISE EXCEPTION 'Share links can only be created by the server.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NEW.user_id = auth.uid() THEN
      RAISE EXCEPTION 'You cannot invite yourself.' USING ERRCODE = 'insufficient_privilege';
    END IF;
  ELSE
    IF NEW.board_id IS DISTINCT FROM OLD.board_id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.access_type IS DISTINCT FROM OLD.access_type
       OR NEW.token_hash IS DISTINCT FROM OLD.token_hash
       OR NEW.invited_email IS DISTINCT FROM OLD.invited_email
       OR NEW.invited_by IS DISTINCT FROM OLD.invited_by
       OR NEW.accepted_at IS DISTINCT FROM OLD.accepted_at THEN
      RAISE EXCEPTION 'Only role, expiry and revocation of a share can be changed.'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  IF NEW.role NOT IN ('editor','viewer') THEN
    RAISE EXCEPTION 'Shares can only grant editor or viewer access.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_board_shares ON public.board_shares;
CREATE TRIGGER trg_guard_board_shares
  BEFORE INSERT OR UPDATE ON public.board_shares
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_board_shares();

REVOKE ALL ON FUNCTION app_private.guard_boards(), app_private.guard_board_element_parent(),
  app_private.guard_workspace_members(), app_private.guard_workspaces(),
  app_private.guard_board_shares() FROM PUBLIC, anon, authenticated;


-- ====================================================================
-- 9. Table privileges
-- ====================================================================
-- anon has no business with any of these tables; public sharing will be
-- served by a server route using service_role after token verification.
REVOKE ALL ON public.profiles, public.workspaces, public.workspace_members, public.boards,
  public.board_elements, public.board_shares, public.board_assets, public.local_id_mappings
FROM anon;

-- board_shares: token_hash is never readable or writable by clients.
-- Clients must select explicit columns (select('*') will be refused).
REVOKE ALL ON public.board_shares FROM authenticated;
GRANT SELECT (id, board_id, user_id, role, access_type, expires_at, revoked_at,
              created_at, invited_email, invited_by, accepted_at)
  ON public.board_shares TO authenticated;
GRANT INSERT (board_id, user_id, role, access_type, expires_at, invited_email)
  ON public.board_shares TO authenticated;
GRANT UPDATE (role, expires_at, revoked_at) ON public.board_shares TO authenticated;
GRANT DELETE ON public.board_shares TO authenticated;

-- board_assets rows are immutable from the client
REVOKE UPDATE ON public.board_assets FROM authenticated;


-- ====================================================================
-- 10. Row Level Security policies (replaced). All apply TO authenticated.
-- ====================================================================

-- ---- profiles ------------------------------------------------------
DROP POLICY IF EXISTS "Users can read own profile"   ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "p211 profiles select own"     ON public.profiles;
DROP POLICY IF EXISTS "p211 profiles update own"     ON public.profiles;

CREATE POLICY "p211 profiles select own" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "p211 profiles update own" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- ---- workspaces ----------------------------------------------------
DROP POLICY IF EXISTS "Workspace members can view workspace"  ON public.workspaces;
DROP POLICY IF EXISTS "Users can create personal workspace"   ON public.workspaces;
DROP POLICY IF EXISTS "Workspace owners can update workspace" ON public.workspaces;
DROP POLICY IF EXISTS "Workspace owners can delete workspace" ON public.workspaces;
DROP POLICY IF EXISTS "p211 workspaces select" ON public.workspaces;
DROP POLICY IF EXISTS "p211 workspaces insert" ON public.workspaces;
DROP POLICY IF EXISTS "p211 workspaces update" ON public.workspaces;
DROP POLICY IF EXISTS "p211 workspaces delete" ON public.workspaces;

-- owner_id check is inline so INSERT ... RETURNING works (a STABLE helper
-- cannot see the row being inserted by the same statement).
CREATE POLICY "p211 workspaces select" ON public.workspaces
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR app_private.workspace_role(id) IS NOT NULL);
CREATE POLICY "p211 workspaces insert" ON public.workspaces
  FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "p211 workspaces update" ON public.workspaces
  FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "p211 workspaces delete" ON public.workspaces
  FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- ---- workspace_members ---------------------------------------------
DROP POLICY IF EXISTS "Workspace members can view membership" ON public.workspace_members;
DROP POLICY IF EXISTS "Workspace owners can manage members"   ON public.workspace_members;
DROP POLICY IF EXISTS "p211 members select" ON public.workspace_members;
DROP POLICY IF EXISTS "p211 members insert" ON public.workspace_members;
DROP POLICY IF EXISTS "p211 members update" ON public.workspace_members;
DROP POLICY IF EXISTS "p211 members delete" ON public.workspace_members;

CREATE POLICY "p211 members select" ON public.workspace_members
  FOR SELECT TO authenticated USING (app_private.workspace_role(workspace_id) IS NOT NULL);
CREATE POLICY "p211 members insert" ON public.workspace_members
  FOR INSERT TO authenticated WITH CHECK (app_private.can_manage_workspace(workspace_id));
CREATE POLICY "p211 members update" ON public.workspace_members
  FOR UPDATE TO authenticated
  USING (app_private.can_manage_workspace(workspace_id))
  WITH CHECK (app_private.can_manage_workspace(workspace_id));
CREATE POLICY "p211 members delete" ON public.workspace_members
  FOR DELETE TO authenticated
  USING (app_private.can_manage_workspace(workspace_id) OR user_id = auth.uid());

-- ---- boards --------------------------------------------------------
DROP POLICY IF EXISTS "Authorized users can view board"          ON public.boards;
DROP POLICY IF EXISTS "Workspace members can create boards"      ON public.boards;
DROP POLICY IF EXISTS "Board editors and owners can update board" ON public.boards;
DROP POLICY IF EXISTS "Board owners can delete board"            ON public.boards;
DROP POLICY IF EXISTS "p211 boards select" ON public.boards;
DROP POLICY IF EXISTS "p211 boards insert" ON public.boards;
DROP POLICY IF EXISTS "p211 boards update" ON public.boards;
DROP POLICY IF EXISTS "p211 boards delete" ON public.boards;

-- Same rule as app_private.can_read_board(), written against the row's own
-- columns so INSERT ... RETURNING can see the new board.
CREATE POLICY "p211 boards select" ON public.boards
  FOR SELECT TO authenticated
  USING (app_private.workspace_role(workspace_id) IS NOT NULL
         OR app_private.board_invite_role(id) IS NOT NULL);
CREATE POLICY "p211 boards insert" ON public.boards
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND app_private.can_create_board_in(workspace_id));
CREATE POLICY "p211 boards update" ON public.boards
  FOR UPDATE TO authenticated
  USING (app_private.can_edit_board(id))
  WITH CHECK (app_private.workspace_role(workspace_id) IS NOT NULL
              OR app_private.board_invite_role(id) IS NOT NULL);
  -- Owner / workspace / parent changes are governed by trg_guard_boards.
CREATE POLICY "p211 boards delete" ON public.boards
  FOR DELETE TO authenticated USING (app_private.is_board_owner(id));

-- ---- board_elements ------------------------------------------------
DROP POLICY IF EXISTS "Authorized users can view board elements" ON public.board_elements;
DROP POLICY IF EXISTS "Authorized editors can insert elements"   ON public.board_elements;
DROP POLICY IF EXISTS "Authorized editors can update elements"   ON public.board_elements;
DROP POLICY IF EXISTS "Authorized editors can delete elements"   ON public.board_elements;
DROP POLICY IF EXISTS "p211 elements select" ON public.board_elements;
DROP POLICY IF EXISTS "p211 elements insert" ON public.board_elements;
DROP POLICY IF EXISTS "p211 elements update" ON public.board_elements;
DROP POLICY IF EXISTS "p211 elements delete" ON public.board_elements;

CREATE POLICY "p211 elements select" ON public.board_elements
  FOR SELECT TO authenticated USING (app_private.can_read_board(board_id));
CREATE POLICY "p211 elements insert" ON public.board_elements
  FOR INSERT TO authenticated WITH CHECK (app_private.can_edit_board(board_id));
CREATE POLICY "p211 elements update" ON public.board_elements
  FOR UPDATE TO authenticated
  USING (app_private.can_edit_board(board_id))
  WITH CHECK (app_private.can_edit_board(board_id));
CREATE POLICY "p211 elements delete" ON public.board_elements
  FOR DELETE TO authenticated USING (app_private.can_edit_board(board_id));

-- ---- board_shares --------------------------------------------------
DROP POLICY IF EXISTS "Authorized users can view share records" ON public.board_shares;
DROP POLICY IF EXISTS "Board owners can manage share records"   ON public.board_shares;
DROP POLICY IF EXISTS "p211 shares select" ON public.board_shares;
DROP POLICY IF EXISTS "p211 shares insert" ON public.board_shares;
DROP POLICY IF EXISTS "p211 shares update" ON public.board_shares;
DROP POLICY IF EXISTS "p211 shares delete" ON public.board_shares;

-- Managers see every share record of their boards; anyone else sees only
-- their own invitation. token_hash is excluded by column privileges.
CREATE POLICY "p211 shares select" ON public.board_shares
  FOR SELECT TO authenticated
  USING (app_private.can_manage_board(board_id) OR user_id = auth.uid());
CREATE POLICY "p211 shares insert" ON public.board_shares
  FOR INSERT TO authenticated WITH CHECK (app_private.can_manage_board(board_id));
CREATE POLICY "p211 shares update" ON public.board_shares
  FOR UPDATE TO authenticated
  USING (app_private.can_manage_board(board_id))
  WITH CHECK (app_private.can_manage_board(board_id));
CREATE POLICY "p211 shares delete" ON public.board_shares
  FOR DELETE TO authenticated USING (app_private.can_manage_board(board_id));

-- ---- board_assets --------------------------------------------------
DROP POLICY IF EXISTS "Authorized users can view asset metadata" ON public.board_assets;
DROP POLICY IF EXISTS "Authorized editors can upload assets"     ON public.board_assets;
DROP POLICY IF EXISTS "Authorized editors can delete assets"     ON public.board_assets;
DROP POLICY IF EXISTS "p211 assets select" ON public.board_assets;
DROP POLICY IF EXISTS "p211 assets insert" ON public.board_assets;
DROP POLICY IF EXISTS "p211 assets delete" ON public.board_assets;

CREATE POLICY "p211 assets select" ON public.board_assets
  FOR SELECT TO authenticated USING (app_private.can_read_board(board_id));
CREATE POLICY "p211 assets insert" ON public.board_assets
  FOR INSERT TO authenticated WITH CHECK (app_private.can_edit_board(board_id));
CREATE POLICY "p211 assets delete" ON public.board_assets
  FOR DELETE TO authenticated USING (app_private.can_edit_board(board_id));

-- ---- local_id_mappings ---------------------------------------------
DROP POLICY IF EXISTS "Users can manage own ID mappings" ON public.local_id_mappings;
DROP POLICY IF EXISTS "p211 id mappings own" ON public.local_id_mappings;

CREATE POLICY "p211 id mappings own" ON public.local_id_mappings
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());


-- ====================================================================
-- 11. Storage: private bucket, no SVG, policies follow board permissions
-- ====================================================================
UPDATE storage.buckets
SET public = false,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif', 'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'video/x-matroska', 'video/x-msvideo', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', 'audio/x-m4a', 'audio/flac', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'text/plain', 'text/csv', 'text/markdown', 'application/rtf', 'application/zip', 'application/x-zip-compressed', 'application/octet-stream']
WHERE id = 'board-assets';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
SELECT 'board-assets', 'board-assets', false, 52428800,
       ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif', 'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'video/x-matroska', 'video/x-msvideo', 'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', 'audio/x-m4a', 'audio/flac', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'text/plain', 'text/csv', 'text/markdown', 'application/rtf', 'application/zip', 'application/x-zip-compressed', 'application/octet-stream']
WHERE NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'board-assets');

DROP POLICY IF EXISTS "Board viewers can view storage assets"   ON storage.objects;
DROP POLICY IF EXISTS "Board editors can upload storage assets" ON storage.objects;
DROP POLICY IF EXISTS "Board editors can delete storage assets" ON storage.objects;
DROP POLICY IF EXISTS "p211 board assets read"   ON storage.objects;
DROP POLICY IF EXISTS "p211 board assets insert" ON storage.objects;
DROP POLICY IF EXISTS "p211 board assets update" ON storage.objects;
DROP POLICY IF EXISTS "p211 board assets delete" ON storage.objects;

CREATE POLICY "p211 board assets read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'board-assets'
         AND app_private.can_read_board(app_private.storage_board_id(name)));

CREATE POLICY "p211 board assets insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'board-assets'
              AND app_private.can_edit_board(app_private.storage_board_id(name)));

-- Needed by uploadBoardAsset(..., { upsert: true }) when overwriting
CREATE POLICY "p211 board assets update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'board-assets'
         AND app_private.can_edit_board(app_private.storage_board_id(name)))
  WITH CHECK (bucket_id = 'board-assets'
              AND app_private.can_edit_board(app_private.storage_board_id(name)));

CREATE POLICY "p211 board assets delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'board-assets'
         AND app_private.can_edit_board(app_private.storage_board_id(name)));


-- ====================================================================
-- 12. Server-side share-token architecture (NOT activated)
--
--   create_board_share_link  - a board manager mints a link. The raw
--     token is returned exactly once; only its SHA-256 hash is stored.
--     EXECUTE is deliberately NOT granted to clients yet.
--   resolve_share_token      - service_role only. A future Next.js route
--     (/share/[token]) calls it with the service key, gets back
--     (board_id, role) for a valid, unrevoked, unexpired link, and then
--     serves that board's data itself. No RLS policy honours links, so a
--     token never unlocks data through the browser-facing API.
-- ====================================================================
CREATE OR REPLACE FUNCTION public.create_board_share_link(
  p_board_id UUID,
  p_role TEXT DEFAULT 'viewer',
  p_expires_at TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (share_id UUID, token TEXT, expires_at TIMESTAMPTZ)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_token TEXT;
  v_id UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT app_private.can_manage_board(p_board_id) THEN
    RAISE EXCEPTION 'Not allowed to create share links for this board.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF p_role NOT IN ('viewer','editor') THEN
    RAISE EXCEPTION 'Share links can grant viewer or editor access only.'
      USING ERRCODE = 'check_violation';
  END IF;
  IF p_expires_at IS NOT NULL AND p_expires_at <= now() THEN
    RAISE EXCEPTION 'Expiry must be in the future.' USING ERRCODE = 'check_violation';
  END IF;

  -- 2 x gen_random_uuid() = 64 hex chars, 244 bits from the CSPRNG
  v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  INSERT INTO public.board_shares (board_id, role, access_type, token_hash, expires_at, invited_by)
  VALUES (p_board_id, p_role, 'link', app_private.hash_share_token(v_token), p_expires_at, auth.uid())
  RETURNING id INTO v_id;

  share_id := v_id;
  token := v_token;
  expires_at := p_expires_at;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_share_token(p_token TEXT)
RETURNS TABLE (share_id UUID, board_id UUID, role TEXT, expires_at TIMESTAMPTZ)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT bs.id, bs.board_id, bs.role, bs.expires_at
  FROM public.board_shares bs
  WHERE p_token ~ '^[0-9a-f]{64}$'
    AND bs.token_hash = app_private.hash_share_token(p_token)
    AND bs.access_type = 'link'
    AND bs.role IN ('viewer','editor')
    AND bs.revoked_at IS NULL
    AND (bs.expires_at IS NULL OR bs.expires_at > now())
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION public.create_board_share_link(UUID, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.resolve_share_token(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_share_token(TEXT) TO service_role;
-- To let board managers mint links once the /share route exists:
--   GRANT EXECUTE ON FUNCTION public.create_board_share_link(UUID, TEXT, TIMESTAMPTZ) TO authenticated;


-- >>>>>>>>>>>>>>>>>>>> Super Admin access rules (from 20261120000000_super_admin_schema.sql, section 6)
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


-- >>>>>>>>>>>>>>>>>>>> 20261121000000_board_elements_sort_order.sql
-- ====================================================================
-- Phase 2.11 — Column child ordering as a real column
-- Versioned Migration: 20261121000000_board_elements_sort_order.sql
--
-- The app kept a column child's position inside content->'order'. It now
-- writes board_elements.sort_order. Existing rows are backfilled from
-- content; content itself is left untouched, and the app still reads the
-- legacy key as a fallback. No rows are deleted.
-- ====================================================================

ALTER TABLE public.board_elements ADD COLUMN IF NOT EXISTS sort_order INTEGER;

UPDATE public.board_elements
SET sort_order = (content->>'order')::integer
WHERE sort_order IS NULL
  AND content ? 'order'
  AND content->>'order' ~ '^-?[0-9]{1,9}$';

CREATE INDEX IF NOT EXISTS idx_board_elements_parent_order
  ON public.board_elements (parent_id, sort_order)
  WHERE parent_id IS NOT NULL;


-- >>>>>>>>>>>>>>>>>>>> 20261122000000_board_comments.sql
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


-- >>>>>>>>>>>>>>>>>>>> 20261123000000_board_elements_more_types.sql
-- ====================================================================
-- Allow the card types from the toolbar's "More" menu in board_elements
-- Versioned Migration: 20261123000000_board_elements_more_types.sql
--
-- Widens the type CHECK constraint; it only adds allowed values, so every
-- existing row still satisfies it. No data is changed.
-- ====================================================================
DO $$
DECLARE
  c RECORD;
BEGIN
  -- Drop whichever CHECK constraint currently restricts board_elements.type
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.board_elements'::regclass
      AND contype = 'c'
      -- Postgres stores IN (...) as "type = ANY (ARRAY['note'::text, ...])",
      -- so match on the column and a known value rather than the IN keyword
      AND pg_get_constraintdef(oid) ILIKE '%(type%'
      AND pg_get_constraintdef(oid) ILIKE '%''note''%'
  LOOP
    EXECUTE format('ALTER TABLE public.board_elements DROP CONSTRAINT %I', c.conname);
  END LOOP;
END
$$;

-- 'file' is included here too: when this repair script is re-run, the
-- database already holds File cards and a list without it would fail
ALTER TABLE public.board_elements
  ADD CONSTRAINT board_elements_type_check CHECK (type IN (
    'note', 'link', 'todo', 'column', 'image', 'board', 'line', 'draw',
    'sketch', 'color', 'document', 'audio', 'video', 'map', 'heading', 'table',
    'file'
  ));


-- >>>>>>>>>>>>>>>>>>>> 20261124000000_board_elements_file_type.sql
-- ====================================================================
-- Allow File cards (dropped PDF / Word / Excel / PowerPoint / other files)
-- Versioned Migration: 20261124000000_board_elements_file_type.sql
--
-- Widens the type CHECK constraint by one value; every existing row still
-- satisfies it. No data is changed.
--
-- The file itself is NOT uploaded: it stays in the creating browser's
-- IndexedDB. The app strips blob: URLs before syncing (elementMapping.ts),
-- so the cloud row only holds the name, type, size and text preview.
-- ====================================================================
DO $$
DECLARE
  c RECORD;
BEGIN
  -- Drop whichever CHECK constraint currently restricts board_elements.type
  -- (Postgres stores IN (...) as "type = ANY (ARRAY[...])")
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.board_elements'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%(type%'
      AND pg_get_constraintdef(oid) ILIKE '%''note''%'
  LOOP
    EXECUTE format('ALTER TABLE public.board_elements DROP CONSTRAINT %I', c.conname);
  END LOOP;
END
$$;

ALTER TABLE public.board_elements
  ADD CONSTRAINT board_elements_type_check CHECK (type IN (
    'note', 'link', 'todo', 'column', 'image', 'board', 'line', 'draw',
    'sketch', 'color', 'document', 'audio', 'video', 'map', 'heading', 'table',
    'file'
  ));


-- >>>>>>>>>>>>>>>>>>>> 20261125000000_user_activity_logs.sql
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

