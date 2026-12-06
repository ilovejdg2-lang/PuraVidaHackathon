import pg from 'pg';

const mode = process.argv[2];
if (!['bootstrap', 'demo'].includes(mode))
  throw new Error('Use bootstrap o demo');
if (!process.env.PROVISION_DATABASE_URL)
  throw new Error('Falta PROVISION_DATABASE_URL');
const names =
  mode === 'bootstrap'
    ? ['ADMIN']
    : ['ADMIN', 'AUTHORITY', 'NGO', 'SHELTER', 'SUPPLIER'];
const ids = Object.fromEntries(
  names.map((name) => [name, process.env['RESQ_' + name + '_ID']]),
);
if (
  Object.values(ids).some((id) => !id) ||
  new Set(Object.values(ids)).size !== names.length
)
  throw new Error('Se requieren UUID distintos de auth.users');
const db = new pg.Client({
  connectionString: process.env.PROVISION_DATABASE_URL,
});
await db.connect();
try {
  await db.query('begin');
  await db.query("select pg_advisory_xact_lock(hashtext('resq-provision'))");
  for (const id of Object.values(ids))
    await db.query(
      'insert into resq.profiles(id) values($1) on conflict do nothing',
      [id],
    );
  if (mode === 'bootstrap') {
    const promoted = await db.query(
      'update resq.profiles set platform_admin=true where id=$1 and active and not platform_admin returning id',
      [ids.ADMIN],
    );
    if (promoted.rowCount)
      await db.query(
        "insert into resq.audit(actor,action,subject,reason,detail) values($1,'bootstrap',$1,'Aprovisionamiento explícito','{}')",
        [ids.ADMIN],
      );
  } else {
    if (
      !(
        await db.query(
          'select 1 from resq.profiles where id=$1 and active and platform_admin',
          [ids.ADMIN],
        )
      ).rowCount
    )
      throw new Error('Se requiere administrador activo');
    const entities = [
      ['authority', 'Autoridad', 'AUTHORITY'],
      ['ngo', 'ONG', 'NGO'],
      ['shelter', 'Albergue', 'SHELTER'],
      ['supplier', 'Proveedor', 'SUPPLIER'],
    ];
    for (const [i, [kind, name, key]] of entities.entries()) {
      const org = '6bab3474-f600-4000-8000-00000000000' + i;
      const created = await db.query(
        `insert into resq.organizations(id,name,kind,status,categories) values($1,$2,$3,'verified',$4) on conflict do nothing`,
        [
          org,
          name + ' ficticio · Guanacaste',
          kind,
          kind === 'supplier' ? ['alimentos'] : [],
        ],
      );
      const member = await db.query(
        "insert into resq.memberships(organization_id,user_id,role) values($1,$2,'operator') on conflict do nothing",
        [org, ids[key]],
      );
      if (created.rowCount || member.rowCount)
        await db.query(
          "insert into resq.audit(actor,action,subject,reason,detail) values($1,'seed',$2,'Demo ficticia Guanacaste',$3)",
          [
            ids.ADMIN,
            org,
            {
              representative: ids[key],
              created: created.rowCount,
              assigned: member.rowCount,
            },
          ],
        );
    }
  }
  await db.query('commit');
} catch (error) {
  await db.query('rollback');
  throw error;
} finally {
  await db.end();
}
