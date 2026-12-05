begin;

-- Keep the exact approval the verifier signed, so an unrelated XDR cannot be submitted.
create table resq.custody_approval_intents (
  disbursement_id uuid primary key references resq.campaign_disbursements(id) on delete restrict,
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  approver_address text not null,
  unsigned_xdr text not null,
  prepared_hash text not null,
  prepared_at timestamptz not null default now(),
  tx_hash text unique,
  ledger bigint,
  check ((tx_hash is null and ledger is null) or (tx_hash is not null and ledger is not null))
);
grant select, insert, update on resq.custody_approval_intents to resq_api;

-- Evidence files remain private; only the API may mint short-lived read links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('custody-evidence', 'custody-evidence', false, 5242880,
  array['image/jpeg','image/png','application/pdf']) on conflict (id) do nothing;
alter table resq.campaign_evidences add column storage_path text;
create unique index custody_evidence_storage_path on resq.campaign_evidences(storage_path)
  where storage_path is not null;

commit;
