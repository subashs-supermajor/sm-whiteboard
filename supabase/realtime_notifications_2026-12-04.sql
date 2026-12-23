-- Live notifications: lets each signed-in person receive their new
-- notifications the moment they are added, instead of on the next check.
-- Row-level security still applies: people only receive their own rows.
-- Safe to run more than once.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_notifications'
  ) then
    alter publication supabase_realtime add table public.user_notifications;
  end if;
end $$;
