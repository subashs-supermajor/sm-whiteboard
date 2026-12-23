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

ALTER TABLE public.board_elements
  ADD CONSTRAINT board_elements_type_check CHECK (type IN (
    'note', 'link', 'todo', 'column', 'image', 'board', 'line', 'draw',
    'sketch', 'color', 'document', 'audio', 'video', 'map', 'heading', 'table'
  ));
