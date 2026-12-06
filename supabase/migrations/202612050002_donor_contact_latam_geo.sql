begin;

-- Donor contact on profile (auth remains Google; phone is data only).
alter table resq.profiles
  add column if not exists phone text,
  add column if not exists address_city text,
  add column if not exists country_code char(2);

alter table resq.profiles
  drop constraint if exists profiles_country_code_len;

alter table resq.profiles
  add constraint profiles_country_code_len check (
    country_code is null or char_length(country_code) = 2
  );

alter table resq.profiles
  drop constraint if exists profiles_phone_len;

alter table resq.profiles
  add constraint profiles_phone_len check (
    phone is null or (length(trim(phone)) between 5 and 40)
  );

alter table resq.profiles
  drop constraint if exists profiles_address_city_len;

alter table resq.profiles
  add constraint profiles_address_city_len check (
    address_city is null or (length(trim(address_city)) between 1 and 200)
  );

-- Campaign emergency geo + who can help.
alter table resq.campaigns
  add column if not exists country_code char(2),
  add column if not exists subdivision_code text,
  add column if not exists subdivision_label text,
  add column if not exists helper_countries text[] not null default '{}',
  add column if not exists helper_subdivisions jsonb not null default '[]'::jsonb;

alter table resq.campaigns
  drop constraint if exists campaigns_country_code_len;

alter table resq.campaigns
  add constraint campaigns_country_code_len check (
    country_code is null or char_length(country_code) = 2
  );

alter table resq.campaigns
  drop constraint if exists campaigns_subdivision_pair;

alter table resq.campaigns
  add constraint campaigns_subdivision_pair check (
    (subdivision_code is null and subdivision_label is null)
    or (
      subdivision_code is not null
      and subdivision_label is not null
      and length(trim(subdivision_code)) between 1 and 32
      and length(trim(subdivision_label)) between 1 and 120
    )
  );

create index if not exists campaigns_country_idx
  on resq.campaigns (country_code)
  where country_code is not null;

create index if not exists campaigns_helper_countries_idx
  on resq.campaigns using gin (helper_countries);

-- Allow API to update contact columns (previously update(active) only).
revoke update on resq.profiles from resq_api;
grant select, insert (id), update (active, phone, address_city, country_code)
  on resq.profiles to resq_api;

commit;
