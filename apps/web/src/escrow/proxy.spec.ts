import { afterEach, describe, expect, it } from 'vitest';
import { forward } from './proxy';
import { guard } from './guard';

const originalFetch = globalThis.fetch;

type FetchCall = { url: string | URL; init?: RequestInit };

afterEach(() => {
  globalThis.fetch = originalFetch;
});

// Replace global fetch and record every call; the fixture decides the upstream
// response. This is the seam the proxy depends on (no network).
function mockFetch(handler: () => Response): FetchCall[] {
  const calls: FetchCall[] = [];
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url, init });
    return handler();
  }) as unknown as typeof fetch;
  return calls;
}

describe('escrow proxy forward', () => {
  it('Given a POST to the proxy, when forwarded, then it hits the /v1 base and mirrors upstream JSON + status', async () => {
    const calls = mockFetch(() => new Response(JSON.stringify({ ok: true }), { status: 201 }));
    const request = new Request('https://example.org/api/escrow/fund');

    const response = await forward(request, 'escrow/fund', '{"amount":"10"}');

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    const { url, init } = calls[0]!;
    expect(String(url)).toBe('http://localhost:3001/v1/escrow/fund');
    expect(init?.method).toBe('POST');
    expect(init?.cache).toBe('no-store');
    expect(init?.body).toBe('{"amount":"10"}');
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('Given a request with credentials, when forwarded, then authorization and idempotency-key pass through', async () => {
    const calls = mockFetch(() => new Response('{}', { status: 200 }));
    const request = new Request('https://example.org/api/escrow/fund', {
      headers: { authorization: 'Bearer secret', 'idempotency-key': 'abc-123' },
    });

    await forward(request, 'escrow/fund', '{}');

    const headers = calls[0]!.init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer secret');
    expect(headers['Idempotency-Key']).toBe('abc-123');
  });

  it('Given no explicit body, when forwarded, then the request body is read', async () => {
    const calls = mockFetch(() => new Response('{}', { status: 200 }));
    const request = new Request('https://example.org/api/escrow/fund', {
      method: 'POST',
      body: '{"a":1}',
    });

    await forward(request, 'escrow/fund');

    expect(calls[0]!.init?.body).toBe('{"a":1}');
  });

  it('Given a non-JSON upstream body, when forwarded, then null data is returned with the upstream status', async () => {
    const calls = mockFetch(() => new Response('not json', { status: 502 }));

    const response = await forward(
      new Request('https://example.org/api/escrow/fund'),
      'escrow/fund',
      '{}',
    );

    expect(response.status).toBe(502);
    expect(await response.json()).toBeNull();
    expect(calls).toHaveLength(1);
  });
});

describe('escrow guard demo flow', () => {
  it('Given development environment, when guarding the demo flow, then it is allowed with a matching origin and key', () => {
    const previousEnv = process.env.NODE_ENV;
    const previousKey = process.env.TRUSTLESS_WORK_API_KEY;
    try {
      process.env.NODE_ENV = 'development';
      process.env.TRUSTLESS_WORK_API_KEY = 'test-key';
      const request = new Request('https://example.org/api/escrow/demo', {
        headers: { origin: 'https://example.org' },
      });
      expect(guard(request, 'demo')).toBeUndefined();
    } finally {
      if (previousEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousEnv;
      if (previousKey === undefined) delete process.env.TRUSTLESS_WORK_API_KEY;
      else process.env.TRUSTLESS_WORK_API_KEY = previousKey;
    }
  });
});
