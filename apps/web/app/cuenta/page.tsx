import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../src/platform/molecules/CoraLoading";
import Account from "./account";

export default function AccountPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.account} />}>
      <Account
        googleAuthReady={Boolean(
          process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
        )}
      />
    </Suspense>
  );
}
