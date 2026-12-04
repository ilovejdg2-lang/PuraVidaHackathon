import { Suspense } from "react";
import TransparencyView from "./TransparencyView";

export default function TransparencyPage() {
  return (
    <Suspense
      fallback={<main style={{ padding: 32 }}>Cargando transparencia…</main>}
    >
      <TransparencyView />
    </Suspense>
  );
}
