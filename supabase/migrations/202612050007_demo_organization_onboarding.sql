begin;

-- Demo organizations pass the existing Testnet campaign checks, but must not
-- be mistaken for institutions that were verified outside this MVP.
alter table resq.organizations add column is_demo boolean not null default false;

-- One self-serve organization per person, including concurrent/retried requests.
create table resq.demo_organization_owners (
  user_id uuid primary key references resq.profiles(id) on delete restrict,
  organization_id uuid not null unique references resq.organizations(id) on delete restrict,
  created_at timestamptz not null default now()
);
grant select, insert on resq.demo_organization_owners to resq_api;

commit;
