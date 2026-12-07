/**
 * Fuente única (SSOT) para la URL base de la API.
 *
 * Patrón: Singleton/Facade sobre el entorno. Oculta los detalles de lectura de
 * `process.env` y evita duplicar el fallback local en cada call-site.
 *
 * Resolución:
 *  - Server components: `API_URL` (override explícito) manda.
 *  - Navegador: `NEXT_PUBLIC_API_URL` (inlineado por Next en build-time).
 *  - Default local de desarrollo: `http://localhost:3001`.
 *  - La base devuelta ya incluye el prefijo `/v1`.
 */

export const DEFAULT_API_BASE = "http://localhost:3001";

export function apiBase(): string {
  return (
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    DEFAULT_API_BASE
  ) + "/v1";
}

/**
 * URL base del proxy (capa 1, apps/proxy). El navegador solo conoce esta URL;
 * el proxy reenvía a Nest.
 */
export const DEFAULT_PROXY_BASE = "http://localhost:3010";

export function proxyBase(): string {
  return process.env.NEXT_PUBLIC_PROXY_URL || DEFAULT_PROXY_BASE;
}
