import { describe, expect, it } from 'vitest';
import { guard } from './guard';

describe('escrow guard', () => {
  it('Given a public Testnet site, when donating to a campaign, then only a matching origin and API key pass', () => {
    const previousEnv = process.env.NODE_ENV;
    const previousKey = process.env.TRUSTLESS_WORK_API_KEY;
    try {
      process.env.NODE_ENV = 'production';
      process.env.TRUSTLESS_WORK_API_KEY = 'test-key';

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

      delete process.env.TRUSTLESS_WORK_API_KEY;
      expect(guard(request, 'campaign-donation')?.status).toBe(503);
    } finally {
      if (previousEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousEnv;
      if (previousKey === undefined) delete process.env.TRUSTLESS_WORK_API_KEY;
      else process.env.TRUSTLESS_WORK_API_KEY = previousKey;
    }
  });
});
