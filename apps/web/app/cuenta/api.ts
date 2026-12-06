export async function api<T>(
  path: string,
  token: string,
  body?: unknown,
  signal?: AbortSignal,
  method?: "GET" | "POST" | "PATCH",
): Promise<T> {
  const verb = method ?? (body !== undefined ? "POST" : "GET");
  const response = await fetch(
    (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") +
      "/v1/" +
      path,
    {
      method: verb,
      headers: {
        Authorization: "Bearer " + token,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal,
    },
  );
  if (!response.ok) {
    let message = "La API respondió " + response.status;
    try {
      const data = (await response.json()) as { message?: string | string[] };
      if (typeof data.message === "string") message = data.message;
      else if (Array.isArray(data.message)) message = data.message.join(" ");
    } catch {
      /* keep status message */
    }
    throw new Error(message);
  }
  return response.json();
}
