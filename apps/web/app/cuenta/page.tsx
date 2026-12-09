import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../src/platform/molecules/CoraLoading";
import Account from "./account";
import { proxyBase } from "../../src/lib/api-config";

async function AccountWithProviders() {
  let googleAuthReady = false;
  try {
    const response = await fetch(`${proxyBase()}/api/auth/providers`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    googleAuthReady = response.ok && Boolean((await response.json()).google);
  } catch {
    // Keep the account page available if the login proxy is down.
  }
  return <Account googleAuthReady={googleAuthReady} />;
}

export default function AccountPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.account} />}>
      <AccountWithProviders />
    </Suspense>
  );
}
