-- Grant the existing install base 11 months of included access after the
-- payment-provider transition. Existing subscription records are preserved.
insert into public.user_subscriptions (
  user_id,
  status,
  start_date,
  expires_at,
  payment_reference,
  last_verification_date,
  updated_at
)
select
  u.id,
  'ACTIVE',
  now(),
  now() + interval '11 months',
  null,
  null,
  now()
from auth.users as u
on conflict (user_id) do nothing;

-- New accounts receive the same server-enforced included access period.
create or replace function public.initialize_included_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_subscriptions (
    user_id,
    status,
    start_date,
    expires_at,
    payment_reference,
    last_verification_date,
    updated_at
  ) values (
    new.id,
    'ACTIVE',
    coalesce(new.created_at, now()),
    coalesce(new.created_at, now()) + interval '11 months',
    null,
    null,
    now()
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.initialize_included_access() from public, anon, authenticated;

drop trigger if exists initialize_included_access_after_signup on auth.users;
create trigger initialize_included_access_after_signup
  after insert on auth.users
  for each row execute function public.initialize_included_access();
