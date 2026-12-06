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
import { isLatamCountryCode } from '@humanitarian-platform/shared';
import {
  isClassicAddress,
  testnetAccountState,
  verifyCavosMessage,
} from '@humanitarian-platform/stellar';
import type { GeoMailPrefs } from '@humanitarian-platform/shared';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { IdentityDatabase } from './database.js';
import { capabilities, permits } from './policy.js';

async function activeProfile(db: PoolClient, id: string) {
  // Best-effort auth.users upsert for Neon stubs. On Supabase Auth.js this
  // often fails (schema owned by supabase_admin); profiles FK is dropped in
  // 202612060001_profiles_detach_auth_users.sql so profiles insert still works.
  try {
    await db.query(
      `insert into auth.users(id) values ($1::uuid) on conflict (id) do nothing`,
      [id],
    );
  } catch {
    /* ignore — Auth.js subjects do not require auth.users when FK is detached */
  }
  await db.query(
    'insert into resq.profiles(id) values ($1::uuid) on conflict do nothing',
    [id],
  );
  const { rows } = await db.query(
    `select active, platform_admin, phone, address_city, country_code
     from resq.profiles where id=$1 for share`,
    [id],
  );
  if (!rows[0]?.active) throw new ForbiddenException('Perfil suspendido');
  return rows[0];
}

export type ProfileContactPatch = {
  phone: string;
  addressCity: string;
  countryCode: string;
};

export type GeoPrefsPatch = {
  notifyEnabled: boolean;
  notifyEmail?: string | null;
  notifyCountries: string[];
  notifySubdivisions: string[];
};

const emptyGeoPrefs = (): GeoMailPrefs => ({
  notifyEnabled: false,
  notifyEmail: null,
  notifyCountries: [],
  notifySubdivisions: [],
});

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
  async createDemoOrganization(user: string, name: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      // Lock by identity before checking for an existing row, so two clicks cannot
      // create two organizations even before the unique constraint is reached.
      await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [user]);
      const { rows: [existing] } = await db.query(`select o.id,o.name,o.status,m.active,m.role
        from resq.demo_organization_owners d
        join resq.organizations o on o.id=d.organization_id
        join resq.memberships m on m.organization_id=o.id and m.user_id=d.user_id
        where d.user_id=$1`, [user]);
      if (existing) {
        if (existing.status !== 'verified' || !existing.active || existing.role !== 'operator')
          throw new ConflictException('Tu organización de prueba ya existe pero no está habilitada');
        return { id: existing.id as string, name: existing.name as string, created: false, demo: true };
      }
      const label = `[Demo Testnet] ${name}`;
      const { rows: [organization] } = await db.query(`insert into resq.organizations(name,kind,status,is_demo)
        values ($1,'ngo','verified',true) returning id,name`, [label]);
      await db.query(`insert into resq.memberships(organization_id,user_id,role,active)
        values ($1,$2,'operator',true)`, [organization.id, user]);
      await db.query(`insert into resq.demo_organization_owners(user_id,organization_id) values ($1,$2)`,
        [user, organization.id]);
      await db.query(`insert into resq.audit(actor,action,subject,reason,detail)
        values ($1,'demo.organization.create',$2,'Alta de prueba para Stellar Testnet',$3::jsonb)`,
        [user, organization.id, JSON.stringify({ kind: 'ngo', isDemo: true })]);
      return { id: organization.id as string, name: organization.name as string, created: true, demo: true };
    });
  }
  async me(user: string): Promise<ActorProfile> {
    return this.database.transaction(async (db) => {
      const profile = await activeProfile(db, user);
      const geoPrefs = await this.readGeoPrefs(db, user);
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
        phone: profile.phone ?? null,
        addressCity: profile.address_city ?? null,
        countryCode: profile.country_code ?? null,
        geoPrefs,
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

  async updateProfileContact(
    user: string,
    input: ProfileContactPatch,
  ): Promise<ActorProfile> {
    if (!isLatamCountryCode(input.countryCode)) {
      throw new BadRequestException('País fuera del catálogo LatAm');
    }
    await this.database.transaction(async (db) => {
      await activeProfile(db, user);
      await db.query(
        `update resq.profiles
         set phone=$2, address_city=$3, country_code=$4
         where id=$1`,
        [user, input.phone.trim(), input.addressCity.trim(), input.countryCode],
      );
      await db.query(
        `insert into resq.audit(actor, action, subject, reason, detail)
         values ($1,'profile.contact',$1,'Actualización de contacto',$2::jsonb)`,
        [
          user,
          JSON.stringify({
            countryCode: input.countryCode,
            hasPhone: true,
          }),
        ],
      );
    });
    return this.me(user);
  }

  async updateGeoPrefs(user: string, input: GeoPrefsPatch): Promise<ActorProfile> {
    const email = input.notifyEmail?.trim() || null;
    const countries = [...new Set(input.notifyCountries.map((code) => code.toUpperCase()))];
    const subdivisions = [...new Set(input.notifySubdivisions)];
    await this.database.transaction(async (db) => {
      await activeProfile(db, user);
      await db.query('SAVEPOINT geo_prefs_write');
      try {
        const updated = await db.query(
          `update resq.profiles
           set notify_enabled=$2, notify_email=$3,
               notify_countries=$4::text[], notify_subdivisions=$5::text[]
           where id=$1`,
          [user, input.notifyEnabled, email, countries, subdivisions],
        );
        if (!updated.rowCount) throw new NotFoundException();
        await db.query('RELEASE SAVEPOINT geo_prefs_write');
      } catch (error) {
        await db.query('ROLLBACK TO SAVEPOINT geo_prefs_write');
        const code =
          typeof error === 'object' && error && 'code' in error
            ? String((error as { code: unknown }).code)
            : '';
        if (code === '42703' || code === '42P01') {
          throw new BadRequestException(
            'Falta aplicar la migración de avisos por zona',
          );
        }
        throw error;
      }
    });
    return this.me(user);
  }

  private async readGeoPrefs(
    db: PoolClient,
    user: string,
  ): Promise<GeoMailPrefs> {
    await db.query('SAVEPOINT geo_prefs_read');
    try {
      const { rows } = await db.query(
        `select notify_enabled, notify_email, notify_countries, notify_subdivisions
         from resq.profiles where id=$1`,
        [user],
      );
      await db.query('RELEASE SAVEPOINT geo_prefs_read');
      const row = rows[0];
      if (!row) return emptyGeoPrefs();
      return {
        notifyEnabled: row.notify_enabled === true,
        notifyEmail: (row.notify_email as string | null) ?? null,
        notifyCountries: (row.notify_countries as string[] | null) ?? [],
        notifySubdivisions: (row.notify_subdivisions as string[] | null) ?? [],
      };
    } catch (error) {
      await db.query('ROLLBACK TO SAVEPOINT geo_prefs_read');
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === '42703' || code === '42P01') return emptyGeoPrefs();
      throw error;
    }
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

  /**
   * Operator designates their own verified Testnet wallet as org receiver.
   * Does not elevate roles; membership + verified org required.
   */
  async designateOwnWallet(user: string, organizationId: string, walletId: string) {
    return this.database.transaction(async (db) => {
      await activeProfile(db, user);
      const match = await db.query(
        `select 1
           from resq.memberships m
           join resq.organizations o on o.id = m.organization_id
           join resq.profiles p on p.id = m.user_id
           join resq.wallets w on w.user_id = p.id and w.id = $3
          where m.organization_id = $1
            and m.user_id = $2
            and m.active
            and m.role = 'operator'
            and p.active
            and o.status = 'verified'
            and w.network = 'testnet'`,
        [organizationId, user, walletId],
      );
      if (!match.rowCount) {
        throw new ConflictException(
          'Necesitás ser operador activo de la organización con esa billetera verificada en Testnet.',
        );
      }
      await db.query(
        `insert into resq.designations(organization_id,user_id,wallet_id)
         values ($1,$2,$3)
         on conflict (organization_id) do update
           set user_id = excluded.user_id,
               wallet_id = excluded.wallet_id,
               active = true`,
        [organizationId, user, walletId],
      );
      await db.query(
        `insert into resq.audit(actor,action,subject,reason,detail)
         values ($1,'designate',$2,'Designación de billetera receptora',$3::jsonb)`,
        [user, organizationId, JSON.stringify({ walletId })],
      );
      return { organizationId, walletId };
    });
  }
}
