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
