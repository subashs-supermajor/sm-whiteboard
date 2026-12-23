-- Lets the board-assets bucket store videos, audio and documents, not only
-- images, so cards made from dropped files are visible to everyone.
-- 50 MB is the largest single file the Supabase free plan allows.
-- SVG stays blocked: it can carry scripts.
UPDATE storage.buckets
SET
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif',
    'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg', 'video/x-matroska', 'video/x-msvideo',
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/mp4', 'audio/x-m4a', 'audio/flac',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain', 'text/csv', 'text/markdown', 'application/rtf',
    'application/zip', 'application/x-zip-compressed',
    'application/octet-stream'
  ]
WHERE id = 'board-assets';

-- The board_assets table had matching limits (images only, 15 MB), which
-- would reject the record of an uploaded video or document. Same names, so
-- the setup scripts (which skip existing constraints) keep these versions.
ALTER TABLE public.board_assets DROP CONSTRAINT IF EXISTS ck_board_assets_no_svg;
ALTER TABLE public.board_assets
  ADD CONSTRAINT ck_board_assets_no_svg CHECK (
    lower(mime_type) NOT LIKE 'image/svg%'
    AND lower(mime_type) NOT LIKE 'text/html%'
    AND lower(mime_type) <> 'application/xhtml+xml'
    AND lower(mime_type) NOT LIKE '%javascript%'
  );

ALTER TABLE public.board_assets DROP CONSTRAINT IF EXISTS ck_board_assets_file_size;
ALTER TABLE public.board_assets
  ADD CONSTRAINT ck_board_assets_file_size CHECK (file_size > 0 AND file_size <= 52428800);
