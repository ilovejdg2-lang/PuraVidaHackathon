/**
 * Reusable request-level security checks for the proxy. These are framework
 * agnostic: each helper inspects a web `Request` and returns a `Response` to
 * short-circuit the handler, or `undefined` to let the request proceed.
 */

/**
 * Rejects requests whose `Origin` header does not match the request's own
 * origin. This is the proxy's CSRF-style defense: browser cross-origin calls
 * (e.g. from a different site) cannot forge same-origin POSTs.
 */
export function assertOrigin(request: Request): Response | undefined {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return Response.json({ error: "Origen no autorizado." }, { status: 403 });
  }
}

/**
 * Rejects POST mutations that do not declare a JSON body. `forward` reads and
 * re-sends the body as JSON, so accepting non-JSON bodies would silently
 * desync the upstream content type.
 */
export function assertJsonContentType(request: Request): Response | undefined {
  const contentType = request.headers.get("content-type")?.toLowerCase();
  if (!contentType || !contentType.includes("application/json")) {
    return Response.json({ error: "Content-Type debe ser application/json." }, { status: 415 });
  }
}
