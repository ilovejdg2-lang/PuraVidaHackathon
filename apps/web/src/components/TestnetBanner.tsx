/** Discrete site-wide note: fixtures + Stellar Testnet only. Server-safe markup. */
export function TestnetBanner() {
  return (
    <aside
      role="note"
      aria-label="Entorno de pruebas"
      style={{
        background: "#e3f2fd",
        color: "#0d47a1",
        padding: "6px 16px",
        textAlign: "center",
        borderBottom: "1px solid #bbdefb",
        fontSize: "0.875rem",
        fontWeight: 500,
        fontFamily: "inherit",
      }}
    >
      Entorno de pruebas · Stellar Testnet
    </aside>
  );
}
