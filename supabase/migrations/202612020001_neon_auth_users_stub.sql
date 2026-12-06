-- Neon / plain Postgres stub for Supabase-shaped auth.users.
-- Required so 202612030001_identity.sql can create resq.profiles with
-- references auth.users(id). Auth.js subjects are mapped to UUID v5 before
-- insert (see packages/shared authjsProfileId); rows are upserted here.
begin;
create schema if not exists auth;

create table if not exists auth.users (
  id uuid primary key,
  email text,
  raw_app_meta_data jsonb not null default '{}'::jsonb,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Application role may exist only after identity migration; grant later there.
commit;
