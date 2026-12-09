import { CampaignApiError } from "../campaigns/api";
import { apiBase } from "../lib/api-config";

async function request<T>(
  path: string,
  init: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, ...rest } = init;
  const response = await fetch(`${apiBase()}/${path}`, {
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
      /* keep */
    }
    throw new CampaignApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

export type TransparencyOverview = {
  campaign: {
    id: string;
    name: string;
    organizationName: string;
    location: string;
    emergencySummary: string;
    beneficiarySummary: string;
    fundPurpose: string;
    status: string;
    escrowStatus: string;
    escrowContractId: string | null;
    assetCode: "USDC";
    network: "testnet";
    updatedAt: string;
  };
  metrics: {
    raisedConfirmed: string;
    inCustody: string;
    disbursedConfirmed: string;
    refundedConfirmed: string;
    goalAmount: string;
    progress: {
      percentLabel: string;
      barPercent: number;
      remaining: string;
      overfunded: boolean;
      goalReached: boolean;
    };
    definitions: {
      raisedConfirmed: string;
      inCustody: string;
      disbursedConfirmed: string;
    };
    impact: {
      disbursementsConfirmed: number;
      suppliersPaid: number;
      evidencesApproved: number;
    };
  };
  materials?: {
    items: Array<{
      needId: string;
      title: string;
      itemLabel: string;
      unit: string;
      requested: string;
      committed: string;
      received: string;
      remaining: string;
      distributed?: string;
    }>;
    note: string;
  };
  destination: { declaredPurpose: string; note: string };
  links: {
    stellarContract: string | null;
    trustlessWorkViewer: string | null;
  };
  sync: {
    status: string;
    lastSyncedAt: string | null;
    lastError: string | null;
    sourceNote: string;
    financialUpdatedAt: string;
  };
};

export type Movement = {
  id: string;
  type: string;
  amount: string;
  assetCode: string;
  status: string;
  network: string;
  txHash: string | null;
  operationIndex: number;
  demo: boolean;
  occurredAt: string;
  originLabel: string;
  destinationLabel: string;
  explanation: string;
  explorerUrl: string | null;
};

export type Supplier = {
  id: string;
  name: string;
  kind: string;
  categories: string[];
};

export type Disbursement = {
  id: string;
  amount: string;
  assetCode: string;
  status: string;
  recipientLabel: string;
  recipientOrgId: string | null;
  recipientWallet: string | null;
  justification: string;
  reviewNote: string | null;
  txHash: string | null;
  demo: boolean;
  requestedAt: string;
  reviewedAt: string | null;
  submittedAt: string | null;
  confirmedAt: string | null;
  explorerUrl: string | null;
  timelineNote: string;
};

export type Evidence = {
  id: string;
  title: string;
  description: string;
  fileKind: string;
  mimeType: string | null;
  publicUrl: string | null;
  contentHash: string | null;
  reviewStatus: string;
  organizationName: string;
  disbursementId: string | null;
  createdAt: string;
  integrityNote: string | null;
};

export function getTransparency(campaignId: string, signal?: AbortSignal) {
  return request<TransparencyOverview>(
    `campaigns/${campaignId}/transparency`,
    { signal },
  );
}

export function listMovements(
  campaignId: string,
  params: {
    type?: string;
    status?: string;
    page?: number;
    pageSize?: number;
    signal?: AbortSignal;
  },
) {
  const query = new URLSearchParams();
  if (params.type) query.set("type", params.type);
  if (params.status) query.set("status", params.status);
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  const suffix = query.toString() ? `?${query}` : "";
  return request<{
    items: Movement[];
    page: number;
    pageSize: number;
    total: number;
  }>(`campaigns/${campaignId}/movements${suffix}`, { signal: params.signal });
}

export function listDisbursements(campaignId: string, signal?: AbortSignal) {
  return request<Disbursement[]>(`campaigns/${campaignId}/disbursements`, {
    signal,
  });
}

export function listSuppliers(signal?: AbortSignal) {
  return request<Supplier[]>("suppliers", { signal });
}

export function listEvidences(campaignId: string, signal?: AbortSignal) {
  return request<Evidence[]>(`campaigns/${campaignId}/evidences`, { signal });
}

export function createDisbursement(
  token: string,
  campaignId: string,
  body: unknown,
) {
  return request<{ id: string }>(`campaigns/${campaignId}/disbursements`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function transitionDisbursement(
  token: string,
  campaignId: string,
  disbursementId: string,
  body: unknown,
) {
  return request(
    `campaigns/${campaignId}/disbursements/${disbursementId}/status`,
    { method: "POST", token, body: JSON.stringify(body) },
  );
}

export function confirmDisbursement(
  token: string,
  campaignId: string,
  disbursementId: string,
  body: unknown,
) {
  return request(
    `campaigns/${campaignId}/disbursements/${disbursementId}/confirm`,
    { method: "POST", token, body: JSON.stringify(body) },
  );
}

export function createEvidence(
  token: string,
  campaignId: string,
  body: unknown,
) {
  return request<{ id: string }>(`campaigns/${campaignId}/evidences`, {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export type CustodyBalances = { available: string; raised: string; disbursed: string; contractId: string };
export type CustodyBuild = { unsignedXdr: string; txHash: string };
export type CustodyResult = { id: string; status: string; txHash?: string; ledger?: number };

export function custodyAction<T>(token: string, campaignId: string, path: string, body?: unknown) {
  return request<T>(`campaigns/${campaignId}/custody/${path}`, {
    method: body === undefined ? "GET" : "POST",
    token,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export async function uploadCustodyEvidence(token: string, campaignId: string,
  title: string, description: string, file: File): Promise<{ id: string }> {
  if (!(["image/jpeg", "image/png", "application/pdf"].includes(file.type)) || file.size > 5 * 1024 * 1024 || !file.size)
    throw new Error("Elegí un JPEG, PNG o PDF de hasta 5 MB");
  const params = new URLSearchParams({ title, description });
  const response = await fetch(`${apiBase()}/campaigns/${campaignId}/custody/evidences/upload?${params}`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": file.type }, body: file,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as { message?: string };
    throw new Error(data.message || `No se pudo subir el archivo (${response.status})`);
  }
  return response.json() as Promise<{ id: string }>;
}
