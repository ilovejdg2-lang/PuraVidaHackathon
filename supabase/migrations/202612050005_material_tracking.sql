begin;

-- Material tracking: points, multi-line contributions, packages, distribution,
-- org/donor chat, and sandbox geo mail.
-- material_pledges stays readable. New pledges use material_contributions.
-- No live GPS. Points are addresses only.

create table if not exists resq.material_points (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete cascade,
  kind text not null check (kind in ('dropoff', 'purchase')),
  name text not null check (length(trim(name)) between 1 and 120),
  address text not null check (length(trim(address)) between 1 and 300),
  instructions text not null default '' check (length(instructions) <= 1000),
  active boolean not null default true,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists material_points_campaign_idx
  on resq.material_points (campaign_id, active, kind, id);

create table if not exists resq.material_contributions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  donor_user_id uuid not null references resq.profiles(id),
  point_id uuid references resq.material_points(id),
  public_code text not null unique,
  status text not null default 'registered' check (
    status in (
      'registered',
      'packaged',
      'in_transit',
      'partially_received',
      'received',
      'distributed',
      'cancelled'
    )
  ),
  delivery_mode text not null default 'dropoff'
    check (delivery_mode in ('dropoff', 'purchase')),
  contact_name text check (
    contact_name is null or length(trim(contact_name)) between 1 and 120
  ),
  contact_phone text check (
    contact_phone is null or length(trim(contact_phone)) between 5 and 40
  ),
  contact_note text check (
    contact_note is null or length(trim(contact_note)) <= 500
  ),
  idempotency_key uuid not null,
  demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (donor_user_id, idempotency_key),
  check (public_code ~ '^PV-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$')
);

create index if not exists material_contributions_campaign_idx
  on resq.material_contributions (campaign_id, created_at desc, id);

create index if not exists material_contributions_donor_idx
  on resq.material_contributions (donor_user_id, created_at desc, id);

create table if not exists resq.material_contribution_lines (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references resq.material_contributions(id) on delete cascade,
  need_id uuid not null references resq.campaign_needs(id) on delete restrict,
  quantity numeric(20, 4) not null check (quantity > 0),
  quantity_received numeric(20, 4) not null default 0 check (quantity_received >= 0),
  quantity_cancelled numeric(20, 4) not null default 0 check (quantity_cancelled >= 0),
  characteristics text check (
    characteristics is null or length(trim(characteristics)) <= 1000
  ),
  check (quantity_received + quantity_cancelled <= quantity),
  unique (contribution_id, need_id)
);

create index if not exists material_contribution_lines_need_idx
  on resq.material_contribution_lines (need_id);

create table if not exists resq.material_shipments (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null references resq.material_contributions(id) on delete cascade,
  status text not null default 'open'
    check (status in ('open', 'sealed', 'in_transit', 'received')),
  created_at timestamptz not null default now()
);

create index if not exists material_shipments_contribution_idx
  on resq.material_shipments (contribution_id, created_at desc);

create table if not exists resq.material_packages (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references resq.material_shipments(id) on delete cascade,
  public_code text not null unique,
  status text not null default 'labeled' check (
    status in (
      'labeled',
      'in_transit',
      'partially_received',
      'received',
      'distributed'
    )
  ),
  created_at timestamptz not null default now(),
  check (public_code ~ '^PK-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$')
);

create index if not exists material_packages_shipment_idx
  on resq.material_packages (shipment_id, created_at);

create table if not exists resq.material_package_contents (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references resq.material_packages(id) on delete cascade,
  line_id uuid not null references resq.material_contribution_lines(id) on delete restrict,
  quantity numeric(20, 4) not null check (quantity > 0),
  quantity_accepted numeric(20, 4) not null default 0 check (quantity_accepted >= 0),
  check (quantity_accepted <= quantity),
  unique (package_id, line_id)
);

create table if not exists resq.material_flow_events (
  id bigint generated always as identity primary key,
  contribution_id uuid not null references resq.material_contributions(id) on delete cascade,
  package_id uuid references resq.material_packages(id) on delete set null,
  actor uuid references resq.profiles(id),
  kind text not null check (length(kind) between 1 and 40),
  from_status text,
  to_status text,
  note text not null default '' check (length(note) <= 1000),
  occurred_at timestamptz not null default now()
);

create index if not exists material_flow_events_contribution_idx
  on resq.material_flow_events (contribution_id, occurred_at asc, id);

create table if not exists resq.material_distributions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references resq.campaigns(id) on delete restrict,
  need_id uuid not null references resq.campaign_needs(id) on delete restrict,
  contribution_id uuid references resq.material_contributions(id) on delete set null,
  package_id uuid references resq.material_packages(id) on delete set null,
  quantity numeric(20, 4) not null check (quantity > 0),
  note text not null default '' check (length(note) <= 1000),
  actor uuid references resq.profiles(id),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists material_distributions_need_idx
  on resq.material_distributions (need_id, created_at desc);

create table if not exists resq.chat_threads (
  id uuid primary key default gen_random_uuid(),
  contribution_id uuid not null unique
    references resq.material_contributions(id) on delete cascade,
  campaign_id uuid not null references resq.campaigns(id) on delete cascade,
  donor_user_id uuid not null references resq.profiles(id),
  organization_id uuid not null references resq.organizations(id),
  created_at timestamptz not null default now()
);

create table if not exists resq.chat_messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references resq.chat_threads(id) on delete cascade,
  author_user_id uuid not null references resq.profiles(id),
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_thread_idx
  on resq.chat_messages (thread_id, created_at asc, id);

alter table resq.profiles
  add column if not exists notify_email text,
  add column if not exists notify_countries text[] not null default '{}',
  add column if not exists notify_subdivisions text[] not null default '{}',
  add column if not exists notify_enabled boolean not null default false;

alter table resq.profiles
  drop constraint if exists profiles_notify_email_len;

alter table resq.profiles
  add constraint profiles_notify_email_len check (
    notify_email is null or (
      length(trim(notify_email)) between 5 and 200
      and position('@' in notify_email) > 1
    )
  );

create table if not exists resq.mail_outbox (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind = 'campaign_published'),
  campaign_id uuid references resq.campaigns(id) on delete cascade,
  recipient_user_id uuid references resq.profiles(id),
  recipient_email text not null check (length(trim(recipient_email)) between 5 and 200),
  subject text not null check (length(subject) between 1 and 200),
  body text not null check (length(body) between 1 and 4000),
  status text not null default 'sandbox' check (status = 'sandbox'),
  created_at timestamptz not null default now(),
  unique (kind, campaign_id, recipient_user_id)
);

create index if not exists mail_outbox_campaign_idx
  on resq.mail_outbox (campaign_id, created_at desc);

grant select, insert, update on resq.material_points to resq_api;
grant select, insert, update on resq.material_contributions to resq_api;
grant select, insert, update on resq.material_contribution_lines to resq_api;
grant select, insert, update on resq.material_shipments to resq_api;
grant select, insert, update on resq.material_packages to resq_api;
grant select, insert, update on resq.material_package_contents to resq_api;
grant select, insert on resq.material_flow_events to resq_api;
grant usage, select on sequence resq.material_flow_events_id_seq to resq_api;
grant select, insert on resq.material_distributions to resq_api;
grant select, insert on resq.chat_threads to resq_api;
grant select, insert on resq.chat_messages to resq_api;
grant usage, select on sequence resq.chat_messages_id_seq to resq_api;
grant select, insert on resq.mail_outbox to resq_api;

revoke update on resq.profiles from resq_api;
grant select, insert (id), update (
  active,
  phone,
  address_city,
  country_code,
  notify_email,
  notify_countries,
  notify_subdivisions,
  notify_enabled
) on resq.profiles to resq_api;

commit;
