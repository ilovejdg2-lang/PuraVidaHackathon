-- Allow the API role to upsert Auth.js-mapped profile subjects into auth.users
-- when the table is a Neon stub. On Supabase, auth.users is owned by
-- supabase_admin and grants may be rejected — ignore those failures.
begin;
do $$
begin
  grant usage on schema auth to resq_api;
exception
  when insufficient_privilege then
    raise notice 'skip grant usage on auth (insufficient_privilege)';
  when undefined_object then
    raise notice 'skip grant usage on auth (role/schema missing)';
end $$;

do $$
begin
  grant select, insert on auth.users to resq_api;
exception
  when insufficient_privilege then
    raise notice 'skip grant on auth.users (insufficient_privilege)';
  when undefined_table then
    raise notice 'skip grant on auth.users (table missing)';
  when undefined_object then
    raise notice 'skip grant on auth.users (role missing)';
end $$;
commit;
