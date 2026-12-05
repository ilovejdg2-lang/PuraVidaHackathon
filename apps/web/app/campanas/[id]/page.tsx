import { Suspense } from "react";
import CampaignDetailView from "./CampaignDetailView";

export default function CampaignDetailPage() {
  return (
    <Suspense fallback={<main style={{ padding: 32 }}>Cargando campaña…</main>}>
      <CampaignDetailView />
    </Suspense>
  );
}
