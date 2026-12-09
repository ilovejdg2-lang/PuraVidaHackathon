import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../src/platform/molecules/CoraLoading";
import ManageTransparencyView from "./ManageTransparencyView";

export default function ManageTransparencyPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <ManageTransparencyView />
    </Suspense>
  );
}
