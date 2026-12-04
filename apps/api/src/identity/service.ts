import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  Action,
  ActorProfile,
  Membership,
  OrganizationKind,
  ResourceScope,
  WalletChallenge,
} from '@humanitarian-platform/shared';
import {
  isClassicAddress,
  testnetAccountState,
  verifyCavosMessage,
} from '@humanitarian-platform/stellar';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from './database.js';
import { capabilities, permits } from './policy.js';

async function activeProfile(db: PoolClient, id: string) {
  await db.query(
    'insert into resq.profiles(id) values ($1) on conflict do nothing',
    [id],
  );
  const { rows } = await db.query(
    'select active, platform_admin from resq.profiles where id=$1 for share',
    [id],
  );
  if (!rows[0]?.active) throw new ForbiddenException('Perfil suspendido');
  return rows[0];
}

export type AdminChange =
  | { op: 'create'; name: string; kind: OrganizationKind; categories: string[] }
  | { op: 'status'; org: string; status: 'verified' | 'suspended' | 'pending' }
  | {
      op: 'member';
      org: string;
      user: string;
      role: 'operator' | 'viewer';
      active: boolean;
    }
  | { op: 'profile'; user: string; active: boolean }
  | { op: 'designate'; org: string; user: string; wallet: string };

@Injectable()
export class IdentityService {
  constructor(
    @Inject(IdentityDatabase) private readonly database: IdentityDatabase,
  ) {}
  async me(user: string): Promise<ActorProfile> {
    return this.database.transaction(async (db) => {
      const profile = await activeProfile(db, user);
      const { rows } = await db.query(
        `select o.id as "organizationId",o.kind,m.role from resq.memberships m
        join resq.organizations o on o.id=m.organization_id where m.user_id=$1 and m.active and o.status='verified' order by o.name,o.id`,
        [user],
      );
      const wallets = await db.query(
        'select id,address,network,verified_at as "verifiedAt" from resq.wallets where user_id=$1 order by verified_at,id',
        [user],
      );
      return {
        id: user,
        platformAdmin: profile.platform_admin,
        canDonate: true,
        wallets: wallets.rows,
        memberships: rows.map(
          (row) =>
            ({
              ...row,
              capabilities:
                row.role === 'operator'
                  ? capabilities[row.kind as OrganizationKind]
                  : [],
            }) as Membership,
        ),
      };
    });
  }
  directory(suppliers: boolean) {
    return this.database.transaction(
      async (db) =>
        (
          await db.query(
            `select id,name,kind,categories from resq.organizations
      where status='verified' and ($1::boolean=false or kind='supplier') order by name,id`,
            [suppliers],
          )
        ).rows,
    );
  }
  // Call inside Backend 2's resource transaction, after locking the authoritative resource.
  async requireAccess(
    db: PoolClient,
    user: string,
    org: string,
    action: Action,
    resource: ResourceScope,
  ) {
    await activeProfile(db, user);
    const { rows } = await db.query(
      `select o.kind from resq.memberships m join resq.organizations o on o.id=m.organization_id
      where m.user_id=$1 and m.organization_id=$2 and m.active and m.role='operator' and o.status='verified' for share`,
      [user, org],
    );
    const supplier = resource.supplierOrg
      ? await db.query(
          'select 1 from resq.memberships where organization_id=$1 and user_id=$2 and active',
          [resource.supplierOrg, user],
        )
      : null;
    if (
      !rows[0] ||
      !permits(action, user, org, rows[0].kind, resource, !!supplier?.rowCount)
    )
      throw new ForbiddenException();
  }
  async administer(actor: string, reason: string, change: AdminChange) {
    return this.database.transaction(async (db) => {
      if (!(await activeProfile(db, actor)).platform_admin)
        throw new ForbiddenException();
      let subject: string;
      if (change.op === 'create') {
        if ((change.kind === 'supplier') !== change.categories.length > 0)
          throw new BadRequestException(
            'Categorías de proveedor requeridas solo para proveedores',
          );
        subject = (
          await db.query(
            'insert into resq.organizations(name,kind,categories) values($1,$2,$3) returning id',
            [change.name, change.kind, change.categories],
          )
        ).rows[0].id;
      } else if (change.op === 'profile') {
        if (actor === change.user) throw new ForbiddenException();
        if (
          !(
            await db.query('update resq.profiles set active=$2 where id=$1', [
              change.user,
              change.active,
            ])
          ).rowCount
        )
          throw new NotFoundException();
        if (!change.active)
          await db.query(
            'update resq.designations set active=false where user_id=$1',
            [change.user],
          );
        subject = change.user;
      } else {
        subject = change.org;
        const org = (
          await db.query(
            'select status from resq.organizations where id=$1 for update',
            [subject],
          )
        ).rows[0];
        if (!org) throw new NotFoundException();
        if (change.op === 'status') {
          await db.query(
            'update resq.organizations set status=$2 where id=$1',
            [subject, change.status],
          );
          if (change.status !== 'verified')
            await db.query(
              'update resq.designations set active=false where organization_id=$1',
              [subject],
            );
        } else if (change.op === 'member') {
          const person = await db.query(
            'select active from resq.profiles where id=$1 for update',
            [change.user],
          );
          if (!person.rowCount)
            throw new NotFoundException('Perfil desconocido');
          if (change.active && !person.rows[0].active)
            throw new ConflictException('Perfil suspendido');
          await db.query(
            `insert into resq.memberships(organization_id,user_id,role,active) values($1,$2,$3,$4)
            on conflict(organization_id,user_id) do update set role=excluded.role,active=excluded.active`,
            [subject, change.user, change.role, change.active],
          );
          if (!change.active || change.role !== 'operator')
            await db.query(
              'update resq.designations set active=false where organization_id=$1 and user_id=$2',
              [subject, change.user],
            );
        } else {
          const match = await db.query(
            `select 1 from resq.memberships m join resq.profiles p on p.id=m.user_id
            join resq.wallets w on w.user_id=p.id where m.organization_id=$1 and m.user_id=$2 and w.id=$3
            and m.active and p.active and m.role='operator' for share of m,p`,
            [subject, change.user, change.wallet],
          );
          if (org.status !== 'verified' || !match.rowCount)
            throw new ConflictException(
              'Representante o billetera no habilitados',
            );
          await db.query(
            `insert into resq.designations(organization_id,user_id,wallet_id) values($1,$2,$3)
            on conflict(organization_id) do update set user_id=excluded.user_id,wallet_id=excluded.wallet_id,active=true`,
            [subject, change.user, change.wallet],
          );
        }
      }
      await db.query(
        'insert into resq.audit(actor,action,subject,reason,detail) values($1,$2,$3,$4,$5)',
        [actor, change.op, subject, reason, change],
      );
      return { id: subject };
    });
  }
  challenge(user: string, address: string): Promise<WalletChallenge> {
    if (!isClassicAddress(address))
      throw new BadRequestException('Dirección Stellar inválida');
    const domain = process.env.WALLET_DOMAIN;
    if (!domain)
      throw new ServiceUnavailableException('Falta el dominio de la billetera');
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const id = randomUUID(),
        expiresAt = new Date(Date.now() + 300000).toISOString();
      const message = [
        'ResQ Network · Vincular billetera',
        domain,
        'testnet',
        user,
        address,
        id,
        expiresAt,
      ].join('\n');
      await db.query('delete from resq.challenges where expires_at<=now()');
      await db.query('insert into resq.challenges values($1,$2,$3,$4,$5)', [
        id,
        user,
        address,
        message,
        expiresAt,
      ]);
      return { id, message, expiresAt };
    });
  }
  verify(user: string, id: string, signature: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const proof = (
        await db.query(
          'delete from resq.challenges where id=$1 and user_id=$2 and expires_at>clock_timestamp() returning address,message',
          [id, user],
        )
      ).rows[0];
      if (
        !proof ||
        !verifyCavosMessage(
          proof.address,
          proof.message,
          Buffer.from(signature, 'base64'),
        )
      )
        throw new BadRequestException('Prueba inválida o vencida');
      await db.query(
        "insert into resq.wallets(user_id,network,address) values($1,'testnet',$2) on conflict(network,address) do nothing",
        [user, proof.address],
      );
      const wallet = (
        await db.query(
          "select id,address from resq.wallets where user_id=$1 and network='testnet' and address=$2",
          [user, proof.address],
        )
      ).rows[0];
      if (!wallet)
        throw new ConflictException('Dirección vinculada a otro perfil');
      return wallet;
    });
  }
  async designatedWallet(org: string, user: string, network: 'testnet') {
    const wallet = await this.database.transaction(
      async (db) =>
        (
          await db.query(
            `select w.id,w.address,w.network,w.verified_at from resq.designations d
      join resq.organizations o on o.id=d.organization_id join resq.profiles p on p.id=d.user_id
      join resq.memberships m on m.user_id=p.id and m.organization_id=o.id join resq.wallets w on w.id=d.wallet_id
      where d.active and d.organization_id=$1 and d.user_id=$2 and w.network=$3 and p.active and m.active
      and m.role='operator' and o.status='verified'`,
            [org, user, network],
          )
        ).rows[0],
    );
    if (!wallet) throw new NotFoundException('Sin dirección designada vigente');
    return {
      ...wallet,
      accountState: await testnetAccountState(wallet.address),
    };
  }
}
