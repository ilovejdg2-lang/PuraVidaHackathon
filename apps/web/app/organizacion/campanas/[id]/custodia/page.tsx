import { Suspense } from "react";
import CustodyView from "./CustodyView";

export default function Page() {
  return <Suspense fallback={<main style={{ padding: 32 }}>Cargando…</main>}><CustodyView /></Suspense>;
}
