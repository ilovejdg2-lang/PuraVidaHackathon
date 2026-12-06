/**
 * Idempotent Testnet emergencies for Costa Rica (development/Testnet).
 * Stable UUIDs — running twice updates in place, does not duplicate.
 * Public names have no DEMO/prueba/ficticio markers; campaigns.demo=true is internal.
 *
 *   node apps/api/scripts/seed-testnet-emergencies.mjs
 *
 * Optional real escrow contract ids (C-addresses). Without them, campaigns
 * stay preparing/none/failed honestly (not fake-ready):
 *   DEMO_ESCROW_CONTRACT_1=C...
 *   DEMO_ESCROW_CONTRACT_2=C...
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import {
  databaseSslInsecureFromEnv,
  postgresConnectionOptions,
} from "@humanitarian-platform/shared";
import { loadApiEnv } from "./load-api-env.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
loadApiEnv(path.join(here, "../.env"));

const ORG_ID = "6bab3474-f600-4000-8000-000000000001";
const ORG_USER =
  process.env.RESQ_ORG_USER_ID || "043c64d7-cdf3-4ce5-beae-ecbc90cad705";

const realEscrow1 = (process.env.DEMO_ESCROW_CONTRACT_1 || "").trim();
const realEscrow2 = (process.env.DEMO_ESCROW_CONTRACT_2 || "").trim();

function escrowFor(slot, fallbackStatus) {
  const id = slot === 1 ? realEscrow1 : slot === 2 ? realEscrow2 : "";
  if (id.startsWith("C") && id.length >= 56) {
    return { escrowStatus: "ready", escrowContractId: id };
  }
  return { escrowStatus: fallbackStatus, escrowContractId: null };
}

const guanacaste = escrowFor(1, "preparing");
const zonaNorte = escrowFor(2, "preparing");

/** Fixed fixture campaign ids (namespace 6bab3474-f601-4000-8000-…). */
const fixtures = [
  {
    id: "6bab3474-f601-4000-8000-000000000001",
    name: "Inundaciones costeras en Liberia",
    emergencyDescription:
      "Lluvias intensas y desbordes del río Liberia afectan barrios bajos. Se requiere apoyo inmediato en agua, higiene y fondos para limpieza.",
    fundPurpose:
      "Compra de agua embotellada, kits de higiene y limpieza de viviendas afectadas.",
    beneficiaryDescription:
      "Familias del cantón de Liberia con viviendas inundadas o en albergue temporal.",
    beneficiaryCount: 120,
    beneficiaryUnit: "families",
    location: "Liberia, Guanacaste, Costa Rica",
    countryCode: "CR",
    subdivisionCode: "CR-G-01",
    subdivisionLabel: "Liberia",
    latitude: 10.6346,
    longitude: -85.4406,
    goalAmount: "5000.0000000",
    status: "active",
    ...guanacaste,
    helperCountries: ["CR", "NI", "PA"],
    needs: [
      {
        id: "6bab3474-f602-4000-8000-000000000011",
        kind: "economic",
        title: "Fondos para limpieza y reposición",
        description: "USDC para compras locales de limpieza y reposición básica.",
        amountRequested: "5000.0000000",
        priority: 10,
        instructions: "Donación en Stellar Testnet al escrow de la campaña.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000012",
        kind: "material",
        title: "Agua embotellada",
        description: "Botellas de agua potable de 600 ml o similar.",
        itemLabel: "Agua embotellada 600 ml",
        presentation: "Botella plástica sellada",
        unit: "bottles",
        quantityRequested: "2000",
        priority: 20,
        instructions:
          "Entrega en el Centro Cívico de Liberia, lun–vie 8:00–16:00. Anotar lote si aplica.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000013",
        kind: "material",
        title: "Kits de higiene",
        description: "Kit familiar: jabón, pasta dental, toallas húmedas.",
        itemLabel: "Kit de higiene familiar",
        presentation: "Bolsa sellada con checklist",
        unit: "kits",
        quantityRequested: "150",
        priority: 30,
        instructions: "Dropoff en el mismo punto de agua embotellada.",
      },
    ],
    points: [
      {
        id: "6bab3474-f603-4000-8000-000000000001",
        kind: "dropoff",
        name: "Centro Cívico de Liberia",
        address: "Avenida Central, Liberia, Guanacaste, Costa Rica",
        instructions:
          "Lun–vie 8:00–16:00. Entrega en el punto de acopio. No hay rastreo GPS.",
      },
      {
        id: "6bab3474-f603-4000-8000-000000000002",
        kind: "purchase",
        name: "Compra local · Liberia",
        address: "Barrio La Victoria, Liberia, Guanacaste, Costa Rica",
        instructions:
          "La organización puede comprar localmente. Dato ilustrativo, sin seguimiento en vivo.",
      },
    ],
  },
  {
    id: "6bab3474-f601-4000-8000-000000000002",
    name: "Abastecimiento de agua · Zona Norte",
    emergencyDescription:
      "Comunidades rurales cerca de Ciudad Quesada enfrentan escasez de agua potable tras daños en acueductos locales.",
    fundPurpose: "Cisternas móviles, filtros comunitarios y combustible de distribución.",
    beneficiaryDescription: "Comunidades rurales del cantón de San Carlos.",
    beneficiaryCount: 800,
    beneficiaryUnit: "people",
    location: "Ciudad Quesada, Alajuela, Costa Rica",
    countryCode: "CR",
    subdivisionCode: "CR-A-01",
    subdivisionLabel: "Alajuela",
    latitude: 10.3231,
    longitude: -84.4271,
    goalAmount: "3500.0000000",
    status: "active",
    ...zonaNorte,
    helperCountries: ["CR"],
    needs: [
      {
        id: "6bab3474-f602-4000-8000-000000000021",
        kind: "economic",
        title: "Fondos para cisternas y filtros",
        description: "USDC para alquiler de cisternas y filtros comunitarios.",
        amountRequested: "3500.0000000",
        priority: 10,
        instructions: "Donación en Stellar Testnet al escrow de la campaña.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000022",
        kind: "material",
        title: "Paquetes de agua",
        description: "Paquetes de 12 botellas para distribución comunitaria.",
        itemLabel: "Paquete de agua (12 botellas)",
        presentation: "Empaque cerrado",
        unit: "packs",
        quantityRequested: "400",
        priority: 20,
        instructions: "Punto de acopio: Bomberos de Ciudad Quesada.",
      },
    ],
  },
  {
    id: "6bab3474-f601-4000-8000-000000000003",
    name: "Lluvias intensas en el Caribe · Limón",
    emergencyDescription:
      "Familias en Limón centro y periferia necesitan colchonetas, cobijas y alimentos no perecederos tras lluvias prolongadas.",
    fundPurpose: "Colchonetas, alimentos no perecederos y techos temporales.",
    beneficiaryDescription: "Familias con vivienda dañada o en albergue en Limón.",
    beneficiaryCount: 95,
    beneficiaryUnit: "families",
    location: "Limón, Costa Rica",
    countryCode: "CR",
    subdivisionCode: "CR-L-01",
    subdivisionLabel: "Limón",
    latitude: 9.9907,
    longitude: -83.036,
    goalAmount: "4200.0000000",
    status: "active",
    escrowStatus: "preparing",
    escrowContractId: null,
    helperCountries: ["CR", "PA"],
    needs: [
      {
        id: "6bab3474-f602-4000-8000-000000000031",
        kind: "economic",
        title: "Fondos para techos temporales",
        description: "USDC para lonas y materiales de techo liviano.",
        amountRequested: "4200.0000000",
        priority: 10,
        instructions: "Escrow en preparación; donación monetaria cuando esté listo.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000032",
        kind: "material",
        title: "Colchonetas",
        description: "Colchonetas individuales para albergue.",
        itemLabel: "Colchoneta individual",
        presentation: "Nueva o en buen estado",
        unit: "mattresses",
        quantityRequested: "120",
        priority: 15,
        instructions: "Entrega en el gimnasio municipal de Limón.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000033",
        kind: "material",
        title: "Cobijas",
        description: "Cobijas o frazadas para clima húmedo.",
        itemLabel: "Cobija",
        presentation: "Limpia y empacada",
        unit: "blankets",
        quantityRequested: "200",
        priority: 25,
        instructions: "Mismo punto de colchonetas.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000034",
        kind: "material",
        title: "Paquetes de alimentos",
        description: "Paquete familiar no perecedero (arroz, frijoles, atún, aceite).",
        itemLabel: "Paquete alimentario familiar",
        presentation: "Caja o bolsa sellada",
        unit: "packs",
        quantityRequested: "180",
        priority: 20,
        instructions: "Coordinar horario con Cruz Roja Limón.",
      },
    ],
  },
  {
    id: "6bab3474-f601-4000-8000-000000000004",
    name: "Albergue temporal en Puntarenas",
    emergencyDescription:
      "Albergue en el puerto atiende personas desplazadas por marejadas. Prioridad en alimentos e higiene.",
    fundPurpose: "Alimentos, higiene y operación del albergue por 14 días.",
    beneficiaryDescription: "Personas albergadas en el puerto de Puntarenas.",
    beneficiaryCount: 60,
    beneficiaryUnit: "people",
    location: "Puntarenas, Costa Rica",
    countryCode: "CR",
    subdivisionCode: "CR-P-01",
    subdivisionLabel: "Puntarenas",
    latitude: 9.9763,
    longitude: -84.8384,
    goalAmount: "2800.0000000",
    status: "paused",
    escrowStatus: "none",
    escrowContractId: null,
    helperCountries: ["CR"],
    needs: [
      {
        id: "6bab3474-f602-4000-8000-000000000041",
        kind: "material",
        title: "Kits de higiene",
        description: "Kits individuales para personas albergadas.",
        itemLabel: "Kit de higiene individual",
        presentation: "Bolsa con jabón, cepillo y pasta",
        unit: "kits",
        quantityRequested: "80",
        priority: 10,
        instructions: "Campaña pausada: se aceptan compromisos cuando se reactive.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000042",
        kind: "material",
        title: "Paquetes de alimentos",
        description: "Raciones para 14 días del albergue.",
        itemLabel: "Paquete alimentario",
        presentation: "Caja sellada",
        unit: "packs",
        quantityRequested: "100",
        priority: 20,
        instructions: "Punto: albergue municipal, muelle principal.",
      },
    ],
  },
  {
    id: "6bab3474-f601-4000-8000-000000000005",
    name: "Recuperación comunitaria · Valle Central",
    emergencyDescription:
      "Barrios del área metropolitana avanzan en recuperación post-tormenta. Se documentan necesidades residuales de herramientas y materiales livianos.",
    fundPurpose: "Herramientas, materiales livianos y jornadas comunitarias.",
    beneficiaryDescription: "Barrios del área metropolitana de San José.",
    beneficiaryCount: 200,
    beneficiaryUnit: "families",
    location: "San José, Valle Central, Costa Rica",
    countryCode: "CR",
    subdivisionCode: "CR-SJ-01",
    subdivisionLabel: "San José",
    latitude: 9.9281,
    longitude: -84.0907,
    goalAmount: "6000.0000000",
    status: "closed",
    escrowStatus: "none",
    escrowContractId: null,
    helperCountries: [],
    needs: [
      {
        id: "6bab3474-f602-4000-8000-000000000051",
        kind: "economic",
        title: "Fondos de recuperación",
        description: "Meta económica cerrada; historial de referencia.",
        amountRequested: "6000.0000000",
        priority: 10,
        instructions: "Campaña cerrada: no admite nuevos aportes.",
        status: "closed",
      },
    ],
  },
  {
    id: "6bab3474-f601-4000-8000-000000000006",
    name: "Deslizamientos en la Zona Sur",
    emergencyDescription:
      "Rutas de montaña en Pérez Zeledón presentan deslizamientos. Se prioriza evacuación preventiva y kits de emergencia.",
    fundPurpose:
      "Evacuación preventiva, kits de emergencia y estabilización de taludes leves.",
    beneficiaryDescription: "Familias en rutas de montaña del sur.",
    beneficiaryCount: 45,
    beneficiaryUnit: "families",
    location: "San Isidro de El General, Zona Sur, Costa Rica",
    countryCode: "CR",
    subdivisionCode: null,
    subdivisionLabel: null,
    latitude: 9.3742,
    longitude: -83.7034,
    goalAmount: "4500.0000000",
    status: "active",
    escrowStatus: "failed",
    escrowContractId: null,
    helperCountries: ["CR", "PA"],
    needs: [
      {
        id: "6bab3474-f602-4000-8000-000000000061",
        kind: "economic",
        title: "Fondos de evacuación",
        description: "USDC para transporte y estabilización; escrow falló al preparar.",
        amountRequested: "4500.0000000",
        priority: 10,
        instructions: "Donación monetaria no disponible hasta reintentar escrow.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000062",
        kind: "material",
        title: "Kits de emergencia",
        description: "Kit con linterna, silbato, vendajes y agua.",
        itemLabel: "Kit de emergencia familiar",
        presentation: "Mochila o caja sellada",
        unit: "kits",
        quantityRequested: "60",
        priority: 15,
        instructions: "Entrega en Bomberos de San Isidro.",
      },
      {
        id: "6bab3474-f602-4000-8000-000000000063",
        kind: "material",
        title: "Cobijas",
        description: "Cobijas para familias en albergue temporal.",
        itemLabel: "Cobija",
        presentation: "Limpia",
        unit: "blankets",
        quantityRequested: "90",
        priority: 25,
        instructions: "Mismo punto de kits.",
      },
    ],
  },
];

const url = process.env.PROVISION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("Falta DATABASE_URL");

const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA, {
    insecure: databaseSslInsecureFromEnv(),
  }),
);
await db.connect();
try {
  await db.query("begin");
  await db.query(
    "select pg_advisory_xact_lock(hashtext('resq-seed-testnet-emergencies'))",
  );

  const pointsTable = (
    await db.query("select to_regclass('resq.material_points') as name")
  ).rows[0].name;

  await db.query(`
    alter table resq.campaigns
      add column if not exists demo boolean not null default false
  `);

  await db.query(
    `insert into resq.organizations(id,name,kind,status,categories)
     values($1,$2,'ngo','verified',$3) on conflict (id) do update
     set name=excluded.name, status='verified'`,
    [ORG_ID, "Red de Apoyo Guanacaste", []],
  );
  await db.query(
    "insert into resq.profiles(id) values($1) on conflict do nothing",
    [ORG_USER],
  );
  await db.query(
    `insert into resq.memberships(organization_id,user_id,role,active)
     values($1,$2,'operator',true)
     on conflict (organization_id,user_id) do update set role='operator', active=true`,
    [ORG_ID, ORG_USER],
  );

  for (const fixture of fixtures) {
    await db.query(
      `insert into resq.campaigns(
        id, organization_id, name, emergency_description, fund_purpose,
        beneficiary_description, beneficiary_count, beneficiary_unit, location,
        country_code, subdivision_code, subdivision_label,
        helper_countries, helper_subdivisions,
        latitude, longitude, goal_amount, asset_code, status,
        escrow_status, escrow_contract_id, demo, created_by, updated_by
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::text[],'[]'::jsonb,
        $14,$15,$16::numeric,'USDC',$17,$18,$19,true,$20,$20
      )
      on conflict (id) do update set
        name=excluded.name,
        emergency_description=excluded.emergency_description,
        fund_purpose=excluded.fund_purpose,
        beneficiary_description=excluded.beneficiary_description,
        beneficiary_count=excluded.beneficiary_count,
        beneficiary_unit=excluded.beneficiary_unit,
        location=excluded.location,
        country_code=excluded.country_code,
        subdivision_code=excluded.subdivision_code,
        subdivision_label=excluded.subdivision_label,
        helper_countries=excluded.helper_countries,
        latitude=excluded.latitude,
        longitude=excluded.longitude,
        goal_amount=excluded.goal_amount,
        status=excluded.status,
        escrow_status=excluded.escrow_status,
        escrow_contract_id=excluded.escrow_contract_id,
        demo=true,
        updated_by=excluded.updated_by,
        updated_at=now()`,
      [
        fixture.id,
        ORG_ID,
        fixture.name,
        fixture.emergencyDescription,
        fixture.fundPurpose,
        fixture.beneficiaryDescription,
        fixture.beneficiaryCount,
        fixture.beneficiaryUnit,
        fixture.location,
        fixture.countryCode,
        fixture.subdivisionCode,
        fixture.subdivisionLabel,
        fixture.helperCountries,
        fixture.latitude,
        fixture.longitude,
        fixture.goalAmount,
        fixture.status,
        fixture.escrowStatus,
        fixture.escrowContractId,
        ORG_USER,
      ],
    );

    for (const need of fixture.needs) {
      if (need.kind === "economic") {
        await db.query(
          `insert into resq.campaign_needs(
            id, campaign_id, kind, title, description, amount_requested, asset_code,
            priority, instructions, status
          ) values ($1,$2,'economic',$3,$4,$5::numeric,'USDC',$6,$7,$8)
          on conflict (id) do update set
            title=excluded.title,
            description=excluded.description,
            amount_requested=excluded.amount_requested,
            priority=excluded.priority,
            instructions=excluded.instructions,
            status=excluded.status,
            updated_at=now()`,
          [
            need.id,
            fixture.id,
            need.title,
            need.description,
            need.amountRequested,
            need.priority,
            need.instructions,
            need.status ?? "active",
          ],
        );
      } else {
        await db.query(
          `insert into resq.campaign_needs(
            id, campaign_id, kind, title, description, item_label, presentation,
            unit, quantity_requested, priority, instructions, status
          ) values ($1,$2,'material',$3,$4,$5,$6,$7,$8::numeric,$9,$10,$11)
          on conflict (id) do update set
            title=excluded.title,
            description=excluded.description,
            item_label=excluded.item_label,
            presentation=excluded.presentation,
            unit=excluded.unit,
            quantity_requested=excluded.quantity_requested,
            priority=excluded.priority,
            instructions=excluded.instructions,
            status=excluded.status,
            updated_at=now()`,
          [
            need.id,
            fixture.id,
            need.title,
            need.description,
            need.itemLabel,
            need.presentation,
            need.unit,
            need.quantityRequested,
            need.priority,
            need.instructions,
            need.status ?? "active",
          ],
        );
      }
    }

    if (pointsTable && fixture.points) {
      for (const point of fixture.points) {
        await db.query(
          `insert into resq.material_points(
             id, campaign_id, kind, name, address, instructions, active, demo
           ) values ($1,$2,$3,$4,$5,$6,true,true)
           on conflict (id) do update set
             kind=excluded.kind,
             name=excluded.name,
             address=excluded.address,
             instructions=excluded.instructions,
             active=true,
             demo=true,
             updated_at=now()`,
          [
            point.id,
            fixture.id,
            point.kind,
            point.name,
            point.address,
            point.instructions,
          ],
        );
      }
    }
  }

  await db.query(
    `update resq.campaigns
     set status='cancelled', escrow_status='none', escrow_contract_id=null,
         demo=true, updated_at=now()
     where id='6bab3474-f601-4000-8000-000000000007'`,
  );

  await db.query(
    `insert into resq.audit(actor,action,subject,reason,detail)
     values($1,'seed',$2,'Seed emergencias Testnet CR',$3::jsonb)`,
    [
      ORG_USER,
      ORG_ID,
      JSON.stringify({
        count: fixtures.length,
        envNote: "Entorno de pruebas · Stellar Testnet",
        readyWithRealEscrow: fixtures.filter(
          (d) => d.status === "active" && d.escrowStatus === "ready",
        ).length,
      }),
    ],
  );

  await db.query("commit");
  console.log(
    JSON.stringify(
      {
        ok: true,
        note: "Entorno de pruebas · Stellar Testnet",
        organizationId: ORG_ID,
        organizationName: "Red de Apoyo Guanacaste",
        campaigns: fixtures.map((d) => ({
          id: d.id,
          name: d.name,
          status: d.status,
          escrowStatus: d.escrowStatus,
          needs: d.needs.length,
          acceptsDonationsHint:
            d.status === "active" && d.escrowStatus === "ready",
        })),
      },
      null,
      2,
    ),
  );
} catch (error) {
  await db.query("rollback");
  throw error;
} finally {
  await db.end();
}
