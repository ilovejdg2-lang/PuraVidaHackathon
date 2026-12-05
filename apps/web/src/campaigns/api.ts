import type { CampaignDetail, CampaignSummary } from "@humanitarian-platform/shared";

const base = () =>
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") + "/v1";

export class CampaignApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...rest } = init;
  const response = await fetch(`${base()}/${path}`, {
    ...rest,
    headers: {
      ...(rest.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(rest.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    let message = "La API respondió " + response.status;
    try {
      const data = (await response.json()) as { message?: string | string[] };
      if (typeof data.message === "string") message = data.message;
      else if (Array.isArray(data.message)) message = data.message.join(" ");
    } catch {
      /* keep status message */
    }
    throw new CampaignApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export type CampaignListResponse = {
  items: CampaignSummary[];
  page: number;
  pageSize: number;
  total: number;
};

export function listCampaigns(params: {
  q?: string;
  status?: string;
  country?: string;
  donorCountry?: string;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
}) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.status) query.set("status", params.status);
  if (params.country) query.set("country", params.country);
  if (params.donorCountry) query.set("donorCountry", params.donorCountry);
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  const suffix = query.toString() ? `?${query}` : "";
  return request<CampaignListResponse>(`campaigns${suffix}`, {
    signal: params.signal,
  });
}

export function getCampaign(id: string, signal?: AbortSignal) {
  return request<CampaignDetail>(`campaigns/${id}`, { signal });
}

export function listMyCampaigns(token: string, signal?: AbortSignal) {
  return request<CampaignDetail[]>(`me/campaigns`, { token, signal });
}

export function getMyCampaign(token: string, id: string, signal?: AbortSignal) {
  return request<CampaignDetail>(`me/campaigns/${id}`, { token, signal });
}

export function createCampaign(token: string, body: unknown) {
  return request<CampaignDetail>(`campaigns`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function updateCampaign(token: string, id: string, body: unknown) {
  return request<CampaignDetail>(`campaigns/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(body),
  });
}

export function transitionCampaign(
  token: string,
  id: string,
  body: { status: string; reason: string },
) {
  return request<CampaignDetail>(`campaigns/${id}/status`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function updateCampaignEscrow(
  token: string,
  id: string,
  body: {
    escrowStatus: string;
    escrowContractId?: string | null;
    authorizeDonationTarget?: boolean;
  },
) {
  return request<CampaignDetail>(`campaigns/${id}/escrow`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}
