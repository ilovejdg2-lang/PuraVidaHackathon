begin;

-- Dual needs (economic + material) and material pledge lifecycle.
-- API role only; RLS not required for this MVP.

create table if not exists resq.campaign_needs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete cascade,
  kind text not null check (kind in ('economic', 'material')),
  title text not null check (length(trim(title)) between 1 and 150),
  description text not null default '' check (length(description) <= 2000),
  -- Material fields (null for economic)
  item_label text check (
    item_label is null or length(trim(item_label)) between 1 and 120
  ),
  presentation text check (
    presentation is null or length(trim(presentation)) between 1 and 500
  ),
  unit text check (
    unit is null
    or unit in (
      'bottles', 'packs', 'units', 'mattresses', 'blankets',
      'kits', 'liters', 'boxes', 'bags'
    )
  ),
  quantity_requested numeric(20, 4) check (
    quantity_requested is null or quantity_requested > 0
  ),
  -- Economic optional amount (primary economic need may mirror campaigns.goal_amount)
  amount_requested numeric(20, 7) check (
    amount_requested is null or amount_requested > 0
  ),
  asset_code text check (asset_code is null or asset_code = 'USDC'),
  priority integer not null default 100 check (priority between 0 and 1000),
  instructions text not null default '' check (length(instructions) <= 4000),
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (
      kind = 'material'
      and item_label is not null
      and unit is not null
      and quantity_requested is not null
      and amount_requested is null
      and asset_code is null
    )
    or (
      kind = 'economic'
      and item_label is null
      and presentation is null
      and unit is null
      and quantity_requested is null
      and (amount_requested is null or asset_code = 'USDC')
    )
  )
);

create index if not exists campaign_needs_campaign_idx
  on resq.campaign_needs (campaign_id, kind, status, priority, id);

-- At most one active economic need per campaign (mirrors primary money goal).
create unique index if not exists campaign_needs_one_active_economic_idx
  on resq.campaign_needs (campaign_id)
  where kind = 'economic' and status = 'active';

create table if not exists resq.material_pledges (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references resq.campaign_needs(id) on delete restrict,
  donor_user_id uuid not null references resq.profiles(id),
  quantity_pledged numeric(20, 4) not null check (quantity_pledged > 0),
  quantity_received_accepted numeric(20, 4) not null default 0
    check (quantity_received_accepted >= 0),
  quantity_cancelled numeric(20, 4) not null default 0
    check (quantity_cancelled >= 0),
  status text not null default 'registered' check (
    status in (
      'registered',
      'pending_delivery',
      'in_transit',
      'partially_received',
      'received',
      'cancelled'
    )
  ),
  delivery_mode text not null default 'dropoff' check (delivery_mode = 'dropoff'),
  contact_name text check (
    contact_name is null or length(trim(contact_name)) between 1 and 120
  ),
  contact_phone text check (
    contact_phone is null or length(trim(contact_phone)) between 5 and 40
  ),
  contact_note text check (
    contact_note is null or length(trim(contact_note)) <= 500
  ),
  characteristics text check (
    characteristics is null or length(trim(characteristics)) <= 1000
  ),
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    quantity_received_accepted + quantity_cancelled <= quantity_pledged
  ),
  unique (donor_user_id, idempotency_key)
);

create index if not exists material_pledges_need_idx
  on resq.material_pledges (need_id, status, created_at desc, id);

create index if not exists material_pledges_donor_idx
  on resq.material_pledges (donor_user_id, created_at desc, id);

create table if not exists resq.material_pledge_events (
  id bigint generated always as identity primary key,
  pledge_id uuid not null references resq.material_pledges(id) on delete cascade,
  actor uuid references resq.profiles(id),
  from_status text,
  to_status text not null,
  quantity_delta numeric(20, 4),
  note text not null default '' check (length(note) <= 1000),
  occurred_at timestamptz not null default now()
);

create index if not exists material_pledge_events_pledge_idx
  on resq.material_pledge_events (pledge_id, occurred_at desc, id);

-- Ensure demo/fixture flag exists for internal seed marking.
alter table resq.campaigns
  add column if not exists demo boolean not null default false;

grant select, insert, update on resq.campaign_needs to resq_api;
grant select, insert, update on resq.material_pledges to resq_api;
grant select, insert on resq.material_pledge_events to resq_api;
grant usage, select on sequence resq.material_pledge_events_id_seq to resq_api;

commit;
