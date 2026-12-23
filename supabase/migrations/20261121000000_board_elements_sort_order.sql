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
