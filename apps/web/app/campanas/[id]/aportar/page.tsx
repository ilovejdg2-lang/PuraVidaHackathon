import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../src/platform/molecules/CoraLoading";
import MaterialPledgeView from "./MaterialPledgeView";

async function CampaignMaterialPledge({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <MaterialPledgeView campaignId={id} />;
}

export default function AportarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <CampaignMaterialPledge params={params} />
    </Suspense>
  );
}
