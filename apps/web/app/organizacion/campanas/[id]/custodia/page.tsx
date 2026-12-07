import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../../../src/platform/molecules/CoraLoading";
import CustodyView from "./CustodyView";

export default function Page() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.info} />}>
      <CustodyView />
    </Suspense>
  );
}
