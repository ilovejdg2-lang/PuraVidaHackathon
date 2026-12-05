import type { CavosConfig } from "@cavos/kit/react";

/** Shared Cavos config for the single app-wide CavosProvider. */
export const cavosBrowserConfig: CavosConfig = {
  appId: process.env.NEXT_PUBLIC_CAVOS_APP_ID,
  appSalt: process.env.NEXT_PUBLIC_CAVOS_APP_SALT || "resq-network",
  environment: "development",
  chains: ["stellar"],
  defaultChain: "stellar",
  network: "testnet",
  socialRecovery: false,
  deviceApproval: "enclave",
};
