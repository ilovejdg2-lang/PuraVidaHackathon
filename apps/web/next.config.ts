import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  webpack(config) {
    // @mui/material-nextjs (incl. v16-appRouter) importa `useRouter` desde
    // `next/compat/router`; Next 16.5 ya no lo exporta. Lo aliasamos a un stub
    // que devuelve `undefined` (detección App Router de MUI sin error).
    config.resolve.alias["next/compat/router"] = path.join(import.meta.dirname, "compat-router-stub.mjs");
    return config;
  },
};

export default nextConfig;
