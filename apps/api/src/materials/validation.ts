import { z } from 'zod';
import { LATAM_COUNTRY_CODES, materialUnits, pointKinds } from '@humanitarian-platform/shared';

const quantity = z
  .string()
  .regex(/^\d+(\.\d{1,4})?$/, 'Cantidad inválida')
  .refine((value) => Number(value) > 0, 'La cantidad debe ser mayor que cero');

export const createPledgeBody = z.strictObject({
  needId: z.uuid(),
  quantity,
  characteristics: z.string().trim().min(1).max(1000).optional(),
  contactName: z.string().trim().min(1).max(120).optional(),
  contactPhone: z.string().trim().min(5).max(40).optional(),
  contactNote: z.string().trim().min(1).max(500).optional(),
  idempotencyKey: z.uuid(),
});

export const receivePledgeBody = z.strictObject({
  acceptQuantity: quantity,
  cancelRemainder: z.boolean(),
  note: z.string().trim().max(1000).optional(),
});

export const rejectRemainderBody = z.strictObject({
  note: z.string().trim().max(1000).optional(),
});

export type CreatePledgeBody = z.infer<typeof createPledgeBody>;
export type ReceivePledgeBody = z.infer<typeof receivePledgeBody>;

export const materialUnitSchema = z.enum(materialUnits);

export const createPointBody = z.strictObject({
  kind: z.enum(pointKinds),
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(300),
  instructions: z.string().trim().max(1000).optional(),
});

export const createContributionBody = z.strictObject({
  campaignId: z.uuid(),
  pointId: z.uuid().optional(),
  lines: z
    .array(
      z.strictObject({
        needId: z.uuid(),
        quantity,
        characteristics: z.string().trim().min(1).max(1000).optional(),
      }),
    )
    .min(1)
    .max(20),
  contactName: z.string().trim().min(1).max(120).optional(),
  contactPhone: z.string().trim().min(5).max(40).optional(),
  contactNote: z.string().trim().min(1).max(500).optional(),
  idempotencyKey: z.uuid(),
});

export const createPackagesBody = z.strictObject({
  packages: z
    .array(
      z.strictObject({
        contents: z
          .array(
            z.strictObject({
              lineId: z.uuid(),
              quantity,
            }),
          )
          .min(1)
          .max(20),
      }),
    )
    .min(1)
    .max(20),
});

export const receivePackageBody = z.strictObject({
  publicCode: z.string().trim().min(8).max(20),
  note: z.string().trim().max(1000).optional(),
  lines: z
    .array(
      z.strictObject({
        contentId: z.uuid(),
        acceptQuantity: quantity,
      }),
    )
    .max(20)
    .optional(),
});

export const createDistributionBody = z.strictObject({
  needId: z.uuid(),
  quantity,
  note: z.string().trim().max(1000).optional(),
  contributionId: z.uuid().optional(),
  packageId: z.uuid().optional(),
});

export const chatBody = z.strictObject({
  body: z.string().trim().min(1).max(2000),
});

export const geoPrefsBody = z
  .strictObject({
    notifyEnabled: z.boolean(),
    notifyEmail: z
      .string()
      .trim()
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Correo inválido')
      .max(200)
      .nullable()
      .optional(),
    notifyCountries: z.array(z.enum(LATAM_COUNTRY_CODES)).max(20),
    notifySubdivisions: z
      .array(z.string().trim().regex(/^[A-Z0-9-]{1,32}$/))
      .max(30),
  })
  .refine(
    (value) =>
      !value.notifyEnabled ||
      Boolean(value.notifyEmail && value.notifyEmail.includes('@')),
    { message: 'Indicá un correo para recibir avisos' },
  )
  .refine(
    (value) =>
      !value.notifyEnabled ||
      value.notifyCountries.length > 0 ||
      value.notifySubdivisions.length > 0,
    { message: 'Elegí al menos un país o una zona' },
  );

export type CreatePointBody = z.infer<typeof createPointBody>;
export type CreateContributionBody = z.infer<typeof createContributionBody>;
export type CreatePackagesBody = z.infer<typeof createPackagesBody>;
export type ReceivePackageBody = z.infer<typeof receivePackageBody>;
export type CreateDistributionBody = z.infer<typeof createDistributionBody>;
export type GeoPrefsBody = z.infer<typeof geoPrefsBody>;
