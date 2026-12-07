import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../src/platform/molecules/CoraLoading";
import MaterialTrackingView from "./MaterialTrackingView";

async function Tracking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MaterialTrackingView pledgeId={id} />;
}

export default function MaterialTrackingPage({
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
