import { Suspense } from "react";
import { CORA_LOADING, CoraLoadingFallback } from "../../../src/platform/molecules/CoraLoading";
import History from "./History";

export default function DonationsPage() {
  return (
    <Suspense fallback={<CoraLoadingFallback message={CORA_LOADING.donations} />}>
      <History />
    </Suspense>
  );
}
