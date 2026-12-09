import { guard } from "./escrow/guard";
import { assertJsonContentType } from "./escrow/csrf";
import { rateLimit } from "./rate-limit";

export interface GuardMutationOptions {
  flow: "campaign-donation" | "demo";
}

/**
 * Composed guard for mutating POST routes. Runs the escrow origin/API-key
 * guard, then enforces a JSON content type and a per-client rate limit.
 * Returns a short-circuit `Response` on the first failing check, or
 * `undefined` when the request may proceed to the forwarder.
 */
export function guardMutation(request: Request, options: GuardMutationOptions): Response | undefined {
  const blocked = guard(request, options.flow);
  if (blocked) return blocked;

  const badType = assertJsonContentType(request);
  if (badType) return badType;

  return rateLimit(request);
}
