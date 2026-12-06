import { afterEach, describe, expect, it } from 'vitest';
import {
  CampaignApiError,
  listCampaigns,
  getCampaign,
  listMyCampaigns,
  getMyCampaign,
  createCampaign,
  updateCampaign,
  transitionCampaign,
  updateCampaignEscrow,
} from './api';

// Deterministic base independent of environment defaults.
process.env.NEXT_PUBLIC_API_URL = 'http://api.test';

const originalFetch = globalThis.fetch;
type FetchCall = { url: string | URL; init?: RequestInit };

afterEach(() => {
  globalThis.fetch = originalFetch;
});

// Replace global fetch with a recorder; allowed to override the response per
// test. These are pure helpers, so no network is ever touched.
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

describe('campaigns api client', () => {
  it('Given filters, when listing campaigns, then they are serialized into the query string', async () => {
    const calls = mockFetch(() => okJson({ items: [], page: 1, pageSize: 10, total: 0 }));

    await listCampaigns({
      q: 'agua',
      status: 'active',
      country: 'CR',
      donorCountry: 'US',
      page: 2,
      pageSize: 25,
    });

    const url = new URL(String(calls[0]!.url));
    expect(url.pathname).toBe('/v1/campaigns');
    expect(url.searchParams.get('q')).toBe('agua');
    expect(url.searchParams.get('status')).toBe('active');
    expect(url.searchParams.get('country')).toBe('CR');
    expect(url.searchParams.get('donorCountry')).toBe('US');
    expect(url.searchParams.get('page')).toBe('2');
    expect(url.searchParams.get('pageSize')).toBe('25');
    expect(calls[0]!.init?.cache).toBe('no-store');
  });

  it('Given no filters, when listing campaigns, then no query string is appended', async () => {
    const calls = mockFetch(() => okJson({ items: [], page: 1, pageSize: 10, total: 0 }));

    await listCampaigns({});

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/campaigns');
  });

  it('Given a campaign id, when fetching it, then the GET hits the single-resource path', async () => {
    const calls = mockFetch(() => okJson({ id: 'c1' }));

    await getCampaign('c1');

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/campaigns/c1');
    expect(calls[0]!.init?.method).toBeUndefined();
  });

  it('Given a token, when listing my campaigns, then a Bearer header is sent', async () => {
    const calls = mockFetch(() => okJson([]));

    await listMyCampaigns('tok');

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/me/campaigns');
    expect((calls[0]!.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('Given a token and id, when fetching my campaign, then the path and Bearer header are correct', async () => {
    const calls = mockFetch(() => okJson({ id: 'c1' }));

    await getMyCampaign('tok', 'c1');

    expect(String(calls[0]!.url)).toBe('http://api.test/v1/me/campaigns/c1');
    expect((calls[0]!.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('Given a draft, when creating a campaign, then a POST sends JSON with token and Content-Type', async () => {
    const calls = mockFetch(() => okJson({ id: 'c9' }, 201));

    const result = await createCampaign('tok', { title: 'T' });

    expect(result.id).toBe('c9');
    const init = calls[0]!.init!;
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok');
    expect(JSON.parse(String(init.body))).toEqual({ title: 'T' });
  });

  it('Given an update, when editing a campaign, then a PATCH is sent', async () => {
    const calls = mockFetch(() => okJson({ id: 'c1' }));

    await updateCampaign('tok', 'c1', { title: 'U' });

    expect(calls[0]!.init?.method).toBe('PATCH');
    expect(String(calls[0]!.url)).toBe('http://api.test/v1/campaigns/c1');
  });

  it('Given a status transition, when transitioning a campaign, then a POST hits /status', async () => {
    const calls = mockFetch(() => okJson({}));

    await transitionCampaign('tok', 'c1', { status: 'published', reason: 'ok' });

    expect(calls[0]!.init?.method).toBe('POST');
    expect(String(calls[0]!.url)).toBe('http://api.test/v1/campaigns/c1/status');
  });

  it('Given escrow fields, when updating campaign escrow, then a POST hits /escrow', async () => {
    const calls = mockFetch(() => okJson({}));

    await updateCampaignEscrow('tok', 'c1', { escrowStatus: 'funded' });

    expect(calls[0]!.init?.method).toBe('POST');
    expect(String(calls[0]!.url)).toBe('http://api.test/v1/campaigns/c1/escrow');
  });

  it('Given a 404 with a message, when a request fails, then a CampaignApiError carries the server message and status', async () => {
    mockFetch(() => failJson({ message: 'No existe' }, 404));

    await expect(getCampaign('nope')).rejects.toMatchObject({ message: 'No existe', status: 404 });
    await expect(getCampaign('nope')).rejects.toThrowError(CampaignApiError);
  });

  it('Given an array message, when a request fails, then parts are joined with spaces', async () => {
    mockFetch(() => failJson({ message: ['a', 'b'] }, 400));

    await expect(getCampaign('x')).rejects.toMatchObject({ message: 'a b' });
  });

  it('Given a non-JSON error body, when a request fails, then the generic status message is used', async () => {
    mockFetch(() => new Response('oops', { status: 500 }));

    await expect(getCampaign('x')).rejects.toMatchObject({
      message: 'La API respondió 500',
      status: 500,
    });
  });

  it('Given a 204, when a request succeeds, then undefined is resolved', async () => {
    mockFetch(() => new Response(null, { status: 204 }));

    await expect(getCampaign('gone')).resolves.toBeUndefined();
  });
});
