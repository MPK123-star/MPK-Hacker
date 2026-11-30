
create extension if not exists pgcrypto;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  category text not null,
  file_key text not null unique,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.resources enable row level security;

-- Browser users cannot directly read or change resource records.
-- Server functions use the secret service-role key.
revoke all on public.resources from anon, authenticated;

