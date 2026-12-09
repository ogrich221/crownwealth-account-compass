create table public.translations (
  lang text not null,
  source text not null,
  source_hash text generated always as (md5(source)) stored,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (lang, source_hash)
);
grant all on public.translations to service_role;
alter table public.translations enable row level security;
comment on table public.translations is 'Machine translations of website text. Server-only: no client grants or policies on purpose.';