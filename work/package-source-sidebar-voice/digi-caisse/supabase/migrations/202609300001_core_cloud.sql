create extension if not exists pgcrypto;

-- Only source transaction values are synchronized. TOTAL/SOLDE/SOLDES are always
-- recalculated by the desktop's financial rules and are deliberately absent here.
create table if not exists public.caisse_transactions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  numero bigint not null,
  date date not null,
  noms text not null,
  localites text not null default '',
  sim text not null default '',
  numero_agent text not null default '',
  cash bigint not null default 0 check (cash >= 0),
  momo bigint not null default 0 check (momo >= 0),
  decaissements bigint not null default 0 check (decaissements >= 0),
  observations text not null default '',
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_synced_at timestamptz,
  device_id text not null,
  unique(user_id, numero)
);
create index if not exists caisse_user_updated on public.caisse_transactions(user_id, updated_at);
alter table public.caisse_transactions enable row level security;
create policy "Users manage own caisse" on public.caisse_transactions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.float_transactions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  numero bigint not null,
  date date not null,
  noms text not null,
  numeros text not null default '',
  appro bigint not null default 0 check (appro >= 0),
  versements bigint not null default 0 check (versements >= 0),
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_synced_at timestamptz,
  device_id text not null,
  unique(user_id, numero)
);
create index if not exists float_user_updated on public.float_transactions(user_id, updated_at);
alter table public.float_transactions enable row level security;
create policy "Users manage own float" on public.float_transactions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.subscription_payments (
  reference text primary key,
  provider_reference text unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null check (amount = 25000),
  currency text not null check (currency = 'XAF'),
  status text not null check (status in ('PENDING','ACTIVE','EXPIRED','CANCELLED','FAILED')),
  provider_status text,
  starts_at timestamptz,
  expires_at timestamptz,
  last_verified_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.subscription_payments enable row level security;
create policy "Users read own subscription payments" on public.subscription_payments for select to authenticated using (auth.uid() = user_id);
-- No client INSERT/UPDATE policy: only trusted Edge Functions with the service role
-- can initialize or activate a subscription after provider verification.

create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null check (status in ('ACTIVE','EXPIRED','PENDING','CANCELLED')),
  start_date timestamptz,
  expires_at timestamptz,
  payment_reference text references public.subscription_payments(reference),
  last_verification_date timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.user_subscriptions enable row level security;
create policy "Users read own subscription" on public.user_subscriptions for select to authenticated using (auth.uid() = user_id);

create or replace function public.activate_verified_subscription(p_user_id uuid, p_reference text, p_verified_at timestamptz)
returns public.user_subscriptions language plpgsql security definer set search_path = public as $$
declare payment public.subscription_payments; current_sub public.user_subscriptions; starts timestamptz; expires timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  select * into payment from public.subscription_payments where reference = p_reference and user_id = p_user_id for update;
  if not found or payment.provider_status <> 'complete' or payment.amount <> 25000 or payment.currency <> 'XAF' then
    raise exception 'Payment is not verified for this subscription';
  end if;
  if payment.status = 'ACTIVE' then
    select * into current_sub from public.user_subscriptions where user_id = p_user_id;
    return current_sub;
  end if;
  select * into current_sub from public.user_subscriptions where user_id = p_user_id for update;
  starts := greatest(coalesce(current_sub.expires_at, p_verified_at), p_verified_at);
  expires := starts + interval '12 months';
  update public.subscription_payments set status='ACTIVE', starts_at=starts, expires_at=expires, last_verified_at=p_verified_at where reference=p_reference;
  insert into public.user_subscriptions(user_id,status,start_date,expires_at,payment_reference,last_verification_date,updated_at)
    values(p_user_id,'ACTIVE',starts,expires,p_reference,p_verified_at,p_verified_at)
    on conflict(user_id) do update set status='ACTIVE',start_date=excluded.start_date,expires_at=excluded.expires_at,payment_reference=excluded.payment_reference,last_verification_date=excluded.last_verification_date,updated_at=excluded.updated_at;
  return (select s from public.user_subscriptions s where s.user_id=p_user_id);
end; $$;
revoke all on function public.activate_verified_subscription(uuid,text,timestamptz) from public, anon, authenticated;
grant execute on function public.activate_verified_subscription(uuid,text,timestamptz) to service_role;
