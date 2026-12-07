import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../src/components/CoraLoading";
import { EscrowDemo } from "../../src/escrow/EscrowDemo";
import { EscrowProduction } from "../../src/escrow/EscrowProduction";

export default function EscrowPage() {
  if (
    !process.env.NEXT_PUBLIC_CAVOS_APP_ID
  ) {
    return (
      <main style={{ padding: 32 }}>
        Para crear un escrow de Testnet configurá una app Cavos.
      </main>
    );
  }
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      {process.env.NODE_ENV === "development" ? <EscrowDemo /> : <EscrowProduction />}
    </Suspense>
  );
}
