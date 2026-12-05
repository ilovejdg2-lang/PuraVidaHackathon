import { CampaignApiError } from "../campaigns/api";
import type {
  CampaignNeedPublic,
  MaterialChatThread,
  MaterialCodeLookup,
  MaterialContributionDetail,
  MaterialContributionSummary,
  MaterialDistributionResult,
  MaterialPledgeDetail,
  MaterialPledgeSummary,
  MaterialPointPublic,
} from "@humanitarian-platform/shared";

const base = () =>
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001") + "/v1";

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
      /* keep */
    }
    throw new CampaignApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

export function listCampaignNeeds(campaignId: string, signal?: AbortSignal) {
  return request<CampaignNeedPublic[]>(
    "campaigns/" + encodeURIComponent(campaignId) + "/needs",
    { signal },
  );
}

export function createMaterialPledge(
  token: string,
  body: {
    needId: string;
    quantity: string;
    characteristics?: string;
    contactName?: string;
    contactPhone?: string;
    contactNote?: string;
    idempotencyKey: string;
  },
) {
  return request<MaterialPledgeDetail>("material-pledges", {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function listMyMaterialPledges(token: string, signal?: AbortSignal) {
  return request<{ items: MaterialPledgeSummary[] }>("me/material-pledges", {
    token,
    signal,
  });
}

export function getMyMaterialPledge(
  token: string,
  id: string,
  signal?: AbortSignal,
) {
  return request<MaterialPledgeDetail>(
    "me/material-pledges/" + encodeURIComponent(id),
    { token, signal },
  );
}

export function cancelMaterialPledge(token: string, id: string, note?: string) {
  return request<MaterialPledgeDetail>(
    "me/material-pledges/" + encodeURIComponent(id) + "/cancel",
    { method: "POST", token, body: JSON.stringify({ note }) },
  );
}

export function markMaterialInTransit(token: string, id: string) {
  return request<MaterialPledgeDetail>(
    "me/material-pledges/" + encodeURIComponent(id) + "/in-transit",
    { method: "POST", token },
  );
}

export function listOrgMaterialPledges(
  token: string,
  campaignId: string,
  signal?: AbortSignal,
) {
  return request<{
    items: Array<
      MaterialPledgeSummary & {
        contactName?: string | null;
        contactPhone?: string | null;
        contactNote?: string | null;
      }
    >;
  }>("me/campaigns/" + encodeURIComponent(campaignId) + "/material-pledges", {
    token,
    signal,
  });
}

export function receiveMaterialPledge(
  token: string,
  id: string,
  body: { acceptQuantity: string; cancelRemainder: boolean; note?: string },
) {
  return request<MaterialPledgeDetail>(
    "me/material-pledges/" + encodeURIComponent(id) + "/receive",
    { method: "POST", token, body: JSON.stringify(body) },
  );
}

export function rejectMaterialRemainder(
  token: string,
  id: string,
  note?: string,
) {
  return request<MaterialPledgeDetail>(
    "me/material-pledges/" + encodeURIComponent(id) + "/reject-remainder",
    { method: "POST", token, body: JSON.stringify({ note }) },
  );
}

export function listMaterialPoints(campaignId: string, signal?: AbortSignal) {
  return request<MaterialPointPublic[]>(
    "campaigns/" + encodeURIComponent(campaignId) + "/material-points",
    { signal },
  );
}

export function createMaterialContribution(
  token: string,
  body: {
    campaignId: string;
    pointId?: string;
    lines: Array<{ needId: string; quantity: string; characteristics?: string }>;
    contactName?: string;
    contactPhone?: string;
    contactNote?: string;
    idempotencyKey: string;
  },
) {
  return request<MaterialContributionDetail>("material-contributions", {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function listMyMaterialContributions(
  token: string,
  signal?: AbortSignal,
) {
  return request<{ items: MaterialContributionSummary[] }>(
    "me/material-contributions",
    { token, signal },
  );
}

export function getMyMaterialContribution(
  token: string,
  id: string,
  signal?: AbortSignal,
) {
  return request<MaterialContributionDetail>(
    "me/material-contributions/" + encodeURIComponent(id),
    { token, signal },
  );
}

export function createMaterialPackages(
  token: string,
  id: string,
  body: {
    packages: Array<{ contents: Array<{ lineId: string; quantity: string }> }>;
  },
) {
  return request<MaterialContributionDetail>(
    "me/material-contributions/" + encodeURIComponent(id) + "/packages",
    { method: "POST", token, body: JSON.stringify(body) },
  );
}

export function markContributionInTransit(token: string, id: string) {
  return request<MaterialContributionDetail>(
    "me/material-contributions/" + encodeURIComponent(id) + "/in-transit",
    { method: "POST", token },
  );
}

export function lookupMaterialCode(code: string, signal?: AbortSignal) {
  return request<MaterialCodeLookup>(
    "material-codes/" + encodeURIComponent(code),
    { signal },
  );
}

export function receiveMaterialPackage(
  token: string,
  body: {
    publicCode: string;
    note?: string;
    lines?: Array<{ contentId: string; acceptQuantity: string }>;
  },
) {
  return request<MaterialContributionDetail>("me/material-packages/receive", {
    method: "POST",
    token,
    body: JSON.stringify(body),
  });
}

export function createMaterialDistribution(
  token: string,
  campaignId: string,
  body: {
    needId: string;
    quantity: string;
    note?: string;
    contributionId?: string;
    packageId?: string;
  },
) {
  return request<MaterialDistributionResult>(
    "me/campaigns/" +
      encodeURIComponent(campaignId) +
      "/material-distributions",
    { method: "POST", token, body: JSON.stringify(body) },
  );
}

export function listContributionChat(
  token: string,
  id: string,
  signal?: AbortSignal,
) {
  return request<MaterialChatThread>(
    "me/material-contributions/" + encodeURIComponent(id) + "/chat",
    { token, signal },
  );
}

export function postContributionChat(token: string, id: string, body: string) {
  return request<MaterialChatThread>(
    "me/material-contributions/" + encodeURIComponent(id) + "/chat",
    { method: "POST", token, body: JSON.stringify({ body }) },
  );
}
