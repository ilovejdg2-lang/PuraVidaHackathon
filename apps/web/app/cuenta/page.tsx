import { Suspense } from "react";
import Account from "./account";

export default function AccountPage() {
  return (
    <Suspense fallback={<main style={{ padding: 32 }}>Cargando cuenta…</main>}>
      <Account
        googleAuthReady={Boolean(
          process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
        )}
      />
    </Suspense>
  );
}
