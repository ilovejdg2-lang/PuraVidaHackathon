import { Suspense } from "react";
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
    <Suspense fallback={<p>Cargando seguimiento…</p>}>
      <Tracking params={params} />
    </Suspense>
  );
}
