/**
 * Verifier configuration for auth adapters.
 *
 * It is injected once at module level (see identity.module.ts) so adapters stay
 * pure: they receive everything they need and do not read process.env directly.
 * The environment remains the single source of truth — the factory reads it.
 */
export interface SessionVerifierConfig {
  /** JWT issuer (e.g. Supabase `<url>/auth/v1`). */
  issuer: string;
  /** Expected audience claim. */
  audience: string;
  /** Allowed JWT algorithms. */
  algorithms: string[];
  /** Claims that must be present to accept the token. */
  requiredClaims: string[];
}

/** DI token for SessionVerifierConfig. */
export const SESSION_VERIFIER_CONFIG = Symbol('SESSION_VERIFIER_CONFIG');
