begin;

-- A prepared release is not a payment. The on-chain receipt is recorded separately.
create table resq.custody_release_intents (
  disbursement_id uuid primary key references resq.campaign_disbursements(id) on delete restrict,
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  signer_address text not null,
  unsigned_xdr text not null,
  prepared_hash text not null,
  prepared_at timestamptz not null default now(),
  tx_hash text unique,
  ledger bigint,
  confirmed_at timestamptz,
  check ((tx_hash is null and ledger is null and confirmed_at is null)
    or (tx_hash is not null and ledger is not null))
);
create unique index custody_one_pending_release_per_campaign
  on resq.custody_release_intents(campaign_id) where confirmed_at is null;
grant select, insert, update on resq.custody_release_intents to resq_api;

commit;
