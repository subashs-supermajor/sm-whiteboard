-- ====================================================================
-- Phase 2.11 security tests
--
-- Runs entirely inside one transaction and ends with ROLLBACK: it leaves
-- no data behind. Run it as the `postgres` role (Supabase SQL editor, or
-- psql against a local/branch database) AFTER both migrations.
-- Do NOT run it against production unless you accept the brief locks.
--
-- Each check prints a NOTICE "PASS ..." or "FAIL ...". The script ends
-- by raising an exception if any check failed.
-- ====================================================================
BEGIN;

-- --------------------------------------------------------------------
-- Test harness (created inside the transaction, rolled back at the end)
-- --------------------------------------------------------------------
CREATE SCHEMA tests;
GRANT USAGE ON SCHEMA tests TO anon, authenticated, service_role;

-- Run a statement; return affected/returned row count, or -1 on error.
-- Writes are always rolled back, so fixtures stay unchanged.
CREATE FUNCTION tests.try_rows(p_sql TEXT) RETURNS INT
LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
    DECLARE n INT;
    BEGIN
      GET DIAGNOSTICS n = ROW_COUNT;
      RAISE EXCEPTION USING ERRCODE = 'P0099', MESSAGE = n::text;
    END;
  EXCEPTION
    WHEN SQLSTATE 'P0099' THEN
      PERFORM set_config('tests.last_error', '', true);
      RETURN SQLERRM::int;
    WHEN OTHERS THEN
      PERFORM set_config('tests.last_error', SQLSTATE || ': ' || SQLERRM, true);
      RETURN -1;
  END;
END;
$$;

CREATE FUNCTION tests.record(p_label TEXT, p_ok BOOLEAN, p_detail TEXT) RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  IF p_ok THEN
    PERFORM set_config('tests.passed', (COALESCE(NULLIF(current_setting('tests.passed', true), ''), '0')::int + 1)::text, true);
    RAISE NOTICE 'PASS  %  %', p_label, COALESCE(p_detail, '');
  ELSE
    PERFORM set_config('tests.failed', (COALESCE(NULLIF(current_setting('tests.failed', true), ''), '0')::int + 1)::text, true);
    RAISE NOTICE 'FAIL  %  %', p_label, COALESCE(p_detail, '');
  END IF;
END;
$$;

-- Expect exactly p_expected rows (or > 0 when p_expected is NULL)
CREATE FUNCTION tests.expect(p_label TEXT, p_sql TEXT, p_expected INT DEFAULT NULL) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE n INT := tests.try_rows(p_sql);
BEGIN
  PERFORM tests.record(p_label,
    CASE WHEN p_expected IS NULL THEN n > 0 ELSE n = p_expected END,
    format('(rows=%s, expected=%s) %s', n, COALESCE(p_expected::text, '>0'),
           current_setting('tests.last_error', true)));
END;
$$;

-- Expect the statement to be refused: 0 rows, or an authorisation /
-- integrity error. Syntax / missing-object errors count as FAIL so a
-- broken test cannot pass by accident.
CREATE FUNCTION tests.denied(p_label TEXT, p_sql TEXT) RETURNS VOID
LANGUAGE plpgsql AS $$
DECLARE
  n INT := tests.try_rows(p_sql);
  err TEXT := current_setting('tests.last_error', true);
BEGIN
  PERFORM tests.record(p_label,
    n = 0 OR (n = -1 AND left(err, 5) NOT IN ('42601','42P01','42703','42883','22P02','42804')),
    format('(rows=%s) %s', n, err));
END;
$$;

CREATE FUNCTION tests.login(p_user UUID) RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', p_user::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  PERFORM set_config('role', 'authenticated', true);
END;
$$;

CREATE FUNCTION tests.login_anon() RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
  PERFORM set_config('role', 'anon', true);
END;
$$;

CREATE FUNCTION tests.login_service() RETURNS VOID
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);
  PERFORM set_config('role', 'service_role', true);
END;
$$;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA tests TO anon, authenticated, service_role;

-- --------------------------------------------------------------------
-- Fixtures (inserted as postgres, which bypasses RLS)
--   a1 workspace owner of W1        a6 invited viewer on B1
--   a2 W1 admin                     a7 outsider, owns W2 / B2
--   a3 W1 member, owner of B1, B1c  a8 invite on B1 revoked
--   a4 W1 viewer                    a9 invite on B1 expired
--   a5 invited editor on B1         ab brand-new user
-- --------------------------------------------------------------------
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'wsowner@test.local',  '{"full_name":"WS Owner"}'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin@test.local',    '{}'),
  ('00000000-0000-0000-0000-0000000000a3', 'member@test.local',   '{"full_name":"Member"}'),
  ('00000000-0000-0000-0000-0000000000a4', 'wsviewer@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000a5', 'editor@test.local',   '{}'),
  ('00000000-0000-0000-0000-0000000000a6', 'viewer@test.local',   '{}'),
  ('00000000-0000-0000-0000-0000000000a7', 'outsider@test.local', '{}'),
  ('00000000-0000-0000-0000-0000000000a8', 'revoked@test.local',  '{}'),
  ('00000000-0000-0000-0000-0000000000a9', 'expired@test.local',  '{}'),
  ('00000000-0000-0000-0000-0000000000ab', 'new@test.local',      '{}');

INSERT INTO public.workspaces (id, name, slug, owner_id) VALUES
  ('11111111-1111-1111-1111-111111111111', 'W1', 'w1', '00000000-0000-0000-0000-0000000000a1'),
  ('22222222-2222-2222-2222-222222222222', 'W2', 'w2', '00000000-0000-0000-0000-0000000000a7');

-- Note: a1 deliberately has NO workspace_members row, to prove the
-- workspace owner's access does not depend on one.
INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a2', 'admin'),
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a3', 'member'),
  ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a4', 'viewer'),
  ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000a7', 'owner');

INSERT INTO public.boards (id, workspace_id, owner_id, parent_id, title) VALUES
  ('b1000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a3', NULL, 'B1'),
  ('b1000000-0000-0000-0000-0000000000c1', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a3', 'b1000000-0000-0000-0000-000000000001', 'B1 child'),
  ('b3000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a1', NULL, 'B3'),
  ('b2000000-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000a7', NULL, 'B2');

INSERT INTO public.board_elements (id, board_id, parent_id, type, content) VALUES
  ('e1000000-0000-0000-0000-0000000000c0', 'b1000000-0000-0000-0000-000000000001', NULL, 'column', '{"title":"Col"}'),
  ('e1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-0000000000c0', 'note', '{"text":"in column"}'),
  ('e1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000001', NULL, 'note', '{"text":"loose"}'),
  ('e2000000-0000-0000-0000-0000000000c0', 'b2000000-0000-0000-0000-000000000002', NULL, 'column', '{"title":"Other col"}');

-- Shares on B1. Link tokens: 'aa..a', 'bb..b', 'cc..c' (64 hex chars).
INSERT INTO public.board_shares (board_id, user_id, role, access_type, token_hash, expires_at, revoked_at) VALUES
  ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a5', 'editor', 'invite', NULL, NULL, NULL),
  ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a6', 'viewer', 'invite', NULL, NULL, NULL),
  ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a8', 'editor', 'invite', NULL, NULL, now() - interval '1 hour'),
  ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a9', 'editor', 'invite', NULL, now() - interval '1 day', NULL),
  ('b1000000-0000-0000-0000-000000000001', NULL, 'viewer', 'link', encode(sha256(convert_to(repeat('a', 64), 'UTF8')), 'hex'), NULL, NULL),
  ('b1000000-0000-0000-0000-000000000001', NULL, 'viewer', 'link', encode(sha256(convert_to(repeat('b', 64), 'UTF8')), 'hex'), NULL, now() - interval '1 hour'),
  ('b1000000-0000-0000-0000-000000000001', NULL, 'viewer', 'link', encode(sha256(convert_to(repeat('c', 64), 'UTF8')), 'hex'), now() - interval '1 minute', NULL);

INSERT INTO public.board_assets (id, board_id, storage_path, mime_type, file_size) VALUES
  ('a5500000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001/a.png', 'image/png', 100);

INSERT INTO storage.objects (bucket_id, name) VALUES
  ('board-assets', 'b1000000-0000-0000-0000-000000000001/a.png'),
  ('board-assets', 'b2000000-0000-0000-0000-000000000002/b.png'),
  ('board-assets', 'not-a-uuid/legacy.png');


-- ====================================================================
-- 1. Workspace owner access (a1, no membership row)
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a1');
SELECT tests.expect('1.1 ws owner sees own workspace',          $$SELECT 1 FROM public.workspaces WHERE id = '11111111-1111-1111-1111-111111111111'$$, 1);
SELECT tests.expect('1.2 ws owner sees all W1 boards',          $$SELECT 1 FROM public.boards WHERE workspace_id = '11111111-1111-1111-1111-111111111111'$$, 3);
SELECT tests.expect('1.3 ws owner edits a member''s board',     $$UPDATE public.boards SET title = 'x' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.expect('1.4 ws owner can delete a member''s board',$$DELETE FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.expect('1.5 ws owner sees B1 share records',       $$SELECT id FROM public.board_shares WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$, 7);
SELECT tests.expect('1.6 ws owner promotes member to admin',    $$UPDATE public.workspace_members SET role = 'admin' WHERE user_id = '00000000-0000-0000-0000-0000000000a3'$$, 1);
SELECT tests.denied('1.7 ws owner cannot see W2',               $$SELECT 1 FROM public.boards WHERE workspace_id = '22222222-2222-2222-2222-222222222222'$$);
SELECT tests.denied('1.8 ws owner cannot give workspace away',  $$UPDATE public.workspaces SET owner_id = '00000000-0000-0000-0000-0000000000a3' WHERE id = '11111111-1111-1111-1111-111111111111'$$);
RESET ROLE;

-- ====================================================================
-- 2. Workspace member access (a3 member, a2 admin, a4 viewer)
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a3');
SELECT tests.expect('2.1 member sees all W1 boards',            $$SELECT 1 FROM public.boards WHERE workspace_id = '11111111-1111-1111-1111-111111111111'$$, 3);
SELECT tests.expect('2.2 member edits another member''s board', $$UPDATE public.boards SET title = 'x' WHERE id = 'b3000000-0000-0000-0000-000000000003'$$, 1);
SELECT tests.denied('2.3 member cannot delete board they do not own', $$DELETE FROM public.boards WHERE id = 'b3000000-0000-0000-0000-000000000003'$$);
SELECT tests.denied('2.4 member cannot see shares of B3',       $$SELECT id FROM public.board_shares WHERE board_id = 'b3000000-0000-0000-0000-000000000003'$$);
SELECT tests.expect('2.5 member creates board (INSERT..RETURNING)', $$INSERT INTO public.boards (workspace_id, owner_id, title) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a3', 'new') RETURNING id$$, 1);
SELECT tests.denied('2.6 member cannot create board owned by someone else', $$INSERT INTO public.boards (workspace_id, owner_id, title) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a1', 'x')$$);
SELECT tests.denied('2.7 member cannot raise own role to admin',$$UPDATE public.workspace_members SET role = 'admin' WHERE user_id = '00000000-0000-0000-0000-0000000000a3'$$);
SELECT tests.denied('2.8 member cannot add members',            $$INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a7', 'member')$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000a2');
SELECT tests.expect('2.9 admin adds an ordinary member',        $$INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a7', 'member')$$, 1);
SELECT tests.denied('2.10 admin cannot grant admin',            $$UPDATE public.workspace_members SET role = 'admin' WHERE user_id = '00000000-0000-0000-0000-0000000000a4'$$);
SELECT tests.denied('2.11 admin cannot grant owner',            $$INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a5', 'owner')$$);
SELECT tests.denied('2.12 admin cannot change own role',        $$UPDATE public.workspace_members SET role = 'owner' WHERE user_id = '00000000-0000-0000-0000-0000000000a2'$$);
SELECT tests.expect('2.13 admin manages B1 shares',             $$SELECT id FROM public.board_shares WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$, 7);
SELECT tests.denied('2.14 admin cannot delete a member''s board',$$DELETE FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000a4');
SELECT tests.expect('2.15 ws viewer reads W1 boards',           $$SELECT 1 FROM public.boards WHERE workspace_id = '11111111-1111-1111-1111-111111111111'$$, 3);
SELECT tests.expect('2.16 ws viewer reads elements',            $$SELECT 1 FROM public.board_elements WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$, 3);
SELECT tests.denied('2.17 ws viewer cannot edit a board',       $$UPDATE public.boards SET title = 'x' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('2.18 ws viewer cannot create a board',     $$INSERT INTO public.boards (workspace_id, owner_id, title) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a4', 'x')$$);
SELECT tests.denied('2.19 ws viewer cannot add elements',       $$INSERT INTO public.board_elements (board_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'note')$$);
RESET ROLE;

-- ====================================================================
-- 3. Board owner (a3 owns B1)
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a3');
SELECT tests.expect('3.1 board owner sees all B1 share records',$$SELECT id, user_id, role, access_type, revoked_at FROM public.board_shares WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$, 7);
SELECT tests.expect('3.2 board owner invites a user',           $$INSERT INTO public.board_shares (board_id, user_id, role, access_type) VALUES ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 'viewer', 'invite')$$, 1);
SELECT tests.expect('3.3 board owner invites by email',         $$INSERT INTO public.board_shares (board_id, invited_email, role, access_type) VALUES ('b1000000-0000-0000-0000-000000000001', '  Someone@Example.com ', 'editor', 'invite')$$, 1);
SELECT tests.expect('3.4 board owner revokes an invite',        $$UPDATE public.board_shares SET revoked_at = now() WHERE user_id = '00000000-0000-0000-0000-0000000000a6'$$, 1);
SELECT tests.expect('3.5 board owner deletes own board',        $$DELETE FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.denied('3.6 board owner cannot invite as owner',   $$INSERT INTO public.board_shares (board_id, user_id, role, access_type) VALUES ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 'owner', 'invite')$$);
SELECT tests.denied('3.7 board owner cannot invite self',       $$INSERT INTO public.board_shares (board_id, user_id, role, access_type) VALUES ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3', 'editor', 'invite')$$);
SELECT tests.denied('3.8 board owner cannot move board to W2',  $$UPDATE public.boards SET workspace_id = '22222222-2222-2222-2222-222222222222' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('3.9 cannot transfer to a ws viewer',       $$UPDATE public.boards SET owner_id = '00000000-0000-0000-0000-0000000000a4' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.expect('3.10 can transfer to an editing member',   $$UPDATE public.boards SET owner_id = '00000000-0000-0000-0000-0000000000a2' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
RESET ROLE;

-- ====================================================================
-- 4. Invited editor (a5 on B1 only)
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a5');
SELECT tests.expect('4.1 editor reads B1',                      $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.expect('4.2 editor reads B1 elements',             $$SELECT 1 FROM public.board_elements WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$, 3);
SELECT tests.expect('4.3 editor adds element',                  $$INSERT INTO public.board_elements (board_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'note')$$, 1);
SELECT tests.expect('4.4 editor updates element',               $$UPDATE public.board_elements SET position_x = 5 WHERE id = 'e1000000-0000-0000-0000-000000000002'$$, 1);
SELECT tests.expect('4.5 editor deletes element',               $$DELETE FROM public.board_elements WHERE id = 'e1000000-0000-0000-0000-000000000002'$$, 1);
SELECT tests.expect('4.6 editor renames board',                 $$UPDATE public.boards SET title = 'x' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.denied('4.7 editor cannot take board ownership',   $$UPDATE public.boards SET owner_id = '00000000-0000-0000-0000-0000000000a5' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('4.8 editor cannot delete board',           $$DELETE FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('4.9 editor cannot invite others',          $$INSERT INTO public.board_shares (board_id, user_id, role, access_type) VALUES ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a7', 'viewer', 'invite')$$);
SELECT tests.denied('4.10 editor cannot upgrade own share',     $$UPDATE public.board_shares SET expires_at = NULL WHERE user_id = '00000000-0000-0000-0000-0000000000a5'$$);
SELECT tests.expect('4.11 editor sees only own share row',      $$SELECT id, role FROM public.board_shares$$, 1);
SELECT tests.denied('4.12 editor cannot move element to B2',    $$UPDATE public.board_elements SET board_id = 'b2000000-0000-0000-0000-000000000002', parent_id = NULL WHERE id = 'e1000000-0000-0000-0000-000000000002'$$);
SELECT tests.denied('4.13 editor cannot see workspace roster',  $$SELECT 1 FROM public.workspace_members WHERE workspace_id = '11111111-1111-1111-1111-111111111111'$$);
RESET ROLE;

-- ====================================================================
-- 5. Invited viewer (a6 on B1)
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a6');
SELECT tests.expect('5.1 viewer reads B1',                      $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.expect('5.2 viewer reads B1 elements',             $$SELECT 1 FROM public.board_elements WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$, 3);
SELECT tests.denied('5.3 viewer cannot add element',            $$INSERT INTO public.board_elements (board_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'note')$$);
SELECT tests.denied('5.4 viewer cannot update element',         $$UPDATE public.board_elements SET position_x = 5 WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('5.5 viewer cannot delete element',         $$DELETE FROM public.board_elements WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('5.6 viewer cannot rename board',           $$UPDATE public.boards SET title = 'x' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('5.7 viewer cannot add asset metadata',     $$INSERT INTO public.board_assets (board_id, storage_path, mime_type, file_size) VALUES ('b1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001/v.png', 'image/png', 10)$$);
RESET ROLE;

-- ====================================================================
-- 6. Unauthorised access (a7 outsider, anon)
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a7');
SELECT tests.denied('6.1 outsider cannot read B1 although an active link exists', $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('6.2 outsider cannot read B1 elements',     $$SELECT 1 FROM public.board_elements WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('6.3 outsider cannot read B1 shares',       $$SELECT id FROM public.board_shares WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('6.4 outsider cannot read W1',              $$SELECT 1 FROM public.workspaces WHERE id = '11111111-1111-1111-1111-111111111111'$$);
SELECT tests.denied('6.5 outsider cannot write B1 elements',    $$INSERT INTO public.board_elements (board_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'note')$$);
SELECT tests.denied('6.6 outsider cannot create board in W1',   $$INSERT INTO public.boards (workspace_id, owner_id, title) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a7', 'x')$$);
SELECT tests.denied('6.7 outsider cannot join W1',              $$INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a7', 'member')$$);
SELECT tests.denied('6.8 outsider cannot read others'' profiles', $$SELECT 1 FROM public.profiles WHERE id <> '00000000-0000-0000-0000-0000000000a7'$$);
SELECT tests.denied('6.9 old helper not callable as oracle',    $$SELECT public.can_read_board('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a3')$$);
SELECT tests.denied('6.10 cannot plant ID mapping for another user', $$INSERT INTO public.local_id_mappings (user_id, entity_type, local_id, cloud_id) VALUES ('00000000-0000-0000-0000-0000000000a3', 'board', 'x', gen_random_uuid())$$);
RESET ROLE;

SELECT tests.login_anon();
SELECT tests.denied('6.11 anon cannot read boards',             $$SELECT 1 FROM public.boards$$);
SELECT tests.denied('6.12 anon cannot read elements',           $$SELECT 1 FROM public.board_elements$$);
SELECT tests.denied('6.13 anon cannot read shares',             $$SELECT id FROM public.board_shares$$);
SELECT tests.denied('6.14 anon cannot read storage objects',    $$SELECT 1 FROM storage.objects WHERE bucket_id = 'board-assets'$$);
RESET ROLE;

-- ====================================================================
-- 7. Nested-board isolation
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a5');
SELECT tests.denied('7.1 B1 editor cannot read private child board', $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-0000000000c1'$$);
SELECT tests.denied('7.2 B1 editor cannot nest board (not a ws member)', $$INSERT INTO public.boards (workspace_id, owner_id, parent_id, title) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a5', 'b1000000-0000-0000-0000-000000000001', 'x')$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000a7');
SELECT tests.denied('7.3 W2 board cannot be attached under W1 board', $$UPDATE public.boards SET parent_id = 'b1000000-0000-0000-0000-000000000001' WHERE id = 'b2000000-0000-0000-0000-000000000002'$$);
SELECT tests.denied('7.4 W2 board cannot be created under W1 board',  $$INSERT INTO public.boards (workspace_id, owner_id, parent_id, title) VALUES ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000a7', 'b1000000-0000-0000-0000-000000000001', 'x')$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000a3');
SELECT tests.denied('7.5 cycle: parent cannot become child of its child', $$UPDATE public.boards SET parent_id = 'b1000000-0000-0000-0000-0000000000c1' WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('7.6 board cannot be its own parent',       $$UPDATE public.boards SET parent_id = id WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.expect('7.7 member nests a board in same workspace', $$INSERT INTO public.boards (workspace_id, owner_id, parent_id, title) VALUES ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000a3', 'b1000000-0000-0000-0000-000000000001', 'child') RETURNING id$$, 1);
RESET ROLE;

-- Even trusted roles cannot break the composite FK
SELECT tests.denied('7.8 composite FK blocks cross-workspace parent (as postgres)', $$INSERT INTO public.boards (workspace_id, owner_id, parent_id, title) VALUES ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-0000000000a7', 'b1000000-0000-0000-0000-000000000001', 'x')$$);

-- ====================================================================
-- 8. Column children (same board, parent must be a column)
-- ====================================================================
SELECT tests.denied('8.1 child cannot point to a column on another board', $$INSERT INTO public.board_elements (board_id, parent_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'e2000000-0000-0000-0000-0000000000c0', 'note')$$);
SELECT tests.denied('8.2 parent must be a column',               $$INSERT INTO public.board_elements (board_id, parent_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002', 'note')$$);
SELECT tests.denied('8.3 moving a child to another board without its column fails', $$UPDATE public.board_elements SET board_id = 'b3000000-0000-0000-0000-000000000003' WHERE id = 'e1000000-0000-0000-0000-000000000001'$$);
SELECT tests.login('00000000-0000-0000-0000-0000000000a3');
SELECT tests.expect('8.4 batch upsert may list child before its column', $$INSERT INTO public.board_elements (id, board_id, parent_id, type) VALUES ('e1000000-0000-0000-0000-0000000000d1', 'b1000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-0000000000d0', 'note'), ('e1000000-0000-0000-0000-0000000000d0', 'b1000000-0000-0000-0000-000000000001', NULL, 'column') ON CONFLICT (id) DO UPDATE SET position_x = EXCLUDED.position_x$$, 2);
RESET ROLE;

-- ====================================================================
-- 9. Revoked and expired access
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a8');
SELECT tests.denied('9.1 revoked invitee cannot read B1',       $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('9.2 revoked invitee cannot write B1',      $$INSERT INTO public.board_elements (board_id, type) VALUES ('b1000000-0000-0000-0000-000000000001', 'note')$$);
RESET ROLE;
SELECT tests.login('00000000-0000-0000-0000-0000000000a9');
SELECT tests.denied('9.3 expired invitee cannot read B1',       $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
RESET ROLE;

-- Revocation takes effect immediately for a previously valid editor
UPDATE public.board_shares SET revoked_at = now() WHERE user_id = '00000000-0000-0000-0000-0000000000a5';
SELECT tests.login('00000000-0000-0000-0000-0000000000a5');
SELECT tests.denied('9.4 editor loses access right after revocation', $$SELECT 1 FROM public.boards WHERE id = 'b1000000-0000-0000-0000-000000000001'$$);
RESET ROLE;
UPDATE public.board_shares SET revoked_at = NULL WHERE user_id = '00000000-0000-0000-0000-0000000000a5';

SELECT tests.login_service();
SELECT tests.expect('9.5 service resolves active link',         $$SELECT * FROM public.resolve_share_token(repeat('a', 64))$$, 1);
SELECT tests.denied('9.6 revoked link does not resolve',        $$SELECT * FROM public.resolve_share_token(repeat('b', 64))$$);
SELECT tests.denied('9.7 expired link does not resolve',        $$SELECT * FROM public.resolve_share_token(repeat('c', 64))$$);
SELECT tests.denied('9.8 unknown token does not resolve',       $$SELECT * FROM public.resolve_share_token(repeat('d', 64))$$);
SELECT tests.denied('9.9 a hash is not accepted as a token',    $$SELECT * FROM public.resolve_share_token(encode(sha256(convert_to(repeat('a', 64), 'UTF8')), 'hex'))$$);
SELECT tests.denied('9.10 malformed token does not resolve',    $$SELECT * FROM public.resolve_share_token('x'' OR 1=1 --')$$);
RESET ROLE;

-- ====================================================================
-- 10. Share-token confidentiality
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000a3');
SELECT tests.denied('10.1 manager cannot read token_hash',      $$SELECT token_hash FROM public.board_shares$$);
SELECT tests.denied('10.2 select * on shares is refused',       $$SELECT * FROM public.board_shares$$);
SELECT tests.denied('10.3 manager cannot write token_hash',     $$INSERT INTO public.board_shares (board_id, role, access_type, token_hash) VALUES ('b1000000-0000-0000-0000-000000000001', 'viewer', 'link', repeat('0', 64))$$);
SELECT tests.denied('10.4 manager cannot create link rows directly', $$INSERT INTO public.board_shares (board_id, role, access_type) VALUES ('b1000000-0000-0000-0000-000000000001', 'viewer', 'link')$$);
SELECT tests.denied('10.5 manager cannot overwrite token_hash', $$UPDATE public.board_shares SET token_hash = repeat('0', 64) WHERE access_type = 'link'$$);
SELECT tests.denied('10.6 clients cannot call resolve_share_token', $$SELECT * FROM public.resolve_share_token(repeat('a', 64))$$);
SELECT tests.denied('10.7 link minting is not enabled for clients', $$SELECT * FROM public.create_board_share_link('b1000000-0000-0000-0000-000000000001', 'viewer', NULL)$$);
SELECT tests.denied('10.8 cannot filter by token_hash either',  $$SELECT id FROM public.board_shares WHERE token_hash IS NOT NULL$$);
RESET ROLE;
SELECT tests.login_anon();
SELECT tests.denied('10.9 anon cannot call resolve_share_token', $$SELECT * FROM public.resolve_share_token(repeat('a', 64))$$);
RESET ROLE;

-- Exercise the link-minting RPC with a temporary grant (rolled back)
GRANT EXECUTE ON FUNCTION public.create_board_share_link(UUID, TEXT, TIMESTAMPTZ) TO authenticated;
SELECT tests.login('00000000-0000-0000-0000-0000000000a3');
DO $$
DECLARE r RECORD;
BEGIN
  SELECT * INTO r FROM public.create_board_share_link('b1000000-0000-0000-0000-000000000001', 'viewer', now() + interval '1 day');
  PERFORM set_config('tests.minted_token', r.token, true);
  PERFORM set_config('tests.minted_id', r.share_id::text, true);
END
$$;
SELECT tests.denied('10.10 non-manager cannot mint',            $$SELECT * FROM public.create_board_share_link('b3000000-0000-0000-0000-000000000003', 'viewer', NULL)$$);
SELECT tests.denied('10.11 links cannot grant owner',           $$SELECT * FROM public.create_board_share_link('b1000000-0000-0000-0000-000000000001', 'owner', NULL)$$);
SELECT tests.denied('10.12 expiry must be in the future',       $$SELECT * FROM public.create_board_share_link('b1000000-0000-0000-0000-000000000001', 'viewer', now() - interval '1 minute')$$);
RESET ROLE;
SELECT tests.login('00000000-0000-0000-0000-0000000000a6');
SELECT tests.denied('10.13 invited viewer cannot mint',         $$SELECT * FROM public.create_board_share_link('b1000000-0000-0000-0000-000000000001', 'viewer', NULL)$$);
RESET ROLE;
REVOKE EXECUTE ON FUNCTION public.create_board_share_link(UUID, TEXT, TIMESTAMPTZ) FROM authenticated;

SELECT tests.record('10.14 minted token is 64 hex chars',
  current_setting('tests.minted_token') ~ '^[0-9a-f]{64}$', NULL);
SELECT tests.expect('10.15 only the SHA-256 hash is stored',
  format($$SELECT 1 FROM public.board_shares WHERE id = %L AND token_hash = encode(sha256(convert_to(%L, 'UTF8')), 'hex')$$,
         current_setting('tests.minted_id'), current_setting('tests.minted_token')), 1);
SELECT tests.denied('10.16 raw token is stored nowhere in board_shares',
  format($$SELECT 1 FROM public.board_shares s WHERE row_to_json(s)::text LIKE %L$$,
         '%' || current_setting('tests.minted_token') || '%'));
SELECT tests.login_service();
SELECT tests.expect('10.17 minted token resolves to B1 as viewer',
  format($$SELECT 1 FROM public.resolve_share_token(%L) WHERE board_id = 'b1000000-0000-0000-0000-000000000001' AND role = 'viewer'$$,
         current_setting('tests.minted_token')), 1);
RESET ROLE;

-- ====================================================================
-- 11. Private storage access
-- ====================================================================
SELECT tests.expect('11.1 bucket is private and rejects SVG',
  $$SELECT 1 FROM storage.buckets WHERE id = 'board-assets' AND public = false AND NOT ('image/svg+xml' = ANY (allowed_mime_types))$$, 1);

SELECT tests.login('00000000-0000-0000-0000-0000000000a6');
SELECT tests.expect('11.2 viewer reads B1 object',              $$SELECT 1 FROM storage.objects WHERE bucket_id = 'board-assets'$$, 1);
SELECT tests.denied('11.3 viewer cannot upload to B1',          $$INSERT INTO storage.objects (bucket_id, name) VALUES ('board-assets', 'b1000000-0000-0000-0000-000000000001/v.png')$$);
SELECT tests.denied('11.4 viewer cannot delete B1 object',      $$DELETE FROM storage.objects WHERE name = 'b1000000-0000-0000-0000-000000000001/a.png'$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000a7');
SELECT tests.expect('11.5 outsider sees only own board''s object (malformed path does not error)', $$SELECT 1 FROM storage.objects WHERE bucket_id = 'board-assets'$$, 1);
SELECT tests.denied('11.6 outsider cannot read B1 object',      $$SELECT 1 FROM storage.objects WHERE name = 'b1000000-0000-0000-0000-000000000001/a.png'$$);
SELECT tests.denied('11.7 outsider cannot read B1 asset metadata', $$SELECT 1 FROM public.board_assets WHERE board_id = 'b1000000-0000-0000-0000-000000000001'$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000a5');
SELECT tests.expect('11.8 editor uploads to B1',                $$INSERT INTO storage.objects (bucket_id, name) VALUES ('board-assets', 'b1000000-0000-0000-0000-000000000001/new.png')$$, 1);
SELECT tests.expect('11.9 editor overwrites B1 object (upsert)',$$UPDATE storage.objects SET metadata = '{}' WHERE name = 'b1000000-0000-0000-0000-000000000001/a.png'$$, 1);
SELECT tests.denied('11.10 editor cannot upload to B2',         $$INSERT INTO storage.objects (bucket_id, name) VALUES ('board-assets', 'b2000000-0000-0000-0000-000000000002/x.png')$$);
SELECT tests.denied('11.11 editor cannot upload a malformed path', $$INSERT INTO storage.objects (bucket_id, name) VALUES ('board-assets', 'b1000000-0000-0000-0000-000000000001/../x.png')$$);
SELECT tests.denied('11.12 editor cannot rename object into B2',$$UPDATE storage.objects SET name = 'b2000000-0000-0000-0000-000000000002/a.png' WHERE name = 'b1000000-0000-0000-0000-000000000001/a.png'$$);
SELECT tests.expect('11.13 editor records PNG asset metadata',  $$INSERT INTO public.board_assets (board_id, storage_path, mime_type, file_size) VALUES ('b1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001/n.png', 'image/png', 10) RETURNING id$$, 1);
SELECT tests.denied('11.14 SVG asset metadata rejected',        $$INSERT INTO public.board_assets (board_id, storage_path, mime_type, file_size) VALUES ('b1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001/n.svg', 'image/svg+xml', 10)$$);
SELECT tests.denied('11.15 asset path must be inside its board',$$INSERT INTO public.board_assets (board_id, storage_path, mime_type, file_size) VALUES ('b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002/n.png', 'image/png', 10)$$);
SELECT tests.denied('11.16 asset metadata is immutable',        $$UPDATE public.board_assets SET storage_path = 'b1000000-0000-0000-0000-000000000001/z.png'$$);
RESET ROLE;

-- ====================================================================
-- 12. App flows, profile trigger, SECURITY DEFINER exposure
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000ab');
SELECT tests.expect('12.1 new user creates workspace (INSERT..RETURNING)', $$INSERT INTO public.workspaces (id, name, slug, owner_id) VALUES ('33333333-3333-3333-3333-333333333333', 'Mine', 'mine', '00000000-0000-0000-0000-0000000000ab') RETURNING *$$, 1);
RESET ROLE;
INSERT INTO public.workspaces (id, name, slug, owner_id) VALUES ('33333333-3333-3333-3333-333333333333', 'Mine', 'mine', '00000000-0000-0000-0000-0000000000ab');
SELECT tests.login('00000000-0000-0000-0000-0000000000ab');
SELECT tests.expect('12.2 owner adds own owner membership row', $$INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-0000000000ab', 'owner')$$, 1);
SELECT tests.expect('12.3 owner creates board (INSERT..RETURNING)', $$INSERT INTO public.boards (workspace_id, owner_id, title) VALUES ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-0000000000ab', 'Home') RETURNING *$$, 1);
SELECT tests.expect('12.4 user edits own profile',              $$UPDATE public.profiles SET display_name = 'Custom' WHERE id = '00000000-0000-0000-0000-0000000000ab'$$, 1);
SELECT tests.denied('12.5 user cannot edit someone else''s profile', $$UPDATE public.profiles SET display_name = 'x' WHERE id = '00000000-0000-0000-0000-0000000000a1'$$);
RESET ROLE;

UPDATE public.profiles SET display_name = 'Custom' WHERE id = '00000000-0000-0000-0000-0000000000ab';
UPDATE auth.users SET raw_user_meta_data = '{"full_name":"From Auth"}' WHERE id = '00000000-0000-0000-0000-0000000000ab';
SELECT tests.expect('12.6 auth.users update no longer overwrites profile',
  $$SELECT 1 FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000ab' AND display_name = 'Custom'$$, 1);

SELECT tests.denied('12.7 no SECURITY DEFINER function in public is executable by anon/authenticated',
  $$SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef
      AND (has_function_privilege('anon', p.oid, 'EXECUTE') OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))$$);
SELECT tests.denied('12.8 anon cannot execute any app_private function',
  $$SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'app_private' AND has_function_privilege('anon', p.oid, 'EXECUTE')$$);
SELECT tests.denied('12.9 every SECURITY DEFINER function pins search_path',
  $$SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname IN ('public','app_private') AND p.prosecdef
      AND NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%')$$);
SELECT tests.denied('12.10 all constraints validated on this data',
  $$SELECT 1 FROM pg_constraint WHERE NOT convalidated AND connamespace = 'public'::regnamespace$$);


-- --------------------------------------------------------------------
-- Summary
-- --------------------------------------------------------------------
DO $$
DECLARE
  p INT := COALESCE(NULLIF(current_setting('tests.passed', true), ''), '0')::int;
  f INT := COALESCE(NULLIF(current_setting('tests.failed', true), ''), '0')::int;
BEGIN
  RAISE NOTICE 'SUMMARY  passed=%  failed=%', p, f;
  IF f > 0 THEN
    RAISE EXCEPTION '% security test(s) failed', f;
  END IF;
END
$$;

ROLLBACK;
