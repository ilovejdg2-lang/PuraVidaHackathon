import { forward } from "../../../../src/escrow/proxy";
import { guardMutation } from "../../../../src/middleware";

export async function POST(request: Request) {
  const blocked = guardMutation(request, { flow: "demo" });
  if (blocked) return blocked;
  return forward(request, "escrow/deploy");
}
