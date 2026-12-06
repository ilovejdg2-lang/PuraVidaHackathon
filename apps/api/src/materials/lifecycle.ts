import {
  deriveNeedLifecycle,
  formatQuantity,
  parseQuantity,
  type MaterialNeedLifecycleStatus,
} from '@humanitarian-platform/shared';
import type { PoolClient } from 'pg';

type NeedRow = {
  id: string;
  kind: string;
  quantity_requested: string | null;
};

function pgCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error && 'code' in error) {
    const code = (error as { code: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

/** Signals that a need's flow is in a purchase or in-transit stage. */
export type NeedFlowSignals = {
  hasPurchasePending: boolean;
  hasTransitPending: boolean;
};

async function loadNeedFlowSignals(
  db: PoolClient,
  needId: string,
): Promise<NeedFlowSignals> {
  await db.query('SAVEPOINT need_lifecycle_signals');
  try {
    const { rows } = await db.query(
      `select
         exists(
           select 1
           from resq.material_contributions c
           join resq.material_contribution_lines l on l.contribution_id = c.id
           where l.need_id = $1
             and c.delivery_mode = 'purchase'
             and c.status not in ('received','distributed','cancelled')
             and l.quantity - l.quantity_received - l.quantity_cancelled > 0.00005
         ) as has_purchase_pending,
         exists(
           select 1 from resq.material_pledges p
           where p.need_id = $1 and p.status = 'in_transit'
             and p.quantity_pledged - p.quantity_received_accepted - p.quantity_cancelled > 0.00005
         ) or exists(
           select 1
           from resq.material_contributions c
           join resq.material_contribution_lines l on l.contribution_id = c.id
           where l.need_id = $1
             and c.delivery_mode = 'dropoff'
             and c.status = 'in_transit'
             and l.quantity - l.quantity_received - l.quantity_cancelled > 0.00005
         ) as has_transit_pending`,
      [needId],
    );
    await db.query('RELEASE SAVEPOINT need_lifecycle_signals');
    const row = rows[0] as
      | { has_purchase_pending: boolean; has_transit_pending: boolean }
      | undefined;
    return {
      hasPurchasePending: row?.has_purchase_pending === true,
      hasTransitPending: row?.has_transit_pending === true,
    };
  } catch (error) {
    await db.query('ROLLBACK TO SAVEPOINT need_lifecycle_signals');
    if (pgCode(error) === '42P01') {
      return { hasPurchasePending: false, hasTransitPending: false };
    }
    throw error;
  }
}

async function loadCommittedReceived(
  db: PoolClient,
  needId: string,
): Promise<{ committed: number; received: number }> {
  // Mirrors the live chip source (loadPledgeAggs in service.ts): both sum
  // pledges + contribution lines. They must stay in sync so the persisted
  // column and the live chip never differ.
  let pledgeCommitted = 0;
  let pledgeReceived = 0;
  let lineCommitted = 0;
  let lineReceived = 0;
  await db.query('SAVEPOINT need_lifecycle_pledges');
  try {
    const { rows } = await db.query(
      `select coalesce(sum(quantity_pledged - quantity_cancelled), 0)::text as committed,
              coalesce(sum(quantity_received_accepted), 0)::text as received
       from resq.material_pledges where need_id=$1`,
      [needId],
    );
    pledgeCommitted = parseQuantity(rows[0]?.committed ?? '0');
    pledgeReceived = parseQuantity(rows[0]?.received ?? '0');
    await db.query('RELEASE SAVEPOINT need_lifecycle_pledges');
  } catch (error) {
    await db.query('ROLLBACK TO SAVEPOINT need_lifecycle_pledges');
    if (pgCode(error) !== '42P01') throw error;
  }
  await db.query('SAVEPOINT need_lifecycle_lines');
  try {
    const { rows } = await db.query(
      `select coalesce(sum(quantity - quantity_cancelled), 0)::text as committed,
              coalesce(sum(quantity_received), 0)::text as received
       from resq.material_contribution_lines where need_id=$1`,
      [needId],
    );
    lineCommitted = parseQuantity(rows[0]?.committed ?? '0');
    lineReceived = parseQuantity(rows[0]?.received ?? '0');
    await db.query('RELEASE SAVEPOINT need_lifecycle_lines');
  } catch (error) {
    await db.query('ROLLBACK TO SAVEPOINT need_lifecycle_lines');
    if (pgCode(error) !== '42P01') throw error;
  }
  return {
    committed: pledgeCommitted + lineCommitted,
    received: pledgeReceived + lineReceived,
  };
}

async function loadDistributed(
  db: PoolClient,
  needId: string,
): Promise<number> {
  await db.query('SAVEPOINT need_lifecycle_distributed');
  try {
    const { rows } = await db.query(
      `select coalesce(sum(quantity), 0)::text as distributed
       from resq.material_distributions where need_id=$1`,
      [needId],
    );
    await db.query('RELEASE SAVEPOINT need_lifecycle_distributed');
    return parseQuantity(rows[0]?.distributed ?? '0');
  } catch (error) {
    await db.query('ROLLBACK TO SAVEPOINT need_lifecycle_distributed');
    if (pgCode(error) === '42P01') return 0;
    throw error;
  }
}

async function loadNeedRow(
  db: PoolClient,
  needId: string,
): Promise<NeedRow | undefined> {
  const { rows } = await db.query(
    `select id, kind, quantity_requested::text
     from resq.campaign_needs where id=$1`,
    [needId],
  );
  return rows[0] as NeedRow | undefined;
}

/** Compute the lifecycle of a need from live DB aggregates. */
export async function computeNeedLifecycle(
  db: PoolClient,
  needId: string,
): Promise<MaterialNeedLifecycleStatus> {
  const need = await loadNeedRow(db, needId);
  if (!need || need.kind !== 'material' || !need.quantity_requested) {
    return 'pendiente';
  }
  const [aggregate, signals, distributed] = await Promise.all([
    loadCommittedReceived(db, needId),
    loadNeedFlowSignals(db, needId),
    loadDistributed(db, needId),
  ]);
  return deriveNeedLifecycle({
    quantityRequested: need.quantity_requested,
    quantityCommitted: formatQuantity(aggregate.committed),
    quantityReceived: formatQuantity(aggregate.received),
    quantityDistributed: formatQuantity(distributed),
    hasPurchasePending: signals.hasPurchasePending,
    hasTransitPending: signals.hasTransitPending,
  });
}

/** Recompute the lifecycle and persist the denormalized column. */
export async function refreshNeedLifecycle(
  db: PoolClient,
  needId: string,
): Promise<MaterialNeedLifecycleStatus> {
  const status = await computeNeedLifecycle(db, needId);
  await db.query(
    `update resq.campaign_needs
     set lifecycle_status=$2, updated_at=now()
     where id=$1`,
    [needId, status],
  );
  return status;
}

export { loadNeedFlowSignals, loadNeedRow };
