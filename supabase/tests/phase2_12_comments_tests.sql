-- ====================================================================
-- Phase 2.12 comment security tests
--
-- Run as `postgres` after all migrations up to 20261122000000_board_comments.sql
-- (Supabase SQL editor, or psql against a local/branch database).
-- One transaction, ends with ROLLBACK: leaves no data behind.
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
-- Fixtures (as postgres)
--   c1 workspace owner   c2 member (editor)   c3 workspace viewer
--   c4 invited editor on board B   c5 outsider
-- --------------------------------------------------------------------
INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
  ('00000000-0000-0000-0000-0000000000c1', 'owner@test.local',   '{"full_name":"Olivia Owner"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'member@test.local',  '{"full_name":"Max Member"}'),
  ('00000000-0000-0000-0000-0000000000c3', 'viewer@test.local',  '{"full_name":"Vera Viewer"}'),
  ('00000000-0000-0000-0000-0000000000c4', 'invited@test.local', '{"full_name":"Ivan Invited"}'),
  ('00000000-0000-0000-0000-0000000000c5', 'outsider@test.local','{"full_name":"Oscar Outsider"}');

INSERT INTO public.workspaces (id, name, slug, owner_id) VALUES
  ('c1111111-1111-1111-1111-111111111111', 'CW', 'cw', '00000000-0000-0000-0000-0000000000c1');
INSERT INTO public.workspace_members (workspace_id, user_id, role) VALUES
  ('c1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000c2', 'member'),
  ('c1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000c3', 'viewer');
INSERT INTO public.boards (id, workspace_id, owner_id, title) VALUES
  ('cb000000-0000-0000-0000-000000000001', 'c1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000c2', 'B'),
  ('cb000000-0000-0000-0000-000000000002', 'c1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-0000000000c2', 'B2');
INSERT INTO public.board_shares (board_id, user_id, role, access_type) VALUES
  ('cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c4', 'editor', 'invite');
INSERT INTO public.board_elements (id, board_id, type) VALUES
  ('ce000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000001', 'note');

-- A comment by the member, pinned to the note, with one reply by the invited editor
INSERT INTO public.board_comments (id, board_id, author_id, author_name, body, attached_element_id, attach_offset_x, attach_offset_y) VALUES
  ('cc000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c2', 'Max Member', 'Original', 'ce000000-0000-0000-0000-000000000001', 250, 0);
INSERT INTO public.board_comment_replies (id, comment_id, board_id, author_id, author_name, body) VALUES
  ('cd000000-0000-0000-0000-000000000001', 'cc000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c4', 'Ivan Invited', 'First reply'),
  ('cd000000-0000-0000-0000-000000000002', 'cc000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c2', 'Max Member', 'Second reply');


-- ====================================================================
-- 1. Creating comments
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000c2');
SELECT tests.expect('1.1 member comments; author comes from the session, not the client',
  $$WITH ins AS (INSERT INTO public.board_comments (board_id, author_id, author_name, body)
                 VALUES ('cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c1', 'Forged Name', 'Hello')
                 RETURNING author_id, author_name, edited)
    SELECT 1 FROM ins WHERE author_id = '00000000-0000-0000-0000-0000000000c2' AND author_name = 'Max Member' AND NOT edited$$, 1);
SELECT tests.denied('1.2 empty comment rejected',
  $$INSERT INTO public.board_comments (board_id, body) VALUES ('cb000000-0000-0000-0000-000000000001', '   ')$$);
SELECT tests.denied('1.3 attachment needs both an element and an offset',
  $$INSERT INTO public.board_comments (board_id, body, attached_element_id) VALUES ('cb000000-0000-0000-0000-000000000001', 'x', 'ce000000-0000-0000-0000-000000000001')$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c4');
SELECT tests.expect('1.4 invited editor comments on the shared board',
  $$INSERT INTO public.board_comments (board_id, body) VALUES ('cb000000-0000-0000-0000-000000000001', 'From invitee')$$, 1);
SELECT tests.denied('1.5 invited editor cannot comment on a board not shared with them',
  $$INSERT INTO public.board_comments (board_id, body) VALUES ('cb000000-0000-0000-0000-000000000002', 'x')$$);
RESET ROLE;

-- ====================================================================
-- 2. Viewers, outsiders, anon
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000c3');
SELECT tests.expect('2.1 viewer reads comments', $$SELECT 1 FROM public.board_comments$$, 1);
SELECT tests.expect('2.2 viewer reads replies', $$SELECT 1 FROM public.board_comment_replies$$, 2);
SELECT tests.denied('2.3 viewer cannot comment',
  $$INSERT INTO public.board_comments (board_id, body) VALUES ('cb000000-0000-0000-0000-000000000001', 'x')$$);
SELECT tests.denied('2.4 viewer cannot reply',
  $$INSERT INTO public.board_comment_replies (comment_id, board_id, body) VALUES ('cc000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000001', 'x')$$);
SELECT tests.denied('2.5 viewer cannot edit', $$UPDATE public.board_comments SET body = 'x'$$);
SELECT tests.denied('2.6 viewer cannot delete', $$DELETE FROM public.board_comments$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c5');
SELECT tests.denied('2.7 outsider cannot read comments', $$SELECT 1 FROM public.board_comments$$);
SELECT tests.denied('2.8 outsider cannot read replies', $$SELECT 1 FROM public.board_comment_replies$$);
SELECT tests.denied('2.9 outsider cannot comment',
  $$INSERT INTO public.board_comments (board_id, body) VALUES ('cb000000-0000-0000-0000-000000000001', 'x')$$);
RESET ROLE;

SELECT tests.login_anon();
SELECT tests.denied('2.10 anon cannot read comments', $$SELECT 1 FROM public.board_comments$$);
RESET ROLE;

-- ====================================================================
-- 3. Editing
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000c2');
SELECT tests.expect('3.1 author edits; database marks it edited',
  $$WITH up AS (UPDATE public.board_comments SET body = 'Changed', edited = false
                WHERE id = 'cc000000-0000-0000-0000-000000000001' RETURNING edited, updated_at > created_at AS bumped)
    SELECT 1 FROM up WHERE edited$$, 1);
SELECT tests.denied('3.2 author cannot reassign authorship',
  $$UPDATE public.board_comments SET author_id = '00000000-0000-0000-0000-0000000000c4' WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('3.3 author cannot move a comment to another board',
  $$UPDATE public.board_comments SET board_id = 'cb000000-0000-0000-0000-000000000002' WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('3.4 author cannot backdate a comment',
  $$UPDATE public.board_comments SET created_at = now() - interval '1 year' WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
SELECT tests.expect('3.5 author name cannot be spoofed on update',
  $$WITH up AS (UPDATE public.board_comments SET author_name = 'Someone Else' WHERE id = 'cc000000-0000-0000-0000-000000000001' RETURNING author_name)
    SELECT 1 FROM up WHERE author_name = 'Max Member'$$, 1);
SELECT tests.expect('3.6 moving does not mark a comment edited',
  $$WITH up AS (UPDATE public.board_comments SET position_x = 99 WHERE id = 'cc000000-0000-0000-0000-000000000001' RETURNING edited)
    SELECT 1 FROM up WHERE NOT edited$$, 1);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c4');
SELECT tests.denied('3.7 another editor cannot edit the comment',
  $$UPDATE public.board_comments SET body = 'Hijacked' WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('3.8 another editor cannot move the comment',
  $$UPDATE public.board_comments SET position_x = 5 WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c1');
SELECT tests.denied('3.9 workspace owner cannot rewrite someone else''s words',
  $$UPDATE public.board_comments SET body = 'Owner text' WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
SELECT tests.expect('3.10 workspace owner can move any comment',
  $$UPDATE public.board_comments SET position_x = 10 WHERE id = 'cc000000-0000-0000-0000-000000000001'$$, 1);
RESET ROLE;

-- ====================================================================
-- 4. Replies
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000c2');
SELECT tests.expect('4.1 member replies; author from the session',
  $$WITH ins AS (INSERT INTO public.board_comment_replies (comment_id, board_id, author_id, body)
                 VALUES ('cc000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c4', 'Thanks')
                 RETURNING author_id)
    SELECT 1 FROM ins WHERE author_id = '00000000-0000-0000-0000-0000000000c2'$$, 1);
SELECT tests.denied('4.2 a reply must be on the same board as its comment',
  $$INSERT INTO public.board_comment_replies (comment_id, board_id, body) VALUES ('cc000000-0000-0000-0000-000000000001', 'cb000000-0000-0000-0000-000000000002', 'x')$$);
SELECT tests.denied('4.3 board owner cannot edit someone else''s reply',
  $$UPDATE public.board_comment_replies SET body = 'x' WHERE id = 'cd000000-0000-0000-0000-000000000001'$$);
SELECT tests.expect('4.4 board owner (a manager) can delete someone else''s reply',
  $$DELETE FROM public.board_comment_replies WHERE id = 'cd000000-0000-0000-0000-000000000001'$$, 1);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c4');
SELECT tests.expect('4.5 reply author edits; marked edited',
  $$WITH up AS (UPDATE public.board_comment_replies SET body = 'Edited reply' WHERE id = 'cd000000-0000-0000-0000-000000000001' RETURNING edited)
    SELECT 1 FROM up WHERE edited$$, 1);
SELECT tests.expect('4.6 reply author deletes own reply',
  $$DELETE FROM public.board_comment_replies WHERE id = 'cd000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.denied('4.7 reply cannot be moved to another comment',
  $$UPDATE public.board_comment_replies SET comment_id = gen_random_uuid() WHERE id = 'cd000000-0000-0000-0000-000000000001'$$);
SELECT tests.denied('4.8 editor who is not a manager cannot delete someone else''s reply',
  $$DELETE FROM public.board_comment_replies WHERE id = 'cd000000-0000-0000-0000-000000000002'$$);
SELECT tests.denied('4.9 editor cannot edit someone else''s reply',
  $$UPDATE public.board_comment_replies SET body = 'x' WHERE id = 'cd000000-0000-0000-0000-000000000002'$$);
RESET ROLE;

-- ====================================================================
-- 5. Deleting
-- ====================================================================
SELECT tests.login('00000000-0000-0000-0000-0000000000c4');
SELECT tests.denied('5.1 another editor cannot delete the comment',
  $$DELETE FROM public.board_comments WHERE id = 'cc000000-0000-0000-0000-000000000001'$$);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c1');
SELECT tests.expect('5.2 workspace owner deletes any comment',
  $$DELETE FROM public.board_comments WHERE id = 'cc000000-0000-0000-0000-000000000001'$$, 1);
SELECT tests.expect('5.3 workspace owner deletes any reply',
  $$DELETE FROM public.board_comment_replies WHERE id = 'cd000000-0000-0000-0000-000000000001'$$, 1);
RESET ROLE;

SELECT tests.login('00000000-0000-0000-0000-0000000000c2');
SELECT tests.expect('5.4 author deletes own comment',
  $$DELETE FROM public.board_comments WHERE id = 'cc000000-0000-0000-0000-000000000001'$$, 1);
RESET ROLE;

-- Cascade: deleting a comment removes its replies
DELETE FROM public.board_comments WHERE id = 'cc000000-0000-0000-0000-000000000001';
SELECT tests.expect('5.5 deleting a comment deletes its replies',
  $$SELECT 1 FROM public.board_comment_replies WHERE comment_id = 'cc000000-0000-0000-0000-000000000001'$$, 0);

-- ====================================================================
-- 6. Attachments and cascades
-- ====================================================================
INSERT INTO public.board_comments (id, board_id, author_id, author_name, body, attached_element_id, attach_offset_x, attach_offset_y) VALUES
  ('cc000000-0000-0000-0000-000000000002', 'cb000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c2', 'Max Member', 'Pinned', 'ce000000-0000-0000-0000-000000000001', 1, 1);
DELETE FROM public.board_elements WHERE id = 'ce000000-0000-0000-0000-000000000001';
SELECT tests.expect('6.1 deleting the attached card keeps the comment',
  $$SELECT 1 FROM public.board_comments WHERE id = 'cc000000-0000-0000-0000-000000000002' AND attached_element_id IS NOT NULL$$, 1);
DELETE FROM public.boards WHERE id = 'cb000000-0000-0000-0000-000000000001';
SELECT tests.expect('6.2 deleting the board deletes its comments',
  $$SELECT 1 FROM public.board_comments WHERE board_id = 'cb000000-0000-0000-0000-000000000001'$$, 0);

SELECT tests.denied('6.3 guard functions are not executable by clients',
  $$SELECT p.oid FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'app_private' AND p.proname LIKE 'guard_board_comment%'
      AND (has_function_privilege('anon', p.oid, 'EXECUTE') OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))$$);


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
