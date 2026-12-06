-- Minimal storage.buckets stub for Neon (Supabase Storage is not present).
-- Custody evidence upload still expects a bucket row; object storage remains
-- out of process for Neon previews unless wired separately.
begin;

do $$
begin
  if not exists (select 1 from pg_namespace where nspname = 'storage') then
    execute 'create schema storage';
  end if;
end $$;

do $$
begin
  if to_regclass('storage.buckets') is null then
    execute $c$
      create table storage.buckets (
        id text primary key,
        name text not null unique,
        public boolean not null default false,
        file_size_limit bigint,
        allowed_mime_types text[]
      )
    $c$;
  end if;
end $$;

commit;
