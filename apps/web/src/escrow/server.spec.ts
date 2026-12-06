import { afterEach, describe, expect, it, vi } from 'vitest';
import { guard } from './guard';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('escrow guard', () => {
  it('Given a public Testnet site, when donating to a campaign, then only a matching origin and API key pass', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', 'test-key');

    const request = new Request('https://example.org/api/escrow/fund', {
      headers: { origin: 'https://example.org' },
    });
    expect(guard(request, 'campaign-donation')).toBeUndefined();
    expect(guard(request, 'demo')?.status).toBe(403);

    const crossOrigin = new Request('https://example.org/api/escrow/fund', {
      headers: { origin: 'https://evil.example' },
    });
    expect(guard(crossOrigin, 'campaign-donation')?.status).toBe(403);

    const missingOrigin = new Request('https://example.org/api/escrow/fund');
    expect(guard(missingOrigin, 'campaign-donation')?.status).toBe(403);

    // Missing API key (empty) ⇒ 503.
    vi.stubEnv('TRUSTLESS_WORK_API_KEY', '');
    expect(guard(request, 'campaign-donation')?.status).toBe(503);
  });
});
