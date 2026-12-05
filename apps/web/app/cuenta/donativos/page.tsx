import { Suspense } from "react";
import History from "./History";

export default function DonationsPage() {
  return (
    <Suspense fallback={<p>Cargando historial…</p>}>
      <History />
    </Suspense>
  );
}
