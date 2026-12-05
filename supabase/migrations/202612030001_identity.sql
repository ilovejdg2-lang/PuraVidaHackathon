begin;
create schema resq;
create role resq_api nologin;
revoke all on schema resq from public;
grant usage on schema resq to resq_api;

create table resq.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  platform_admin boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table resq.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  kind text not null check (kind in ('authority','ngo','shelter','association','supplier')),
  status text not null default 'pending' check (status in ('pending','verified','suspended')),
  categories text[] not null default '{}',
  check ((kind='supplier') = (cardinality(categories)>0))
);
create table resq.memberships (
  organization_id uuid references resq.organizations,
  user_id uuid references resq.profiles,
  role text not null check (role in ('operator','viewer')),
  active boolean not null default true,
  primary key (organization_id,user_id)
);
create table resq.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references resq.profiles,
  network text not null check (network='testnet'),
  address text not null,
  verified_at timestamptz not null default now(),
  unique(network,address), unique(id,user_id)
);
create table resq.designations (
  organization_id uuid primary key,
  user_id uuid not null,
  wallet_id uuid not null,
  active boolean not null default true,
  foreign key (organization_id,user_id) references resq.memberships,
  foreign key (wallet_id,user_id) references resq.wallets(id,user_id)
);
create table resq.challenges (
  id uuid primary key,
  user_id uuid not null references resq.profiles,
  address text not null, message text not null,
  expires_at timestamptz not null
);
create index on resq.challenges(expires_at);
create table resq.audit (
  id bigint generated always as identity primary key,
  actor uuid references resq.profiles,
  action text not null, subject uuid not null,
  reason text not null check (length(trim(reason)) > 0),
  detail jsonb not null,
  occurred_at timestamptz not null default now()
);
grant select,insert(id),update(active) on resq.profiles to resq_api;
grant select,insert,update on resq.organizations,resq.memberships,resq.designations to resq_api;
grant select,insert on resq.wallets,resq.audit to resq_api;
grant select,insert,update,delete on resq.challenges to resq_api;
commit;
