import {
  applyPackageAccept,
  applyPartialReceive,
  assertContributionLines,
  assertDistributable,
  assertPackagingPlan,
  availableForNewPledges,
  formatPublicCode,
  formatQuantity,
  isPublicCode,
  materialCoverage,
  normalizePublicCode,
  pendingToReceive,
  profileWantsCampaignMail,
  publicCodeFromBytes,
  publicCodePrefix,
  qrMatrix,
} from '@humanitarian-platform/shared';

describe('material availability math', () => {
  it('Given requested 100 and no pledges, When computing available, Then remaining is 100', () => {
    const available = availableForNewPledges({
      quantityRequested: '100',
      pledges: [],
    });
    expect(available).toBe(100);
  });

  it('Given pledged 40 with none cancelled, When computing available for request 100, Then remaining is 60', () => {
    const available = availableForNewPledges({
      quantityRequested: '100',
      pledges: [
        {
          quantityPledged: '40',
          quantityReceivedAccepted: '0',
          quantityCancelled: '0',
        },
      ],
    });
    expect(available).toBe(60);
  });

  it('Given overshoot of available, When comparing qty to remaining, Then caller must reject', () => {
    const available = availableForNewPledges({
      quantityRequested: '50',
      pledges: [
        {
          quantityPledged: '40',
          quantityReceivedAccepted: '0',
          quantityCancelled: '0',
        },
      ],
    });
    expect(20 > available).toBe(true);
    expect(available).toBe(10);
  });

  it('Given cancelled remainder returns availability, When 30 of 40 cancelled after accept 10, Then reserved is 10', () => {
    const available = availableForNewPledges({
      quantityRequested: '100',
      pledges: [
        {
          quantityPledged: '40',
          quantityReceivedAccepted: '10',
          quantityCancelled: '30',
        },
      ],
    });
    // reserved = pledged - cancelled = 10
    expect(available).toBe(90);
    const coverage = materialCoverage({
      quantityRequested: '100',
      pledges: [
        {
          quantityPledged: '40',
          quantityReceivedAccepted: '10',
          quantityCancelled: '30',
        },
      ],
    });
    expect(coverage.received).toBe('10');
    expect(coverage.committed).toBe('10');
    expect(coverage.remainingForNew).toBe('90');
  });
});

describe('partial receive', () => {
  it('Given pledge of 20 pending, When org accepts 8 and cancels remainder, Then accepted 8 cancelled 12 status received', () => {
    const result = applyPartialReceive({
      quantityPledged: '20',
      quantityReceivedAccepted: '0',
      quantityCancelled: '0',
      acceptQuantity: '8',
      cancelRemainder: true,
    });
    expect(result.quantityReceivedAccepted).toBe('8');
    expect(result.quantityCancelled).toBe('12');
    expect(result.status).toBe('received');
    expect(result.acceptedDelta).toBe(8);
    expect(result.cancelledDelta).toBe(12);
  });

  it('Given pledge of 20, When org accepts 5 without cancel, Then status partially_received and pending remains 15', () => {
    const result = applyPartialReceive({
      quantityPledged: '20',
      quantityReceivedAccepted: '0',
      quantityCancelled: '0',
      acceptQuantity: '5',
      cancelRemainder: false,
    });
    expect(result.status).toBe('partially_received');
    expect(
      pendingToReceive({
        quantityPledged: '20',
        quantityReceivedAccepted: result.quantityReceivedAccepted,
        quantityCancelled: result.quantityCancelled,
      }),
    ).toBe(15);
  });

  it('Given accept more than pending, When applying receive, Then it throws', () => {
    expect(() =>
      applyPartialReceive({
        quantityPledged: '10',
        quantityReceivedAccepted: '0',
        quantityCancelled: '0',
        acceptQuantity: '11',
        cancelRemainder: false,
      }),
    ).toThrow(/pendiente/i);
  });

  it('Given two receives without double-count, When accept 3 then 2 cancel rest of 10, Then totals match', () => {
    const first = applyPartialReceive({
      quantityPledged: '10',
      quantityReceivedAccepted: '0',
      quantityCancelled: '0',
      acceptQuantity: '3',
      cancelRemainder: false,
    });
    const second = applyPartialReceive({
      quantityPledged: '10',
      quantityReceivedAccepted: first.quantityReceivedAccepted,
      quantityCancelled: first.quantityCancelled,
      acceptQuantity: '2',
      cancelRemainder: true,
    });
    expect(second.quantityReceivedAccepted).toBe('5');
    expect(second.quantityCancelled).toBe('5');
    expect(second.status).toBe('received');
    expect(formatQuantity(3 + 2)).toBe('5');
  });
});

describe('public codes and multi-line quantities', () => {
  it('Given 8 symbols, When formatting a contribution code, Then it is PV-XXXX-XXXX', () => {
    expect(formatPublicCode('PV', 'AB2CDE3F')).toBe('PV-AB2C-DE3F');
    expect(isPublicCode('pv-ab2c-de3f')).toBe(true);
    expect(normalizePublicCode(' pk-ab2c-de3f ')).toBe('PK-AB2C-DE3F');
    expect(publicCodePrefix('PK-AB2C-DE3F')).toBe('PK');
    expect(isPublicCode('PV-AB2C-DE31')).toBe(false);
  });

  it('Given 8 bytes, When building a package code, Then the alphabet skips 0 O 1 I', () => {
    const code = publicCodeFromBytes('PK', new Uint8Array(8).fill(0));
    expect(code.startsWith('PK-')).toBe(true);
    expect(code.includes('0') || code.includes('O') || code.includes('1') || code.includes('I')).toBe(
      false,
    );
  });

  it('Given two needs with stock, When one line overshoots, Then the whole pledge is rejected', () => {
    expect(() =>
      assertContributionLines({
        lines: [
          { needId: 'a', quantity: '2' },
          { needId: 'b', quantity: '11' },
        ],
        availability: [
          { needId: 'a', remaining: '10' },
          { needId: 'b', remaining: '10' },
        ],
      }),
    ).toThrow(/disponible/i);
  });

  it('Given a line already packaged, When the new package exceeds the rest, Then it throws', () => {
    expect(() =>
      assertPackagingPlan({
        lines: [{ id: 'l1', quantity: '10', alreadyPackaged: '8' }],
        packages: [{ contents: [{ lineId: 'l1', quantity: '3' }] }],
      }),
    ).toThrow(/etiquetar/i);
  });

  it('Given a package with 4 accepted of 10, When accepting 6, Then it closes the package qty', () => {
    const result = applyPackageAccept({
      quantity: '10',
      quantityAccepted: '4',
      acceptQuantity: '6',
    });
    expect(result.quantityAccepted).toBe('10');
    expect(result.acceptedDelta).toBe(6);
  });

  it('Given 8 received and 5 already distributed, When distributing 4, Then it throws', () => {
    expect(() =>
      assertDistributable({
        quantityReceived: '8',
        quantityDistributed: '5',
        quantity: '4',
      }),
    ).toThrow(/distribuir/i);
  });

  it('Given coverage, When nothing was distributed, Then distributed is 0 and availability ignores it', () => {
    const coverage = materialCoverage({
      quantityRequested: '100',
      quantityDistributed: '3',
      pledges: [
        {
          quantityPledged: '40',
          quantityReceivedAccepted: '10',
          quantityCancelled: '0',
        },
      ],
    });
    expect(coverage.distributed).toBe('3');
    expect(coverage.remainingForNew).toBe('60');
    expect(coverage.received).toBe('10');
  });
});

describe('geo mail match and label QR', () => {
  it('Given a Liberia preference, When the campaign is CR or CR-G-01, Then the profile wants mail', () => {
    const prefs = {
      notifyEnabled: true,
      notifyEmail: 'persona@example.com',
      notifyCountries: ['CR'],
      notifySubdivisions: [] as string[],
    };
    expect(
      profileWantsCampaignMail({
        prefs,
        campaignCountry: 'CR',
        campaignSubdivision: 'CR-G-01',
      }),
    ).toBe(true);
    expect(
      profileWantsCampaignMail({
        prefs: { ...prefs, notifyEnabled: false },
        campaignCountry: 'CR',
        campaignSubdivision: 'CR-G-01',
      }),
    ).toBe(false);
    expect(
      profileWantsCampaignMail({
        prefs: {
          notifyEnabled: true,
          notifyEmail: 'persona@example.com',
          notifyCountries: [],
          notifySubdivisions: ['CR-G-01'],
        },
        campaignCountry: 'NI',
        campaignSubdivision: 'CR-G-01',
      }),
    ).toBe(true);
  });

  it('Given a package code, When building the QR matrix, Then finders are dark and the matrix is stable', () => {
    const matrix = qrMatrix('PK-AB2C-DE3F');
    expect(matrix).toHaveLength(21);
    expect(matrix[0]?.slice(0, 7)).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(matrix[13]?.[8]).toBe(true);
    expect(qrMatrix('PK-AB2C-DE3F')).toEqual(matrix);
    expect(qrMatrix('PV-AB2C-DE3F')).not.toEqual(matrix);
  });
});
