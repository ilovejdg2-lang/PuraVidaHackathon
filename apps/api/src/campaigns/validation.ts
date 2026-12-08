import {
  beneficiaryUnits,
  campaignStatuses,
  CR_CANTONS,
  escrowPrepStatuses,
  LATAM_COUNTRY_CODES,
  publicCampaignStatuses,
  assertPositiveMoney,
  findCrCanton,
  isLatamCountryCode,
} from '@humanitarian-platform/shared';
import { z } from 'zod';

const uuid = z.uuid();
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1, 'Campo obligatorio')
    .max(max, `Máximo ${max} caracteres`);

const money = z
  .string()
  .trim()
  .refine((value) => {
    try {
      assertPositiveMoney(value);
      return true;
    } catch {
      return false;
    }
  }, 'La meta debe ser un monto positivo con hasta 7 decimales');

const beneficiaryCount = z.number().int().positive().nullable().optional();
const beneficiaryUnit = z.enum(beneficiaryUnits).nullable().optional();

/** Fee de plataforma por campaña en puntos básicos; null = default del entorno. */
const platformFeeBps = z.number().int().min(0).max(10000).nullable().optional();

const latitude = z.number().finite().min(-90).max(90);
const longitude = z.number().finite().min(-180).max(180);

const countryCode = z.enum(LATAM_COUNTRY_CODES);
const helperSubdivision = z.strictObject({
  countryCode,
  code: z.string().trim().min(1).max(32),
  label: z.string().trim().min(1).max(120),
});

function refineGeo(
  value: {
    countryCode?: string | null;
    subdivisionCode?: string | null;
    subdivisionLabel?: string | null;
    helperCountries?: string[];
    helperSubdivisions?: { countryCode: string; code: string; label: string }[];
  },
  ctx: z.RefinementCtx,
  requiredCountry: boolean,
) {
  const code = value.countryCode;
  if (requiredCountry && (code == null || code === '')) {
    ctx.addIssue({
      code: 'custom',
      path: ['countryCode'],
      message: 'Indicá el país de la emergencia.',
    });
  }
  if (code != null && code !== '' && !isLatamCountryCode(code)) {
    ctx.addIssue({
      code: 'custom',
      path: ['countryCode'],
      message: 'País fuera del catálogo LatAm.',
    });
  }

  const hasSubCode =
    value.subdivisionCode != null && String(value.subdivisionCode).trim() !== '';
  const hasSubLabel =
    value.subdivisionLabel != null &&
    String(value.subdivisionLabel).trim() !== '';
  if (hasSubCode !== hasSubLabel) {
    ctx.addIssue({
      code: 'custom',
      path: ['subdivisionLabel'],
      message: 'Indicá código y etiqueta de subdivisión juntos, o ninguno.',
    });
  }
  if (hasSubCode && code === 'CR') {
    const canton = findCrCanton(String(value.subdivisionCode).trim());
    if (!canton) {
      ctx.addIssue({
        code: 'custom',
        path: ['subdivisionCode'],
        message: 'Cantón de Costa Rica no está en el catálogo MVP.',
      });
    }
  } else if (hasSubCode && code && code !== 'CR') {
    ctx.addIssue({
      code: 'custom',
      path: ['subdivisionCode'],
      message:
        'En el MVP solo Costa Rica admite subdivisión; otros países son solo país.',
    });
  }

  const helpers = value.helperCountries ?? [];
  for (const [index, helper] of helpers.entries()) {
    if (!isLatamCountryCode(helper)) {
      ctx.addIssue({
        code: 'custom',
        path: ['helperCountries', index],
        message: 'País ayudante fuera del catálogo LatAm.',
      });
    }
  }

  const subs = value.helperSubdivisions ?? [];
  const crCodes = new Set(CR_CANTONS.map((c) => c.code));
  for (const [index, sub] of subs.entries()) {
    if (!helpers.includes(sub.countryCode)) {
      ctx.addIssue({
        code: 'custom',
        path: ['helperSubdivisions', index],
        message: 'La subdivisión helper debe pertenecer a un país ayudante.',
      });
    }
    if (sub.countryCode === 'CR' && !crCodes.has(sub.code as never)) {
      ctx.addIssue({
        code: 'custom',
        path: ['helperSubdivisions', index, 'code'],
        message: 'Cantón helper de CR no está en el catálogo MVP.',
      });
    }
    if (sub.countryCode !== 'CR') {
      ctx.addIssue({
        code: 'custom',
        path: ['helperSubdivisions', index],
        message: 'En el MVP solo se restringen cantones de Costa Rica.',
      });
    }
  }
}

export const createCampaignBody = z
  .strictObject({
    organizationId: uuid,
    name: text(150),
    emergencyDescription: text(4000),
    fundPurpose: text(2000),
    beneficiaryDescription: text(2000),
    beneficiaryCount,
    beneficiaryUnit,
    location: text(200),
    countryCode,
    subdivisionCode: z.string().trim().min(1).max(32).nullable().optional(),
    subdivisionLabel: z.string().trim().min(1).max(120).nullable().optional(),
    helperCountries: z.array(countryCode).max(30).default([]),
    helperSubdivisions: z.array(helperSubdivision).max(50).default([]),
    latitude,
    longitude,
    goalAmount: money,
    platformFeeBps,
  })
  .superRefine((value, ctx) => {
    const hasCount = value.beneficiaryCount != null;
    const hasUnit = value.beneficiaryUnit != null;
    if (hasCount !== hasUnit) {
      ctx.addIssue({
        code: 'custom',
        path: ['beneficiaryUnit'],
        message:
          'Indicá la cantidad y la unidad juntas (personas o familias), o dejá ambas vacías.',
      });
    }
    refineGeo(value, ctx, true);
  });

export const updateCampaignBody = z
  .strictObject({
    name: text(150).optional(),
    emergencyDescription: text(4000).optional(),
    fundPurpose: text(2000).optional(),
    beneficiaryDescription: text(2000).optional(),
    beneficiaryCount,
    beneficiaryUnit,
    location: text(200).optional(),
    countryCode: countryCode.nullable().optional(),
    subdivisionCode: z.string().trim().min(1).max(32).nullable().optional(),
    subdivisionLabel: z.string().trim().min(1).max(120).nullable().optional(),
    helperCountries: z.array(countryCode).max(30).optional(),
    helperSubdivisions: z.array(helperSubdivision).max(50).optional(),
    latitude: latitude.nullable().optional(),
    longitude: longitude.nullable().optional(),
    goalAmount: money.optional(),
    platformFeeBps,
  })
  .superRefine((value, ctx) => {
    const hasLat = Object.prototype.hasOwnProperty.call(value, 'latitude');
    const hasLng = Object.prototype.hasOwnProperty.call(value, 'longitude');
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: 'custom',
        path: ['longitude'],
        message: 'Indicá latitud y longitud juntas, o ninguna.',
      });
    } else if (hasLat && (value.latitude == null) !== (value.longitude == null)) {
      ctx.addIssue({
        code: 'custom',
        path: ['longitude'],
        message: 'Las coordenadas deben ir juntas.',
      });
    }
    if (
      Object.prototype.hasOwnProperty.call(value, 'beneficiaryCount') ||
      Object.prototype.hasOwnProperty.call(value, 'beneficiaryUnit')
    ) {
      const hasCount = value.beneficiaryCount != null;
      const hasUnit = value.beneficiaryUnit != null;
      if (hasCount !== hasUnit) {
        ctx.addIssue({
          code: 'custom',
          path: ['beneficiaryUnit'],
          message:
            'Indicá la cantidad y la unidad juntas (personas o familias), o dejá ambas vacías.',
        });
      }
    }
    if (
      value.countryCode !== undefined ||
      value.subdivisionCode !== undefined ||
      value.subdivisionLabel !== undefined ||
      value.helperCountries !== undefined ||
      value.helperSubdivisions !== undefined
    ) {
      refineGeo(
        {
          countryCode: value.countryCode,
          subdivisionCode: value.subdivisionCode,
          subdivisionLabel: value.subdivisionLabel,
          helperCountries: value.helperCountries,
          helperSubdivisions: value.helperSubdivisions,
        },
        ctx,
        false,
      );
    }
  });

export const statusBody = z.strictObject({
  status: z.enum(campaignStatuses),
  reason: text(500),
});

export const escrowBody = z.strictObject({
  escrowStatus: z.enum(escrowPrepStatuses),
  escrowContractId: z
    .string()
    .trim()
    .min(1)
    .max(128)
    .nullable()
    .optional(),
  /** When ready, also upsert donation_escrows using the org designation. */
  authorizeDonationTarget: z.boolean().optional(),
});

export const listQuery = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(publicCampaignStatuses).optional(),
  country: countryCode.optional(),
  donorCountry: countryCode.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateCampaignBody = z.infer<typeof createCampaignBody>;
export type UpdateCampaignBody = z.infer<typeof updateCampaignBody>;
