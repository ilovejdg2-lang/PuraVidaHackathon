-- Compatible stub for environments without Supabase Auth (e.g. Neon).
-- On Supabase, schema auth + auth.users already exist and are owned by
-- supabase_admin: CREATE TABLE IF NOT EXISTS still requires CREATE on the
-- schema, so we only create when the relation is missing.
begin;

do $$
begin
  if not exists (
    select 1 from pg_namespace where nspname = 'auth'
  ) then
    execute 'create schema auth';
  end if;
end $$;

do $$
begin
  if to_regclass('auth.users') is null then
    execute $c$
      create table auth.users (
        id uuid primary key,
        email text,
        raw_app_meta_data jsonb not null default '{}'::jsonb,
        raw_user_meta_data jsonb not null default '{}'::jsonb,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    $c$;
  end if;
end $$;

commit;
