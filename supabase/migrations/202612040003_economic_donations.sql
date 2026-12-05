begin;

-- Custody operators attest this association after checking the deployed escrow
-- and its receiver. The campaign manager and web runtime cannot write it.
create table resq.donation_escrows (
  campaign_id uuid primary key references resq.campaigns(id),
  contract_id text not null unique check (contract_id ~ '^C[A-Z2-7]{55}$'),
  receiver_wallet_id uuid not null references resq.wallets(id)
);

alter table resq.campaign_contributions
  add column wallet_id uuid,
  add column escrow_contract_id text,
  add column idempotency_key uuid,
  add column unsigned_xdr text,
  add column inner_hash text,
  add column verified_ledger bigint,
  add column last_checked_at timestamptz,
  add column verified_event_index integer,
  add foreign key (wallet_id, donor_user_id) references resq.wallets(id, user_id),
  add unique (donor_user_id, idempotency_key),
  add check (verified_ledger is null or
    (verified_ledger > 0 and verified_event_index >= 0 and verified_event_index is not null
      and status in ('confirmed','refunded') and wallet_id is not null and not demo));

create index contributions_donor_history_idx
  on resq.campaign_contributions (donor_user_id, created_at desc, id desc)
  where idempotency_key is not null;

create index contributions_pending_verification_idx
  on resq.campaign_contributions (created_at, id)
  where status = 'pending' and tx_hash is not null and idempotency_key is not null;

create view resq.donation_targets as
  select c.id, c.status, c.escrow_status, c.escrow_contract_id, c.name,
         o.name as organization_name, o.status as organization_status
  from resq.campaigns c
  join resq.organizations o on o.id = c.organization_id
  join resq.donation_escrows e on e.campaign_id = c.id and e.contract_id = c.escrow_contract_id
  join resq.designations d on d.organization_id = o.id and d.wallet_id = e.receiver_wallet_id and d.active
  join resq.memberships m on m.organization_id = d.organization_id and m.user_id = d.user_id and m.active
  join resq.profiles p on p.id = d.user_id and p.active;

create role resq_donation_web nologin;
grant usage on schema resq to resq_donation_web;
grant select (id, active) on resq.profiles to resq_donation_web;
grant select (id, user_id, address, network) on resq.wallets to resq_donation_web;
grant select on resq.donation_targets to resq_donation_web, resq_api;
grant select (id, donor_user_id, campaign_id, wallet_id, amount, escrow_contract_id, status,
    tx_hash, unsigned_xdr, inner_hash, idempotency_key)
  on resq.campaign_contributions to resq_donation_web;
grant insert (campaign_id, donor_user_id, amount, recorded_by, wallet_id,
    escrow_contract_id, idempotency_key, unsigned_xdr, inner_hash)
  on resq.campaign_contributions to resq_donation_web;
grant update (tx_hash)
  on resq.campaign_contributions to resq_donation_web;
alter table resq.campaign_contributions alter column status set default 'pending';

commit;
