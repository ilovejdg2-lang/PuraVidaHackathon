import { assertBasisPoints } from '@humanitarian-platform/shared';

/**
 * Platform fee configuration for escrow deployments.
 *
 * It is injected once at module level (see custody.module.ts) so the service
 * stays pure: it receives what it needs and does not read process.env directly.
 * The environment remains the single source of truth — the factory reads it
 * and validates it at startup.
 */
export interface PlatformFeeConfig {
  /** Fee in basis points (10000 = 100.00%). Defaults to 0. */
  basisPoints: number;
}

/** DI token for PlatformFeeConfig. */
export const PLATFORM_FEE_CONFIG = Symbol('PLATFORM_FEE_CONFIG');

/** Read and validate the platform fee from the environment (default 0). */
export function loadPlatformFeeConfig(env: NodeJS.ProcessEnv = process.env): PlatformFeeConfig {
  const raw = env.PLATFORM_FEE_BPS ?? '0';
  const basisPoints = Number(raw);
  if (!Number.isFinite(basisPoints)) {
    throw new Error(`PLATFORM_FEE_BPS inválido: ${raw} no es un número`);
  }
  return { basisPoints: assertBasisPoints(basisPoints) };
}
