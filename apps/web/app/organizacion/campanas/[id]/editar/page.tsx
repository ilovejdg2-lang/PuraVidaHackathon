import { Suspense } from "react";
import EditCampaignView from "./EditCampaignView";

export default function EditCampaignPage() {
  return (
    <Suspense fallback={<main style={{ padding: 32 }}>Cargando…</main>}>
      <EditCampaignView />
    </Suspense>
  );
}
