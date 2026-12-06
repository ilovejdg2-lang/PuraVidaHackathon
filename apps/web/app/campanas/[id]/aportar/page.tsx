import { Suspense } from "react";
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
    <Suspense fallback={<p>Cargando aporte material…</p>}>
      <CampaignMaterialPledge params={params} />
    </Suspense>
  );
}
