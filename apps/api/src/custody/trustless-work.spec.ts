import { describe, expect, it } from 'vitest';
import { trustlessErrorMessage } from './trustless-work.js';

describe('trustlessErrorMessage', () => {
  it('Given AUTH_INVALID_CREDENTIAL, when mapped, then it names the key failure without the secret', () => {
    expect(
      trustlessErrorMessage({
        code: 'AUTH_INVALID_CREDENTIAL',
        detail: 'Invalid API key',
        title: 'Unauthorized',
      }),
    ).toBe('Trustless Work rechazó la clave de API (AUTH_INVALID_CREDENTIAL).');
  });

  it('Given a short upstream detail, when mapped, then the detail is shown', () => {
    expect(trustlessErrorMessage({ detail: 'engagementId is required' })).toBe(
      'engagementId is required',
    );
  });

  it('Given an empty body, when mapped, then it stays generic', () => {
    expect(trustlessErrorMessage(null)).toBe('Trustless Work rechazó la operación');
  });
});
