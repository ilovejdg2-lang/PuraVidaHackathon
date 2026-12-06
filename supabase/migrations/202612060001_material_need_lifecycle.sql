begin;

-- Material need lifecycle state, aligned with the product vision
-- ("Proquesta Inicial"): pendiente → parcialmente cubierta → cubierta →
-- en compra → en tránsito → entregada.
--
-- This column is a denormalized cache of the derived stage. The API
-- recomputes it from the aggregates (pledges + contribution lines +
-- distributions) and refreshes it after each material mutation, so it is
-- safe as a filter/index even when legacy rows exist (they default to
-- 'pendiente' and are refreshed on the next mutation that touches them).

alter table resq.campaign_needs
  add column if not exists lifecycle_status text not null default 'pendiente'
    check (
      lifecycle_status in (
        'pendiente',
        'parcialmente_cubierta',
        'cubierta',
        'en_compra',
        'en_transito',
        'entregada'
      )
    );

create index if not exists campaign_needs_lifecycle_idx
  on resq.campaign_needs (campaign_id, lifecycle_status);

commit;
