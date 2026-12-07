import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../src/platform/molecules/CoraLoading";
import TransparencyView from "./TransparencyView";

export default function TransparencyPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <TransparencyView />
    </Suspense>
  );
}
