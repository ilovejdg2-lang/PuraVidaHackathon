import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../src/platform/molecules/CoraLoading";
import CampaignDetailView from "./CampaignDetailView";

export default function CampaignDetailPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <CampaignDetailView />
    </Suspense>
  );
}
