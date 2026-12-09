import { afterEach, describe, expect, it, vi } from 'vitest';
import { guardMutation } from './middleware';
import { resetRateLimits } from './rate-limit';

const baseHeaders = {
  origin: 'https://example.org',
  'content-type': 'application/json',
};

function makeRequest(headers: Record<string, string> = baseHeaders): Request {
  return new Request('https://example.org/api/escrow/fund', {
    method: 'POST',
    headers,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  resetRateLimits();
});

describe('guardMutation (composed middleware)', () => {
  it('Given a same-origin JSON POST under the limit, when guarded, then it proceeds (undefined)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('PROXY_RATE_LIMIT', '10');

    expect(guardMutation(makeRequest(), { flow: 'campaign-donation' })).toBeUndefined();
  });

  it('Given a cross-origin request, when guarded, then it rejects with 403', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('PROXY_RATE_LIMIT', '10');

    const response = guardMutation(makeRequest({ ...baseHeaders, origin: 'https://evil.example' }), {
      flow: 'campaign-donation',
    });
    expect(response?.status).toBe(403);
  });

  it('Given a missing origin, when guarded, then it rejects with 403', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('PROXY_RATE_LIMIT', '10');

    const { origin: _origin, ...noOrigin } = baseHeaders;
    void _origin;
    const response = guardMutation(makeRequest(noOrigin), { flow: 'campaign-donation' });
    expect(response?.status).toBe(403);
  });

  it('Given a non-JSON content type on a mutation, when guarded, then it rejects with 415', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('PROXY_RATE_LIMIT', '10');

    const response = guardMutation(makeRequest({ ...baseHeaders, 'content-type': 'text/plain' }), {
      flow: 'campaign-donation',
    });
    expect(response?.status).toBe(415);

    const missingType = guardMutation(makeRequest({ origin: baseHeaders.origin }), {
      flow: 'campaign-donation',
    });
    expect(missingType?.status).toBe(415);
  });

  it('Given repeated requests over the configured limit, when guarded, then later ones reject with 429', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('PROXY_RATE_LIMIT', '2');
    vi.stubEnv('PROXY_RATE_LIMIT_WINDOW_MS', '60000');

    expect(guardMutation(makeRequest(), { flow: 'campaign-donation' })).toBeUndefined();
    expect(guardMutation(makeRequest(), { flow: 'campaign-donation' })).toBeUndefined();
    expect(guardMutation(makeRequest(), { flow: 'campaign-donation' })?.status).toBe(429);
  });

  it('Given a separate client IP, when guarded, then its bucket is isolated', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('PROXY_RATE_LIMIT', '1');

    const a = makeRequest({ ...baseHeaders, 'x-forwarded-for': '1.1.1.1' });
    const b = makeRequest({ ...baseHeaders, 'x-forwarded-for': '2.2.2.2' });

    expect(guardMutation(a, { flow: 'campaign-donation' })).toBeUndefined();
    expect(guardMutation(a, { flow: 'campaign-donation' })?.status).toBe(429);
    expect(guardMutation(b, { flow: 'campaign-donation' })).toBeUndefined();
  });

  it('Given the public web origin rewritten onto the proxy, when guarded, then WEB_ORIGIN is accepted', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');
    vi.stubEnv('WEB_ORIGIN', 'http://localhost:3000');
    vi.stubEnv('PROXY_RATE_LIMIT', '10');

    const request = new Request('http://localhost:3010/api/escrow/fund', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' },
    });
    expect(guardMutation(request, { flow: 'campaign-donation' })).toBeUndefined();
  });

  it('Given a missing API key, when guarded, then it rejects with 503 (guard behavior preserved)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', '');
    vi.stubEnv('PROXY_RATE_LIMIT', '10');

    const response = guardMutation(makeRequest(), { flow: 'campaign-donation' });
    expect(response?.status).toBe(503);
  });
});
