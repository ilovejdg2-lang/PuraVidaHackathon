-- Allow the API role to upsert Auth.js-mapped profile subjects into the
-- Neon/Supabase-compatible auth.users stub (or real Supabase auth.users).
begin;
grant usage on schema auth to resq_api;
grant select, insert on auth.users to resq_api;
commit;
