import { afterEach, describe, expect, it } from 'vitest';
import { CampaignApiError } from '../campaigns/api';
import {
  listCampaignNeeds,
  createMaterialPledge,
  listMyMaterialPledges,
  getMyMaterialPledge,
  lookupMaterialCode,
  receiveMaterialPackage,
  createMaterialDistribution,
  postContributionChat,
} from './api';

// Deterministic base independent of environment defaults.
process.env.NEXT_PUBLIC_API_URL = 'http://api.test';

const originalFetch = globalThis.fetch;
type FetchCall = { url: string | URL; init?: RequestInit };

afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockFetch(handler: () => Response): FetchCall[] {
  const calls: FetchCall[] = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url, init });
    return handler();
  }) as unknown as typeof fetch;
  return calls;
}

const okJson = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const failJson = (body: unknown, status: number) => new Response(JSON.stringify(body), { status });

describe('materials api client', () => {
  it('Given a campaign id, when listing needs, then the id is path-encoded', async () => {
    const calls = mockFetch(() => okJson([]));

    await listCampaignNeeds('café campaña');

    expect(String(calls[0]!.url)).toBe(
      'http://api.test/v1/campaigns/caf%C3%A9%20campa%C3%B1a/needs',
    );
  });

  it('Given a pledge body, when creating a material pledge, then a POST sends JSON with token', async () => {
    const calls = mockFetch(() => okJson({ id: 'p1' }, 201));
    const body = { needId: 'n1', quantity: '3', idempotencyKey: 'k' };

    const result = await createMaterialPledge('tok', body);

    expect(result.id).toBe('p1');
    const init = calls[0]!.init!;
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(String(init.body))).toEqual(body);
  });

  it('Given a token, when listing my pledges, then the Bearer header is sent', async () => {
    const calls = mockFetch(() => okJson({ items: [] }));

    await listMyMaterialPledges('tok');

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/me/material-pledges');
    expect((calls[0]!.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('Given an id, when fetching my pledge, then the id is path-encoded', async () => {
    const calls = mockFetch(() => okJson({ id: 'p1' }));

    await getMyMaterialPledge('tok', 'p/1');

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/me/material-pledges/p%2F1');
    expect((calls[0]!.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('Given a code, when looking up a material code, then the code is path-encoded', async () => {
    const calls = mockFetch(() => okJson({ id: 'code' }));

    await lookupMaterialCode('PK-123/abc');

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/material-codes/PK-123%2Fabc');
  });

  it('Given a receive payload, when receiving a material package, then a POST is sent', async () => {
    const calls = mockFetch(() => okJson({ id: 'c1' }));
    const body = { publicCode: 'PK-1', note: 'ok' };

    await receiveMaterialPackage('tok', body);

    const init = calls[0]!.init!;
    expect(init.method).toBe('POST');
    expect(String(calls[0]!.url)).toBe('http://api.test/v1/me/material-packages/receive');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(String(init.body))).toEqual(body);
  });

  it('Given a distribution, when creating it, then the path encodes the campaign id', async () => {
    const calls = mockFetch(() => okJson({ id: 'd1' }, 201));
    const body = { needId: 'n1', quantity: '2' };

    await createMaterialDistribution('tok', 'campaña', body);

    const init = calls[0]!.init!;
    expect(init.method).toBe('POST');
    expect(String(calls[0]!.url)).toBe(
      'http://api.test/v1/me/campaigns/campa%C3%B1a/material-distributions',
    );
    expect(JSON.parse(String(init.body))).toEqual(body);
  });

  it('Given a chat message, when posting it, then a POST hits /chat', async () => {
    const calls = mockFetch(() => okJson({ messages: [] }));

    await postContributionChat('tok', 'c1', 'Hola');

    const init = calls[0]!.init!;
    expect(init.method).toBe('POST');
    expect(String(calls[0]!.url)).toBe('http://api.test/v1/me/material-contributions/c1/chat');
    expect(JSON.parse(String(init.body))).toEqual({ body: 'Hola' });
  });

  it('Given a 404, when a material request fails, then a CampaignApiError is thrown', async () => {
    mockFetch(() => failJson({ message: 'Código no encontrado' }, 404));

    await expect(lookupMaterialCode('PK-x')).rejects.toMatchObject({
      message: 'Código no encontrado',
      status: 404,
    });
    await expect(lookupMaterialCode('PK-x')).rejects.toThrowError(CampaignApiError);
  });
});
