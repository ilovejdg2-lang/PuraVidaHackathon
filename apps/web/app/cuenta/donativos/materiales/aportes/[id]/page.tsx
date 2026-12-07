import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../../src/platform/molecules/CoraLoading";
import ContributionTrackingView from "./ContributionTrackingView";

async function Tracking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContributionTrackingView contributionId={id} />;
}

export default function ContributionTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <Tracking params={params} />
    </Suspense>
  );
}
