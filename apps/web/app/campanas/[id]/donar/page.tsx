import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../src/platform/molecules/CoraLoading";
import DonationView from "./DonationView";

async function CampaignDonation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DonationView campaignId={id} />;
}

export default function DonationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <CampaignDonation params={params} />
    </Suspense>
  );
}
