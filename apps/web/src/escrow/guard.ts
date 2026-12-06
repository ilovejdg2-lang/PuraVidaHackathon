export function guard(request: Request, flow: "campaign-donation" | "demo" = "demo"): Response | undefined {
  // Only campaign donations have user, campaign, wallet, and transaction checks.
  // The legacy demo endpoints are deliberately unavailable on a public site.
  if (flow === "demo" && process.env.NODE_ENV !== "development") {
    return Response.json({ error: "El piloto de escrow solo está habilitado en desarrollo." }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return Response.json({ error: "Origen no autorizado." }, { status: 403 });
  }
  if (!process.env.TRUSTLESS_WORK_API_KEY) {
    return Response.json({ error: "Falta TRUSTLESS_WORK_API_KEY en el servidor." }, { status: 503 });
  }
}
