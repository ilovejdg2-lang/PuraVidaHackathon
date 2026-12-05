import { Suspense } from "react";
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
    <Suspense fallback={<p>Cargando etiquetas…</p>}>
      <Labels params={params} />
    </Suspense>
  );
}
