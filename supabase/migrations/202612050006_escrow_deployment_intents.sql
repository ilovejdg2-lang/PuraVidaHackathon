begin;

-- A prepared escrow is not a deployed escrow. Save the exact XDR and intended
-- contract so a lost network response cannot create a second campaign escrow.
create table resq.campaign_escrow_deployments (
  campaign_id uuid primary key references resq.campaigns(id) on delete restrict,
  signer_address text not null,
  approver_address text not null,
  release_signer_address text not null,
  contract_id text not null unique,
  unsigned_xdr text not null,
  prepared_hash text not null,
  prepared_at timestamptz not null default now(),
  tx_hash text unique,
  ledger bigint,
  confirmed_at timestamptz,
  check ((tx_hash is null and ledger is null) or (tx_hash is not null and ledger is not null))
);
grant select, insert, update on resq.campaign_escrow_deployments to resq_api;

commit;
