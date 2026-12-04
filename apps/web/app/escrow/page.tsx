import { EscrowDemo } from "../../src/escrow/EscrowDemo";

export default function EscrowPage() {
  if (process.env.NODE_ENV !== "development" || !process.env.NEXT_PUBLIC_CAVOS_APP_ID) {
    return <main style={{ padding: 32 }}>El piloto de escrow requiere una app Cavos de Testnet y solo está habilitado en desarrollo.</main>;
  }
  return <EscrowDemo />;
}
