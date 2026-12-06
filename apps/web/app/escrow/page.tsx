import { Suspense } from "react";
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
    <Suspense fallback={<main style={{ padding: 32 }}>Cargando escrow…</main>}>
      {process.env.NODE_ENV === "development" ? <EscrowDemo /> : <EscrowProduction />}
    </Suspense>
  );
}
