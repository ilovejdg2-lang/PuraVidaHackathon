import { Suspense } from "react";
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
    <Suspense fallback={<p>Cargando seguimiento…</p>}>
      <Tracking params={params} />
    </Suspense>
  );
}
