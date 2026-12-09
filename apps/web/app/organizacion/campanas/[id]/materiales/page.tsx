import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../src/platform/molecules/CoraLoading";
import OrgMaterialsView from "./OrgMaterialsView";

async function PageInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrgMaterialsView campaignId={id} />;
}

export default function OrgMaterialsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <PageInner params={params} />
    </Suspense>
  );
}
