import {
  assertCustodyAllowsDisbursement,
  buildTransparencyMetrics,
  canTransitionDisbursement,
  remainingCustodyAfter,
} from "../src/transparency.js";

describe("canTransitionDisbursement", () => {
  it("Given valid transitions, When checking, Then it returns true", () => {
    expect(canTransitionDisbursement("requested", "in_review")).toBe(true);
    expect(canTransitionDisbursement("in_review", "approved")).toBe(true);
    expect(canTransitionDisbursement("approved", "submitted")).toBe(true);
    expect(canTransitionDisbursement("submitted", "confirmed")).toBe(true);
    expect(canTransitionDisbursement("failed", "submitted")).toBe(true);
  });

  it("Given invalid transitions, When checking, Then it returns false", () => {
    expect(canTransitionDisbursement("confirmed", "submitted")).toBe(false);
    expect(canTransitionDisbursement("rejected", "approved")).toBe(false);
    expect(canTransitionDisbursement("requested", "confirmed")).toBe(false);
  });
});

describe("buildTransparencyMetrics", () => {
  it("Given confirmed flows, When computing, Then custody is raised minus disbursed and refunded", () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: "100",
      disbursedConfirmed: "30",
      refundedConfirmed: "10",
      goalAmount: "200",
    });
    expect(metrics.raisedConfirmed).toBe("100");
    expect(metrics.inCustody).toBe("60");
    expect(metrics.disbursedConfirmed).toBe("30");
    expect(metrics.refundedConfirmed).toBe("10");
    expect(metrics.assetCode).toBe("USDC");
    expect(metrics.network).toBe("testnet");
  });

  it("Given impact counts, When computing, Then they are carried into the metrics", () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: "100",
      disbursedConfirmed: "30",
      refundedConfirmed: "10",
      goalAmount: "200",
      impact: {
        disbursementsConfirmed: 4,
        suppliersPaid: 3,
        evidencesApproved: 7,
      },
    });
    expect(metrics.impact).toEqual({
      disbursementsConfirmed: 4,
      suppliersPaid: 3,
      evidencesApproved: 7,
    });
  });

  it("Given no impact counts, When computing, Then they default to zero", () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: "100",
      disbursedConfirmed: "30",
      refundedConfirmed: "10",
      goalAmount: "200",
    });
    expect(metrics.impact).toEqual({
      disbursementsConfirmed: 0,
      suppliersPaid: 0,
      evidencesApproved: 0,
    });
  });

  it("Given disbursements exceeding raised funds, When computing, Then custody is floored at zero", () => {
    const metrics = buildTransparencyMetrics({
      raisedConfirmed: "50",
      disbursedConfirmed: "70",
      refundedConfirmed: "0",
      goalAmount: "100",
    });
    expect(metrics.inCustody).toBe("0");
  });
});

describe("assertCustodyAllowsDisbursement", () => {
  it("Given an amount within custody, When asserting, Then it does not throw", () => {
    expect(() =>
      assertCustodyAllowsDisbursement("100", "30", "0", "50"),
    ).not.toThrow();
  });

  it("Given an amount above custody, When asserting, Then it throws", () => {
    expect(() =>
      assertCustodyAllowsDisbursement("100", "30", "10", "100"),
    ).toThrow("El monto supera los fondos en custodia");
  });
});

describe("remainingCustodyAfter", () => {
  it("Given confirmed flows, When computing, Then it returns the remaining custody", () => {
    expect(remainingCustodyAfter("100", "30", "10")).toBe("60");
  });
});
