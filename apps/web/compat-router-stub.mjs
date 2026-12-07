/**
 * Stub de `next/compat/router` para @mui/material-nextjs.
 *
 * Next 16.5 ya no exporta `useRouter` desde `next/compat/router`, y
 * `@mui/material-nextjs@9.6.0` (incluso v16-appRouter) lo espera. Aliasamos
 * ese módulo a éste, que re-exporta desde `next/navigation`.
 */
export { useRouter, usePathname, useSearchParams } from 'next/navigation';
