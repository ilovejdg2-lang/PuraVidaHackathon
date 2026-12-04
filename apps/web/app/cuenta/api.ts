export async function api<T>(
  path: string,
  token: string,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") +
      "/v1/" +
      path,
    {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal,
    },
  );
  if (!response.ok) throw new Error("La API respondió " + response.status);
  return response.json();
}
