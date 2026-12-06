-- Auth.js does not populate Supabase auth.users. Keep profiles.id as uuid
-- (Auth.js UUID v5 subjects) but drop the FK so inserts no longer require
-- CREATE/INSERT on schema auth (blocked for non-supabase_admin roles).
begin;

alter table resq.profiles
  drop constraint if exists profiles_id_fkey;

commit;
