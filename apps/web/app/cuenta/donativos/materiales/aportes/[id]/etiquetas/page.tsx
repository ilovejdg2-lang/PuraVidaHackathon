import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../../../src/platform/molecules/CoraLoading";
import LabelsPrintView from "./LabelsPrintView";

async function Labels({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LabelsPrintView contributionId={id} />;
}

export default function LabelsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <Labels params={params} />
    </Suspense>
  );
}
