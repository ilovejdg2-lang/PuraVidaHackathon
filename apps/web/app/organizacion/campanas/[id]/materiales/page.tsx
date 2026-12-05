import { Suspense } from "react";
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
    <Suspense fallback={<p>Cargando materiales…</p>}>
      <PageInner params={params} />
    </Suspense>
  );
}
