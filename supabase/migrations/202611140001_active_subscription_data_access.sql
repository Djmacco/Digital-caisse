-- The desktop UI's subscription gate is not a database security boundary.
-- Keep the existing account-owner policies and add restrictive paid-entitlement
-- policies so every cloud read/write requires an active, unexpired subscription.
create or replace function public.has_active_subscription()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_subscriptions s
    where s.user_id = (select auth.uid())
      and s.status = 'ACTIVE'
      and s.expires_at > now()
  );
$$;

revoke all on function public.has_active_subscription() from public, anon;
grant execute on function public.has_active_subscription() to authenticated;

drop policy if exists "Active subscription required for caisse" on public.caisse_transactions;
create policy "Active subscription required for caisse"
  on public.caisse_transactions as restrictive
  for all to authenticated
  using (public.has_active_subscription())
  with check (public.has_active_subscription());

drop policy if exists "Active subscription required for float" on public.float_transactions;
create policy "Active subscription required for float"
  on public.float_transactions as restrictive
  for all to authenticated
  using (public.has_active_subscription())
  with check (public.has_active_subscription());
