-- ====================================================================
-- Phase 2.11 — Milanote Clone: Authentication & Cloud Database Schema
-- Versioned Migration: 20261119000000_phase2_11_schema.sql
-- ====================================================================

-- 1. Enable required PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ====================================================================
-- 2. User Profiles Table (extends auth.users)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Auto-create profile on signup trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    display_name = EXCLUDED.display_name,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ====================================================================
-- 3. Workspaces & Workspace Membership Tables
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_workspaces_owner_id ON public.workspaces(owner_id);

CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_workspace_member UNIQUE (workspace_id, user_id)
);

ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON public.workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members(user_id);

-- ====================================================================
-- 4. Boards Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.boards(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Untitled Board',
  slug TEXT NOT NULL DEFAULT 'untitled-board',
  template_id TEXT NOT NULL DEFAULT 'empty',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_boards_workspace ON public.boards(workspace_id);
CREATE INDEX IF NOT EXISTS idx_boards_owner ON public.boards(owner_id);
CREATE INDEX IF NOT EXISTS idx_boards_parent ON public.boards(parent_id);

-- ====================================================================
-- 5. Board Elements Table (polymorphic elements & connectors)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.board_elements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.board_elements(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('note', 'link', 'todo', 'column', 'image', 'board', 'line', 'draw')),
  position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
  position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
  width DOUBLE PRECISION NOT NULL DEFAULT 240,
  height DOUBLE PRECISION NOT NULL DEFAULT 180,
  z_index INTEGER NOT NULL DEFAULT 1,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.board_elements ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_elements_board ON public.board_elements(board_id);
CREATE INDEX IF NOT EXISTS idx_elements_parent ON public.board_elements(parent_id);
CREATE INDEX IF NOT EXISTS idx_elements_type ON public.board_elements(type);

-- ====================================================================
-- 6. Board Sharing & Access Control Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.board_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  access_type TEXT NOT NULL CHECK (access_type IN ('invite', 'link', 'domain', 'public')),
  token_hash TEXT,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.board_shares ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_board_shares_board ON public.board_shares(board_id);
CREATE INDEX IF NOT EXISTS idx_board_shares_user ON public.board_shares(user_id);
CREATE INDEX IF NOT EXISTS idx_board_shares_token_hash ON public.board_shares(token_hash);

-- ====================================================================
-- 7. Board Image Assets Metadata Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.board_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.board_assets ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_board_assets_board ON public.board_assets(board_id);

-- ====================================================================
-- 8. Local-to-Cloud Migration ID Mapping Table
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.local_id_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('board', 'element', 'asset')),
  local_id TEXT NOT NULL,
  cloud_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_local_id_mapping UNIQUE (user_id, entity_type, local_id)
);

ALTER TABLE public.local_id_mappings ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_local_id_mappings_lookup ON public.local_id_mappings(user_id, entity_type, local_id);

-- ====================================================================
-- 9. Row Level Security Helper Functions (Non-recursive)
-- ====================================================================
CREATE OR REPLACE FUNCTION public.is_workspace_member(check_workspace_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = check_workspace_id AND user_id = check_user_id
  ) OR EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = check_workspace_id AND owner_id = check_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.can_read_board(check_board_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    -- 1. User is direct board owner
    SELECT 1 FROM public.boards
    WHERE id = check_board_id AND owner_id = check_user_id
  ) OR EXISTS (
    -- 2. User is member of the parent workspace
    SELECT 1 FROM public.boards b
    JOIN public.workspace_members wm ON wm.workspace_id = b.workspace_id
    WHERE b.id = check_board_id AND wm.user_id = check_user_id
  ) OR EXISTS (
    -- 3. User has explicit unrevoked collaborator access
    SELECT 1 FROM public.board_shares bs
    WHERE bs.board_id = check_board_id
      AND bs.user_id = check_user_id
      AND bs.revoked_at IS NULL
      AND (bs.expires_at IS NULL OR bs.expires_at > timezone('utc'::text, now()))
  ) OR EXISTS (
    -- 4. Board has public link access enabled
    SELECT 1 FROM public.board_shares bs
    WHERE bs.board_id = check_board_id
      AND bs.access_type IN ('public', 'link')
      AND bs.revoked_at IS NULL
      AND (bs.expires_at IS NULL OR bs.expires_at > timezone('utc'::text, now()))
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_board(check_board_id UUID, check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    -- 1. User is direct board owner
    SELECT 1 FROM public.boards
    WHERE id = check_board_id AND owner_id = check_user_id
  ) OR EXISTS (
    -- 2. User is workspace owner or admin
    SELECT 1 FROM public.boards b
    JOIN public.workspaces w ON w.id = b.workspace_id
    WHERE b.id = check_board_id AND w.owner_id = check_user_id
  ) OR EXISTS (
    -- 3. User is workspace editor member
    SELECT 1 FROM public.boards b
    JOIN public.workspace_members wm ON wm.workspace_id = b.workspace_id
    WHERE b.id = check_board_id AND wm.user_id = check_user_id AND wm.role IN ('owner', 'admin', 'member')
  ) OR EXISTS (
    -- 4. User has explicit unrevoked editor role in board_shares
    SELECT 1 FROM public.board_shares bs
    WHERE bs.board_id = check_board_id
      AND bs.user_id = check_user_id
      AND bs.role IN ('owner', 'editor')
      AND bs.revoked_at IS NULL
      AND (bs.expires_at IS NULL OR bs.expires_at > timezone('utc'::text, now()))
  );
$$;

-- ====================================================================
-- 10. Row Level Security Policies
-- ====================================================================

-- Profiles Policies
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Workspaces Policies
CREATE POLICY "Workspace members can view workspace"
  ON public.workspaces FOR SELECT
  USING (public.is_workspace_member(id, auth.uid()));

CREATE POLICY "Users can create personal workspace"
  ON public.workspaces FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Workspace owners can update workspace"
  ON public.workspaces FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Workspace owners can delete workspace"
  ON public.workspaces FOR DELETE
  USING (auth.uid() = owner_id);

-- Workspace Members Policies
CREATE POLICY "Workspace members can view membership"
  ON public.workspace_members FOR SELECT
  USING (public.is_workspace_member(workspace_id, auth.uid()));

CREATE POLICY "Workspace owners can manage members"
  ON public.workspace_members FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.workspaces
      WHERE id = workspace_id AND owner_id = auth.uid()
    )
  );

-- Boards Policies
CREATE POLICY "Authorized users can view board"
  ON public.boards FOR SELECT
  USING (public.can_read_board(id, auth.uid()));

CREATE POLICY "Workspace members can create boards"
  ON public.boards FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id AND
    public.is_workspace_member(workspace_id, auth.uid())
  );

CREATE POLICY "Board editors and owners can update board"
  ON public.boards FOR UPDATE
  USING (public.can_edit_board(id, auth.uid()));

CREATE POLICY "Board owners can delete board"
  ON public.boards FOR DELETE
  USING (auth.uid() = owner_id);

-- Board Elements Policies
CREATE POLICY "Authorized users can view board elements"
  ON public.board_elements FOR SELECT
  USING (public.can_read_board(board_id, auth.uid()));

CREATE POLICY "Authorized editors can insert elements"
  ON public.board_elements FOR INSERT
  WITH CHECK (public.can_edit_board(board_id, auth.uid()));

CREATE POLICY "Authorized editors can update elements"
  ON public.board_elements FOR UPDATE
  USING (public.can_edit_board(board_id, auth.uid()));

CREATE POLICY "Authorized editors can delete elements"
  ON public.board_elements FOR DELETE
  USING (public.can_edit_board(board_id, auth.uid()));

-- Board Shares Policies
CREATE POLICY "Authorized users can view share records"
  ON public.board_shares FOR SELECT
  USING (public.can_read_board(board_id, auth.uid()));

CREATE POLICY "Board owners can manage share records"
  ON public.board_shares FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.boards
      WHERE id = board_id AND owner_id = auth.uid()
    )
  );

-- Board Assets Policies
CREATE POLICY "Authorized users can view asset metadata"
  ON public.board_assets FOR SELECT
  USING (public.can_read_board(board_id, auth.uid()));

CREATE POLICY "Authorized editors can upload assets"
  ON public.board_assets FOR INSERT
  WITH CHECK (public.can_edit_board(board_id, auth.uid()));

CREATE POLICY "Authorized editors can delete assets"
  ON public.board_assets FOR DELETE
  USING (public.can_edit_board(board_id, auth.uid()));

-- Local ID Mappings Policies
CREATE POLICY "Users can manage own ID mappings"
  ON public.local_id_mappings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ====================================================================
-- 11. Storage Bucket & Storage Security Policies
-- ====================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'board-assets',
  'board-assets',
  false,
  15728640, -- 15MB
  ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 15728640,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml'];

-- Storage RLS on storage.objects
CREATE POLICY "Board viewers can view storage assets"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'board-assets' AND
    public.can_read_board((split_part(name, '/', 1))::uuid, auth.uid())
  );

CREATE POLICY "Board editors can upload storage assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'board-assets' AND
    public.can_edit_board((split_part(name, '/', 1))::uuid, auth.uid())
  );

CREATE POLICY "Board editors can delete storage assets"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'board-assets' AND
    public.can_edit_board((split_part(name, '/', 1))::uuid, auth.uid())
  );
