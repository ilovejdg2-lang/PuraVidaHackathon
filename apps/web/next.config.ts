import path from "node:path";
import fs from "node:fs";
import type { NextConfig } from "next";

// Carga los secretos locales desde apps/web/.env.secrets (gitignored) sin
// commitearlos. Los defaults no-secretos viven en apps/web/.env (gitignored)
// y los overrides en .env.local — ninguno con secretos.
const secretsPath = path.join(import.meta.dirname, ".env.secrets");
if (fs.existsSync(secretsPath)) {
  for (const line of fs.readFileSync(secretsPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim();
    }
  }
}

const stub = () => path.join(import.meta.dirname, "compat-router-stub.mjs");
// Keep the Cavos provider and its consumers on the same pnpm instance. During
// a live reinstall, Next dev chunks can otherwise retain different snapshots.
const cavosReact = () => fs.realpathSync(path.join(import.meta.dirname, "node_modules/@cavos/kit/dist/react/index.mjs"));
// Leaflet 1.9.4 sets `main` to the UMD source build (`dist/leaflet-src.js`).
// Next emits that file as its own async chunk and the browser times out
// waiting for it (ChunkLoadError). The ESM build is the same library without
// the UMD wrapper that stalls the dev compiler. `$` keeps
// `leaflet/dist/leaflet.css` on the real package.
const leafletBundle = path.join(import.meta.dirname, "node_modules/leaflet/dist/leaflet-src.esm.js");

const nextConfig: NextConfig = {
  async rewrites() {
    // Destino interno del proceso proxy. NEXT_PUBLIC_PROXY_URL es la URL
    // que ve el navegador (mismo origen que la web); no sirve como destino
    // del rewrite o /api/escrow se reenvía a sí mismo.
    const proxy = (process.env.PROXY_INTERNAL_URL ?? "http://localhost:3010").replace(/\/$/, "");
    return [
      { source: "/api/auth/:path*", destination: `${proxy}/api/auth/:path*` },
      { source: "/api/escrow/:path*", destination: `${proxy}/api/escrow/:path*` },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // @mui/material-nextjs (incl. v16-appRouter) importa `useRouter` desde
  // `next/compat/router`; Next 16.5 ya no lo exporta. Lo aliasamos a un stub
  // que devuelve `undefined` (detección App Router de MUI sin error).
  webpack(config) {
    config.resolve.alias["next/compat/router"] = stub();
    config.resolve.alias["@cavos/kit/react$"] = cavosReact();
    config.resolve.alias["leaflet$"] = leafletBundle;
    return config;
  },
  turbopack: {
    resolveAlias: {
      "next/compat/router": stub(),
      "leaflet$": leafletBundle,
    },
  },
};

export default nextConfig;
