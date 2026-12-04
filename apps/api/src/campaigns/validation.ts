import {
  beneficiaryUnits,
  campaignStatuses,
  escrowPrepStatuses,
  publicCampaignStatuses,
  assertPositiveMoney,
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
    goalAmount: money,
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
    goalAmount: money.optional(),
  })
  .superRefine((value, ctx) => {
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
});

export const contributionBody = z.strictObject({
  amount: money,
  status: z.enum(['pending', 'confirmed', 'failed', 'refunded']),
  txHash: z.string().trim().min(1).max(128).nullable().optional(),
  operationIndex: z.number().int().min(0).default(0),
  demo: z.boolean().default(false),
});

export const listQuery = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(publicCampaignStatuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateCampaignBody = z.infer<typeof createCampaignBody>;
export type UpdateCampaignBody = z.infer<typeof updateCampaignBody>;
