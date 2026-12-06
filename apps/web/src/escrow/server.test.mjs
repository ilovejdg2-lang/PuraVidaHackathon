import assert from 'node:assert/strict';
import test from 'node:test';
import { guard } from './guard.ts';

test('Given a public Testnet site, when donating to a campaign, then only a matching origin and API key pass', () => {
  const previousEnv = process.env.NODE_ENV;
  const previousKey = process.env.TRUSTLESS_WORK_API_KEY;
  try {
    process.env.NODE_ENV = 'production';
    process.env.TRUSTLESS_WORK_API_KEY = 'test-key';
    const request = new Request('https://example.org/api/escrow/fund', { headers: { origin: 'https://example.org' } });
    assert.equal(guard(request, 'campaign-donation'), undefined);
    assert.equal(guard(request, 'demo')?.status, 403);
    const crossOrigin = new Request('https://example.org/api/escrow/fund', { headers: { origin: 'https://evil.example' } });
    assert.equal(guard(crossOrigin, 'campaign-donation')?.status, 403);
    const missingOrigin = new Request('https://example.org/api/escrow/fund');
    assert.equal(guard(missingOrigin, 'campaign-donation')?.status, 403);
    delete process.env.TRUSTLESS_WORK_API_KEY;
    assert.equal(guard(request, 'campaign-donation')?.status, 503);
  } finally {
    if (previousEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnv;
    if (previousKey === undefined) delete process.env.TRUSTLESS_WORK_API_KEY;
    else process.env.TRUSTLESS_WORK_API_KEY = previousKey;
  }
});
