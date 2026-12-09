import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../src/platform/molecules/CoraLoading";
import EditCampaignView from "./EditCampaignView";

export default function EditCampaignPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <EditCampaignView />
    </Suspense>
  );
}
