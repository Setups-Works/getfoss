-- Run once in the Supabase SQL editor.
create table if not exists public.getfoss_kv (
  pk text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
-- No policies on purpose: only the secret key (which skips row level security) can read or write.
alter table public.getfoss_kv enable row level security;
revoke all on public.getfoss_kv from anon, authenticated;
grant all on public.getfoss_kv to service_role;
