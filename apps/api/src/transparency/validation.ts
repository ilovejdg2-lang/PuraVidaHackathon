import {
  disbursementStatuses,
  movementTypes,
} from '@humanitarian-platform/shared';
import { assertPositiveMoney } from '@humanitarian-platform/shared';
import { z } from 'zod';

const uuid = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
const money = z.string().trim().refine((value) => {
  try {
    assertPositiveMoney(value);
    return true;
  } catch {
    return false;
  }
}, 'Monto inválido');

export const movementsQuery = z.object({
  type: z.enum(movementTypes).optional(),
  status: z.string().trim().min(1).max(32).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const createDisbursementBody = z.strictObject({
  amount: money,
  recipientLabel: text(200),
  justification: text(4000),
  demo: z.boolean().default(false),
});

export const disbursementStatusBody = z.strictObject({
  status: z.enum(disbursementStatuses),
  reason: text(500),
  reviewNote: text(1000).optional(),
});

export const confirmDisbursementBody = z.strictObject({
  txHash: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, 'Hash de transacción inválido'),
  operationIndex: z.number().int().min(0).default(0),
  reason: text(500).default('Confirmación on-chain registrada'),
});

export const createEvidenceBody = z.strictObject({
  title: text(200),
  description: text(4000),
  fileKind: z.enum(['text', 'image', 'document', 'link']),
  mimeType: z.string().trim().min(3).max(100).nullable().optional(),
  publicUrl: z
    .string()
    .trim()
    .refine(
      (value) => /^https:\/\/\S+$/i.test(value),
      'Solo URLs HTTPS públicas',
    )
    .nullable()
    .optional(),
  contentHash: z.string().trim().min(8).max(128).nullable().optional(),
  visibility: z.enum(['public', 'private']).default('private'),
  reviewStatus: z
    .enum(['submitted', 'reviewed', 'approved', 'rejected'])
    .default('submitted'),
  disbursementId: uuid.nullable().optional(),
});

export type CreateDisbursementBody = z.infer<typeof createDisbursementBody>;
export type CreateEvidenceBody = z.infer<typeof createEvidenceBody>;
