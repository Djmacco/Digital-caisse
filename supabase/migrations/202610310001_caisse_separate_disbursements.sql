-- Add separate source transaction values for Caisse disbursements.
-- Existing `decaissements` values are retained as legacy, unallocated amounts.
alter table public.caisse_transactions
  add column if not exists decaissement_cash bigint not null default 0,
  add column if not exists decaissement_momo bigint not null default 0;

