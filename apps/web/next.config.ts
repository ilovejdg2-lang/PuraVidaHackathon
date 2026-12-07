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

const nextConfig: NextConfig = {
  async rewrites() {
    const proxy = (process.env.NEXT_PUBLIC_PROXY_URL ?? "http://localhost:3010").replace(/\/$/, "");
    return [{ source: "/api/auth/:path*", destination: `${proxy}/api/auth/:path*` }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // @mui/material-nextjs (incl. v16-appRouter) importa `useRouter` desde
  // `next/compat/router`; Next 16.5 ya no lo exporta. Lo aliasamos a un stub
  // que devuelve `undefined` (detección App Router de MUI sin error).
  webpack(config) {
    config.resolve.alias["next/compat/router"] = stub();
    return config;
  },
  turbopack: {
    resolveAlias: {
      "next/compat/router": stub(),
    },
  },
};

export default nextConfig;
