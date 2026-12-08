begin;

-- Only campaigns explicitly created for the Testnet automation may be paid by it.
alter table resq.campaigns add column if not exists demo_auto_release boolean not null default false;

-- The signed envelope is persisted before submission so restarts retry the SAME hash,
-- never a new approval or release. No private key is stored in Postgres.
create table resq.testnet_auto_releases (
  campaign_id uuid primary key references resq.campaigns(id) on delete restrict,
  contract_id text not null unique,
  status text not null check (status in ('ready','approval_pending','release_pending','confirmed','failed')),
  approval_xdr text,
  approval_hash text,
  release_xdr text,
  release_hash text,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,
  check (status <> 'approval_pending' or (approval_xdr is not null and approval_hash is not null)),
  check (status not in ('release_pending','confirmed') or (release_xdr is not null and release_hash is not null))
);

grant select, insert, update on resq.testnet_auto_releases to resq_api;

commit;
