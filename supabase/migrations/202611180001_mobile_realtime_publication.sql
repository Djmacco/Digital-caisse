-- Enable Supabase Realtime for online phone-to-desktop ledger refresh.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'caisse_transactions') then
    alter publication supabase_realtime add table public.caisse_transactions;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'float_transactions') then
    alter publication supabase_realtime add table public.float_transactions;
  end if;
end $$;
