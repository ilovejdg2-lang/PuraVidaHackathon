import {
  Injectable,
  ServiceUnavailableException,
  BadGatewayException,
  HttpException,
} from '@nestjs/common';
import { z } from 'zod';

const base = 'https://beta.api.trustlesswork.com';

/** Mensaje para la UI. No incluye la clave ni el cuerpo crudo del proveedor. */
export function trustlessErrorMessage(data: unknown): string {
  if (!data || typeof data !== 'object') return 'Trustless Work rechazó la operación';
  const record = data as { code?: unknown; detail?: unknown };
  if (record.code === 'AUTH_INVALID_CREDENTIAL') {
    return 'Trustless Work rechazó la clave de API (AUTH_INVALID_CREDENTIAL).';
  }
  if (typeof record.detail === 'string' && record.detail.trim() && record.detail.length <= 240) {
    return record.detail.trim();
  }
  return 'Trustless Work rechazó la operación';
}
const decimal = z.union([z.string(), z.number().finite()]).transform(String);
const chainEscrow = z.object({
  contractId: z.string(),
  engagementId: z.string(),
  amount: z.number().positive(),
  released: z.boolean(),
  dispute: z.object({ isDisputed: z.boolean() }),
  trustline: z.object({ symbol: z.string(), address: z.string() }),
  roles: z.object({ receiver: z.string(), approvers: z.array(z.string()), releaseSigners: z.array(z.string()) }),
  milestones: z.array(z.object({ approvals: z.object({ target: z.number(), approvalCount: z.number(), approvedBy: z.array(z.string()) }) })),
});

export const USDC_ISSUER = 'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5';

@Injectable()
export class TrustlessWork {
  private async request(path: string, body?: unknown): Promise<unknown> {
    const key = process.env.TRUSTLESS_WORK_API_KEY;
    if (!key) throw new ServiceUnavailableException('Falta TRUSTLESS_WORK_API_KEY');
    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { 'x-api-key': key, 'Content-Type': 'application/json' },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      });
    } catch {
      throw new BadGatewayException('Trustless Work no responde');
    }
    let data: unknown;
    try { data = await response.json(); }
    catch { throw new BadGatewayException('Respuesta inválida de Trustless Work'); }
    if (!response.ok) {
      throw new HttpException(
        { message: trustlessErrorMessage(data), upstreamStatus: response.status },
        response.status === 401 || response.status === 403 ? 502 : response.status >= 500 ? 502 : 422,
      );
    }
    return data;
  }

  async state(contractId: string) {
    const parsed = chainEscrow.safeParse(await this.request(`/escrow/single-release/v2/${contractId}`));
    if (!parsed.success) throw new BadGatewayException('Estado escrow inválido');
    return parsed.data;
  }

  async financial(contractId: string) {
    const schema = z.object({ data: z.array(z.object({
      contractId: z.string(), totalDeposited: decimal, totalReleased: decimal, balance: decimal,
    })) });
    const parsed = schema.safeParse(await this.request(`/escrows/financial?contractIds=${contractId}`));
    if (!parsed.success) throw new BadGatewayException('Datos financieros inválidos');
    const entry = parsed.data.data.find((row) => row.contractId === contractId);
    if (!entry) throw new ServiceUnavailableException('Escrow no indexado todavía');
    return entry;
  }

  async balance(contractId: string) {
    const schema = z.array(z.object({ address: z.string(), balance: z.number().nonnegative(), decimals: z.number() }));
    const parsed = schema.safeParse(await this.request(`/escrow/single-release/v2/escrow-balances?addresses=${contractId}`));
    if (!parsed.success || parsed.data[0]?.address !== contractId || parsed.data[0].decimals !== 7)
      throw new BadGatewayException('Saldo on-chain no disponible para USDC');
    return parsed.data[0].balance.toFixed(7);
  }

  async buildRelease(contractId: string, releaseSigner: string) {
    const schema = z.object({ unsignedXdr: z.string().min(100), txHash: z.string().regex(/^[a-fA-F0-9]{64}$/) });
    const parsed = schema.safeParse(await this.request('/escrow/single-release/v2/release-funds', { contractId, releaseSigner }));
    if (!parsed.success) throw new BadGatewayException('XDR de liberación inválido');
    return parsed.data;
  }

  async buildApproval(contractId: string, approver: string) {
    const schema = z.object({ unsignedXdr: z.string().min(100), txHash: z.string().regex(/^[a-fA-F0-9]{64}$/) });
    const parsed = schema.safeParse(await this.request('/escrow/single-release/v2/approve-milestones',
      { contractId, approver, milestoneIndexes: [0] }));
    if (!parsed.success) throw new BadGatewayException('XDR de aprobación inválido');
    return parsed.data;
  }

  async buildDeploy(payload: unknown) {
    const schema = z.object({ unsignedXdr: z.string().min(100), txHash: z.string().regex(/^[a-fA-F0-9]{64}$/),
      contractId: z.string().regex(/^C[A-Z2-7]{55}$/) });
    const parsed = schema.safeParse(await this.request('/escrow/single-release/v2/deploy', payload));
    if (!parsed.success) throw new BadGatewayException('Preparación de escrow inválida');
    return parsed.data;
  }

  async submit(signedXdr: string) {
    const schema = z.object({ txHash: z.string().regex(/^[a-fA-F0-9]{64}$/), ledger: z.number().int().positive() });
    const parsed = schema.safeParse(await this.request('/stellar/send-transaction', { signedXdr }));
    if (!parsed.success) throw new BadGatewayException('Sin confirmación de Stellar');
    return parsed.data;
  }

  /** Prepare a campaign donation deposit; returns the full upstream body. */
  async prepareFund(payload: unknown) {
    const data = await this.request('/escrow/single-release/v2/fund', payload);
    const parsed = z.object({ unsignedXdr: z.string().min(100).max(19000) }).safeParse(data);
    if (!parsed.success) throw new BadGatewayException('Trustless Work devolvió una preparación inválida');
    return data;
  }

  /** Relay a signed transaction; returns true if Trustless Work accepted it. */
  async relay(signedXdr: string): Promise<boolean> {
    try {
      const response = await fetch(`${base}/stellar/send-transaction`, {
        method: 'POST',
        headers: { 'x-api-key': process.env.TRUSTLESS_WORK_API_KEY ?? '', 'Content-Type': 'application/json' },
        body: JSON.stringify({ signedXdr }),
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  /** Whether an engagement/platform already has an escrow. */
  async existsCampaign(engagementId: string, platformId: string): Promise<boolean> {
    const params = new URLSearchParams({ engagementId, platformId, limit: '1' });
    const schema = z.object({ data: z.array(z.unknown()) });
    const parsed = schema.safeParse(await this.request(`/escrows?${params}`));
    if (!parsed.success) throw new BadGatewayException('No se pudo comprobar la campaña');
    return parsed.data.data.length > 0;
  }

  async transactionConfirmed(txHash: string): Promise<boolean> {
    let response: Response;
    try {
      response = await fetch(`https://horizon-testnet.stellar.org/transactions/${txHash}`, {
        signal: AbortSignal.timeout(10000), cache: 'no-store',
      });
    } catch { throw new ServiceUnavailableException('Horizon Testnet no responde'); }
    if (response.status === 404) return false;
    if (!response.ok) throw new BadGatewayException('No se pudo verificar la transacción en Stellar');
    const parsed = z.object({ hash: z.string(), successful: z.boolean() }).safeParse(await response.json());
    if (!parsed.success || parsed.data.hash.toLowerCase() !== txHash.toLowerCase())
      throw new BadGatewayException('Respuesta de Horizon inválida');
    return parsed.data.successful;
  }
}
