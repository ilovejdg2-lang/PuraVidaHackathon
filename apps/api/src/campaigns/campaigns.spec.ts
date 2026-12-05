import {
  acceptsDonations,
  assertPositiveMoney,
  buildCampaignProgress,
  campaignAllowsDonorCountry,
  canTransitionCampaignStatus,
  donationBlockReason,
  formatMoney,
  isContactComplete,
  isLatamCountryCode,
  parseMoney,
  progressBasisPoints,
} from '@humanitarian-platform/shared';
import { permits } from '../identity/policy.js';
import { createCampaignBody, listQuery, updateCampaignBody } from './validation.js';

describe('campaign money and progress', () => {
  it('rejects floating invalid and non-positive goals', () => {
    expect(() => assertPositiveMoney('0')).toThrow();
    expect(() => assertPositiveMoney('-1')).toThrow();
    expect(() => assertPositiveMoney('1.12345678')).toThrow();
    expect(assertPositiveMoney('10.5')).toBe('10.5');
  });

  it('computes progress with fixed scale and caps the bar at 100%', () => {
    const progress = buildCampaignProgress('150', '100');
    expect(progress.raisedConfirmed).toBe('150');
    expect(progress.remaining).toBe('0');
    expect(progress.barPercent).toBe(100);
    expect(progress.overfunded).toBe(true);
    expect(progressBasisPoints('25', '100')).toBe(2500);
  });

  it('does not use IEEE float for addition of USDC amounts', () => {
    const total = formatMoney(parseMoney('0.1') + parseMoney('0.2'));
    expect(total).toBe('0.3');
  });
});

describe('campaign status rules', () => {
  it('allows only documented transitions', () => {
    expect(canTransitionCampaignStatus('draft', 'active')).toBe(true);
    expect(canTransitionCampaignStatus('active', 'paused')).toBe(true);
    expect(canTransitionCampaignStatus('closed', 'active')).toBe(false);
    expect(canTransitionCampaignStatus('cancelled', 'draft')).toBe(false);
  });

  it('separates publication from escrow readiness for donations', () => {
    expect(
      acceptsDonations({ status: 'active', escrowStatus: 'ready' }),
    ).toBe(true);
    expect(
      acceptsDonations({ status: 'active', escrowStatus: 'none' }),
    ).toBe(false);
    expect(
      donationBlockReason({ status: 'active', escrowStatus: 'preparing' }),
    ).toMatch(/preparando/i);
    expect(
      donationBlockReason({ status: 'active', escrowStatus: 'failed' }),
    ).toMatch(/falló/i);
    expect(
      donationBlockReason({
        status: 'active',
        escrowStatus: 'ready',
        donationAuthorized: false,
      }),
    ).toMatch(/autorizar/i);
    expect(
      donationBlockReason({ status: 'paused', escrowStatus: 'ready' }),
    ).toMatch(/pausada/i);
  });
});

describe('campaign authorization', () => {
  it('allows manageCampaign only for the responsible organization', () => {
    expect(
      permits(
        'manageCampaign',
        'user',
        'ong',
        'ngo',
        { responsibleOrg: 'ong' },
        false,
      ),
    ).toBe(true);
    expect(
      permits(
        'manageCampaign',
        'user',
        'otra',
        'ngo',
        { responsibleOrg: 'ong' },
        false,
      ),
    ).toBe(false);
    expect(
      permits(
        'manageCampaign',
        'user',
        'prov',
        'supplier',
        { responsibleOrg: 'prov' },
        false,
      ),
    ).toBe(false);
  });
});

describe('campaign validation', () => {
  const valid = {
    organizationId: '6bab3474-f600-4000-8000-000000000001',
    name: 'Emergencia Guanacaste',
    emergencyDescription: 'Inundaciones en comunidades costeras',
    fundPurpose: 'Kits de higiene y agua segura',
    beneficiaryDescription: 'Familias damnificadas',
    beneficiaryCount: 120,
    beneficiaryUnit: 'families' as const,
    location: 'Guanacaste',
    countryCode: 'CR' as const,
    subdivisionCode: 'CR-G-02',
    subdivisionLabel: 'Nicoya',
    helperCountries: ['CR', 'NI'] as const,
    helperSubdivisions: [
      { countryCode: 'CR' as const, code: 'CR-G-02', label: 'Nicoya' },
    ],
    latitude: 10.0162,
    longitude: -85.6515,
    goalAmount: '2500.5',
  };

  it('accepts a complete payload', () => {
    expect(createCampaignBody.parse(valid).name).toBe(valid.name);
  });

  it('rejects blank names and mismatched beneficiary fields', () => {
    expect(() =>
      createCampaignBody.parse({ ...valid, name: '   ' }),
    ).toThrow();
    expect(() =>
      createCampaignBody.parse({
        ...valid,
        beneficiaryCount: 10,
        beneficiaryUnit: null,
      }),
    ).toThrow();
  });

  it('rejects unknown fields on update', () => {
    expect(() =>
      updateCampaignBody.parse({ raisedConfirmed: '99' }),
    ).toThrow();
  });

  it('rejects non-LatAm country codes and accepts list filters', () => {
    expect(() =>
      createCampaignBody.parse({ ...valid, countryCode: 'US' }),
    ).toThrow();
    expect(listQuery.parse({ country: 'CR', donorCountry: 'MX' }).country).toBe(
      'CR',
    );
    expect(isLatamCountryCode('CR')).toBe(true);
    expect(campaignAllowsDonorCountry([], 'MX')).toBe(true);
    expect(campaignAllowsDonorCountry(['CR'], 'MX')).toBe(false);
    expect(
      isContactComplete({
        phone: '+50688887777',
        addressCity: 'Nicoya',
        countryCode: 'CR',
      }),
    ).toBe(true);
  });
});
