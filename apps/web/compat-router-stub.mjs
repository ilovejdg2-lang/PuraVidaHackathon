/**
 * Stub de `next/compat/router` para @mui/material-nextjs.
 *
 * Next 16.5 ya no exporta `useRouter` desde `next/compat/router`, y
 * `@mui/material-nextjs@9.6.0` (incluso v16-appRouter) lo importa para
 * detectar si está bajo Pages vs App Router. El stub exporta `useRouter`
 * devolviendo `undefined` (falsy), así MUI no lo interpreta como Pages Router.
 */
export const useRouter = () => undefined;
