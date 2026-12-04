begin;

-- Desembolsos: el módulo de transparencia consulta estos estados; no ejecuta pagos.
create table resq.campaign_disbursements (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  amount numeric(20, 7) not null check (amount > 0),
  asset_code text not null default 'USDC' check (asset_code = 'USDC'),
  status text not null default 'requested' check (
    status in (
      'requested',
      'in_review',
      'approved',
      'rejected',
      'submitted',
      'confirmed',
      'failed'
    )
  ),
  recipient_label text not null check (length(trim(recipient_label)) between 1 and 200),
  justification text not null check (length(trim(justification)) between 1 and 4000),
  requested_by uuid not null references resq.profiles(id),
  reviewed_by uuid references resq.profiles(id),
  review_note text check (review_note is null or length(trim(review_note)) between 1 and 1000),
  network text not null default 'testnet' check (network = 'testnet'),
  tx_hash text,
  operation_index integer not null default 0 check (operation_index >= 0),
  demo boolean not null default false,
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  submitted_at timestamptz,
  confirmed_at timestamptz,
  updated_at timestamptz not null default now(),
  check (
    (status = 'confirmed' and tx_hash is not null and length(trim(tx_hash)) between 1 and 128)
    or (status <> 'confirmed')
  ),
  unique (network, tx_hash, operation_index)
);

create index campaign_disbursements_campaign_idx
  on resq.campaign_disbursements (campaign_id, requested_at desc, id);
create index campaign_disbursements_confirmed_idx
  on resq.campaign_disbursements (campaign_id)
  where status = 'confirmed';

create table resq.campaign_disbursement_events (
  id bigint generated always as identity primary key,
  disbursement_id uuid not null references resq.campaign_disbursements(id) on delete cascade,
  actor uuid references resq.profiles(id),
  from_status text,
  to_status text not null,
  reason text not null check (length(trim(reason)) > 0),
  occurred_at timestamptz not null default now()
);

-- Evidencias públicas/privadas. No se suben a un bucket abierto desde este módulo.
create table resq.campaign_evidences (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  disbursement_id uuid references resq.campaign_disbursements(id) on delete set null,
  organization_id uuid not null references resq.organizations(id),
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null check (length(trim(description)) between 1 and 4000),
  file_kind text not null check (file_kind in ('text', 'image', 'document', 'link')),
  mime_type text check (mime_type is null or length(trim(mime_type)) between 3 and 100),
  public_url text check (
    public_url is null
    or (
      length(trim(public_url)) between 8 and 2000
      and public_url ~* '^https://'
    )
  ),
  content_hash text check (
    content_hash is null
    or length(trim(content_hash)) between 8 and 128
  ),
  visibility text not null default 'private' check (visibility in ('public', 'private')),
  review_status text not null default 'submitted' check (
    review_status in ('submitted', 'reviewed', 'approved', 'rejected')
  ),
  created_by uuid not null references resq.profiles(id),
  created_at timestamptz not null default now()
);

create index campaign_evidences_public_idx
  on resq.campaign_evidences (campaign_id, created_at desc, id)
  where visibility = 'public';

create table resq.campaign_sync_state (
  campaign_id uuid primary key references resq.campaigns(id) on delete cascade,
  sync_status text not null default 'local_only' check (
    sync_status in ('ok', 'stale', 'error', 'local_only')
  ),
  last_synced_at timestamptz,
  last_error text,
  source_note text not null default 'Registro local de aportes y desembolsos confirmados',
  updated_at timestamptz not null default now()
);

grant select, insert, update on resq.campaign_disbursements to resq_api;
grant select, insert on resq.campaign_disbursement_events to resq_api;
grant select, insert, update on resq.campaign_evidences to resq_api;
grant select, insert, update on resq.campaign_sync_state to resq_api;

commit;
