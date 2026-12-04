begin;

create table resq.campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references resq.organizations(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 150),
  emergency_description text not null check (length(trim(emergency_description)) between 1 and 4000),
  fund_purpose text not null check (length(trim(fund_purpose)) between 1 and 2000),
  beneficiary_description text not null check (length(trim(beneficiary_description)) between 1 and 2000),
  beneficiary_count integer check (beneficiary_count is null or beneficiary_count > 0),
  beneficiary_unit text check (
    beneficiary_unit is null
    or beneficiary_unit in ('people', 'families')
  ),
  check (
    (beneficiary_count is null and beneficiary_unit is null)
    or (beneficiary_count is not null and beneficiary_unit is not null)
  ),
  location text not null check (length(trim(location)) between 1 and 200),
  goal_amount numeric(20, 7) not null check (goal_amount > 0),
  asset_code text not null default 'USDC' check (asset_code = 'USDC'),
  status text not null default 'draft' check (
    status in ('draft', 'active', 'paused', 'closed', 'cancelled')
  ),
  escrow_status text not null default 'none' check (
    escrow_status in ('none', 'preparing', 'ready', 'failed')
  ),
  escrow_contract_id text check (
    escrow_contract_id is null
    or length(trim(escrow_contract_id)) between 1 and 128
  ),
  created_by uuid not null references resq.profiles(id),
  updated_by uuid not null references resq.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index campaigns_public_idx on resq.campaigns (status, updated_at desc, id)
  where status in ('active', 'paused', 'closed');
create index campaigns_org_idx on resq.campaigns (organization_id, updated_at desc, id);
create index campaigns_search_idx on resq.campaigns
  using gin (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(location, '')));

create table resq.campaign_status_events (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references resq.campaigns(id) on delete cascade,
  actor uuid references resq.profiles(id),
  from_status text,
  to_status text not null,
  reason text not null check (length(trim(reason)) > 0),
  occurred_at timestamptz not null default now()
);
create index on resq.campaign_status_events (campaign_id, occurred_at desc, id);

create table resq.campaign_contributions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  donor_user_id uuid references resq.profiles(id),
  amount numeric(20, 7) not null check (amount > 0),
  asset_code text not null default 'USDC' check (asset_code = 'USDC'),
  status text not null check (
    status in ('pending', 'confirmed', 'failed', 'refunded')
  ),
  network text not null default 'testnet' check (network = 'testnet'),
  tx_hash text,
  operation_index integer not null default 0 check (operation_index >= 0),
  demo boolean not null default false,
  recorded_by uuid not null references resq.profiles(id),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  check (
    (status = 'confirmed' and tx_hash is not null and length(trim(tx_hash)) between 1 and 128)
    or (status <> 'confirmed')
  ),
  unique (network, tx_hash, operation_index)
);

create index contributions_campaign_confirmed_idx
  on resq.campaign_contributions (campaign_id)
  where status = 'confirmed';

grant select, insert, update on resq.campaigns to resq_api;
grant select, insert on resq.campaign_status_events to resq_api;
grant select, insert, update on resq.campaign_contributions to resq_api;

commit;
