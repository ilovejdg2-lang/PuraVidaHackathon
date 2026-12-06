import { forward, guard } from "../../../../src/escrow/proxy";

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  return forward(request, "escrow/deploy");
}
