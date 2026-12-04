import { Suspense } from "react";
import ManageTransparencyView from "./ManageTransparencyView";

export default function ManageTransparencyPage() {
  return (
    <Suspense fallback={<main style={{ padding: 32 }}>Cargando…</main>}>
      <ManageTransparencyView />
    </Suspense>
  );
}
