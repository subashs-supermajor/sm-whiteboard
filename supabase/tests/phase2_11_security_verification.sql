-- ====================================================================
-- Phase 2.11 — read-only verification queries
-- Run in the Supabase SQL editor after applying
-- 20261120000000_phase2_11_security_fixes.sql. Nothing here writes.
-- Each query should return ZERO rows unless noted.
-- ====================================================================

-- 1. Constraints still NOT VALID (existing rows violate them)
SELECT conrelid::regclass AS table_name, conname
FROM pg_constraint
WHERE NOT convalidated AND connamespace = 'public'::regnamespace;

-- 2. Rows behind each NOT VALID constraint
SELECT 'cross-workspace nested board' AS problem, c.id, c.workspace_id, p.workspace_id AS parent_workspace
FROM public.boards c JOIN public.boards p ON p.id = c.parent_id
WHERE c.workspace_id <> p.workspace_id;

SELECT 'column child on another board' AS problem, c.id, c.board_id, p.board_id AS parent_board
FROM public.board_elements c JOIN public.board_elements p ON p.id = c.parent_id
WHERE c.board_id <> p.board_id;

SELECT 'element parent is not a column' AS problem, c.id, p.type AS parent_type
FROM public.board_elements c JOIN public.board_elements p ON p.id = c.parent_id
WHERE p.type <> 'column';

SELECT 'share row needs review' AS problem, id, board_id, role, access_type,
       (token_hash IS NOT NULL AND token_hash !~ '^[0-9a-f]{64}$') AS token_not_a_sha256_hex
FROM public.board_shares
WHERE role NOT IN ('editor','viewer')
   OR access_type NOT IN ('invite','link')
   OR (token_hash IS NOT NULL AND token_hash !~ '^[0-9a-f]{64}$');

SELECT 'asset row needs review' AS problem, id, board_id, storage_path, mime_type, file_size
FROM public.board_assets
WHERE lower(mime_type) NOT IN ('image/png','image/jpeg','image/jpg','image/webp','image/gif')
   OR storage_path NOT LIKE board_id::text || '/%'
   OR file_size <= 0 OR file_size > 15728640;

-- 3. Storage: bucket must be private and must not allow SVG (expect 1 row, ok = true)
SELECT id, public, allowed_mime_types,
       (public = false AND NOT ('image/svg+xml' = ANY (allowed_mime_types))) AS ok
FROM storage.buckets WHERE id = 'board-assets';

-- 4. SVG objects already stored (review / delete manually)
SELECT name, metadata->>'mimetype' AS mimetype, created_at
FROM storage.objects
WHERE bucket_id = 'board-assets'
  AND (lower(metadata->>'mimetype') = 'image/svg+xml' OR lower(name) LIKE '%.svg');

-- 5. Objects whose path is not "<board-uuid>/<file>" (unreachable under the new policies)
SELECT name FROM storage.objects
WHERE bucket_id = 'board-assets' AND app_private.storage_board_id(name) IS NULL;

-- 6. Every policy on the protected tables. Anything not prefixed "p211 "
--    was not created by this migration: review it (permissive policies OR together).
SELECT schemaname, tablename, policyname, roles, cmd
FROM pg_policies
WHERE (schemaname = 'public' AND tablename IN ('profiles','workspaces','workspace_members','boards',
        'board_elements','board_shares','board_assets','local_id_mappings'))
   OR (schemaname = 'storage' AND tablename = 'objects')
ORDER BY schemaname, tablename, policyname;

-- 7. RLS must be enabled on every app table (expect zero rows)
SELECT relname FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'
  AND relname IN ('profiles','workspaces','workspace_members','boards','board_elements',
                  'board_shares','board_assets','local_id_mappings')
  AND NOT relrowsecurity;

-- 8. SECURITY DEFINER functions reachable by clients (expect zero rows)
SELECT n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) AS args,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE p.prosecdef AND n.nspname = 'public'
  AND (has_function_privilege('anon', p.oid, 'EXECUTE')
       OR has_function_privilege('authenticated', p.oid, 'EXECUTE'));

-- 9. Clients must not be able to read token_hash (expect zero rows)
SELECT grantee, privilege_type
FROM information_schema.column_privileges
WHERE table_schema = 'public' AND table_name = 'board_shares' AND column_name = 'token_hash'
  AND grantee IN ('anon', 'authenticated', 'PUBLIC');

-- 10. app_private must not be exposed through the Data API.
--     Check Dashboard > Project Settings > API > "Exposed schemas":
--     it must NOT list app_private.

-- 11. Workspaces whose owner has no workspace_members row (informational;
--     access no longer depends on it)
SELECT w.id, w.owner_id FROM public.workspaces w
WHERE NOT EXISTS (SELECT 1 FROM public.workspace_members m
                  WHERE m.workspace_id = w.id AND m.user_id = w.owner_id);
