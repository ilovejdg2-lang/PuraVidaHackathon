import {
  assertCustodyAllowsDisbursement,
  buildTransparencyMetrics,
  canTransitionDisbursement,
  formatMoney,
  parseMoney,
  safeExplorerTxUrl,
  stellarExplorerAccountUrl,
  stellarExplorerContractUrl,
  stellarExplorerTxUrl,
} from '@humanitarian-platform/shared';

describe('transparency metrics', () => {
  it('keeps historical raised when funds are disbursed', () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: '100',
      disbursedConfirmed: '40',
      refundedConfirmed: '0',
      goalAmount: '200',
    });
    expect(metrics.raisedConfirmed).toBe('100');
    expect(metrics.disbursedConfirmed).toBe('40');
    expect(metrics.inCustody).toBe('60');
    expect(metrics.progress.barPercent).toBe(50);
  });

  it('excludes overdrafting custody below zero', () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: '10',
      disbursedConfirmed: '12',
      refundedConfirmed: '0',
      goalAmount: '10',
    });
    expect(metrics.inCustody).toBe('0');
  });

  it('accounts refunds separately from disbursements', () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: '50',
      disbursedConfirmed: '10',
      refundedConfirmed: '5',
      goalAmount: '50',
    });
    expect(metrics.refundedConfirmed).toBe('5');
    expect(metrics.inCustody).toBe('35');
  });

  it('handles empty campaign', () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: '0',
      disbursedConfirmed: '0',
      refundedConfirmed: '0',
      goalAmount: '100',
    });
    expect(metrics.raisedConfirmed).toBe('0');
    expect(metrics.inCustody).toBe('0');
    expect(metrics.progress.percentLabel).toBe('0%');
  });

  it('sums several confirmed donations with decimal precision', () => {
    const a = parseMoney('10.1234567');
    const b = parseMoney('20.8765433');
    const raised = formatMoney(a + b);
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: raised,
      disbursedConfirmed: '0',
      refundedConfirmed: '0',
      goalAmount: '30',
    });
    expect(metrics.raisedConfirmed).toBe('31');
    expect(metrics.progress.overfunded).toBe(true);
  });

  it('allows overfunding without capping raised', () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: '150',
      disbursedConfirmed: '0',
      refundedConfirmed: '0',
      goalAmount: '100',
    });
    expect(metrics.raisedConfirmed).toBe('150');
    expect(metrics.progress.barPercent).toBe(100);
    expect(metrics.progress.overfunded).toBe(true);
  });

  it('rejects disbursement that exceeds custody', () => {
    expect(() =>
      assertCustodyAllowsDisbursement('20', '10', '0', '11'),
    ).toThrow();
  });
});

describe('disbursement transitions', () => {
  it('does not allow jumping from requested to confirmed', () => {
    expect(canTransitionDisbursement('requested', 'confirmed')).toBe(false);
    expect(canTransitionDisbursement('approved', 'submitted')).toBe(true);
    expect(canTransitionDisbursement('submitted', 'confirmed')).toBe(true);
  });

  it('keeps approval distinct from paid', () => {
    expect(canTransitionDisbursement('approved', 'confirmed')).toBe(false);
    expect(canTransitionDisbursement('in_review', 'approved')).toBe(true);
  });

  it('allows retry after failed submission', () => {
    expect(canTransitionDisbursement('failed', 'submitted')).toBe(true);
  });
});

describe('stellar explorer links', () => {
  it('builds testnet transaction urls only for valid hashes', () => {
    const hash = 'a'.repeat(64);
    expect(stellarExplorerTxUrl(hash, 'testnet')).toContain(
      '/explorer/testnet/tx/',
    );
    expect(safeExplorerTxUrl('not-a-hash')).toBeNull();
    expect(safeExplorerTxUrl(null)).toBeNull();
  });

  it('distinguishes accounts and contracts', () => {
    const account = `G${'A'.repeat(55)}`;
    const contract = `C${'A'.repeat(55)}`;
    expect(stellarExplorerAccountUrl(account)).toContain('/account/');
    expect(stellarExplorerContractUrl(contract)).toContain('/contract/');
    expect(() => stellarExplorerAccountUrl(contract)).toThrow();
  });
});
