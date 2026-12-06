import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import posthog from 'posthog-js';
import { analytics } from './analytics';

vi.mock('posthog-js', () => ({
  default: { capture: vi.fn() },
}));

describe('analytics helper', () => {
  const capture = vi.mocked(posthog.capture);

  beforeEach(() => {
    capture.mockClear();
    process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN = 'phc_test';
    // The helper guards on `typeof window === "undefined"` (SSR safety); the
    // test environment has no DOM, so simulate a browser-like global.
    (globalThis as Record<string, unknown>).window = {};
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
    delete (globalThis as Record<string, unknown>).window;
  });

  it('Given a project token, when capturing a conversion event, then it calls posthog.capture with the snake_case name', () => {
    analytics.campaignDetailView({ campaignId: 'c1' });

    expect(capture).toHaveBeenCalledWith('campaign_detail_view', { campaignId: 'c1' });
  });

  it('Given a project token, when a wallet is rejected, then it emits wallet_reject', () => {
    analytics.walletReject();

    expect(capture).toHaveBeenCalledWith('wallet_reject', undefined);
  });

  it('Given no project token, when capturing, then it is a no-op and never touches posthog', () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

    analytics.donationSuccess({ campaignId: 'c1', amount: '10' });

    expect(capture).not.toHaveBeenCalled();
  });
});
