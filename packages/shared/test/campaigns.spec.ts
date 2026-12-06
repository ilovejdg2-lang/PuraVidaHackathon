import {
  acceptsDonations,
  buildCampaignProgress,
  canTransitionCampaignStatus,
  donationBlockReason,
  escrowOperatorNextStep,
  isPublicCampaignStatus,
} from "../src/campaigns.js";

describe("canTransitionCampaignStatus", () => {
  it("Given valid transitions, When checking, Then it returns true", () => {
    expect(canTransitionCampaignStatus("draft", "active")).toBe(true);
    expect(canTransitionCampaignStatus("active", "paused")).toBe(true);
    expect(canTransitionCampaignStatus("paused", "active")).toBe(true);
    expect(canTransitionCampaignStatus("active", "closed")).toBe(true);
  });

  it("Given terminal states, When checking, Then no onward transition is allowed", () => {
    expect(canTransitionCampaignStatus("closed", "active")).toBe(false);
    expect(canTransitionCampaignStatus("cancelled", "active")).toBe(false);
  });
});

describe("isPublicCampaignStatus", () => {
  it("Given a public status, When checking, Then it returns true", () => {
    expect(isPublicCampaignStatus("active")).toBe(true);
    expect(isPublicCampaignStatus("paused")).toBe(true);
    expect(isPublicCampaignStatus("closed")).toBe(true);
  });

  it("Given a non-public status, When checking, Then it returns false", () => {
    expect(isPublicCampaignStatus("draft")).toBe(false);
    expect(isPublicCampaignStatus("cancelled")).toBe(false);
  });
});

describe("acceptsDonations", () => {
  it("Given active status with ready escrow, When checking, Then it accepts donations", () => {
    expect(acceptsDonations({ status: "active", escrowStatus: "ready" })).toBe(true);
  });

  it("Given any other combination, When checking, Then it rejects donations", () => {
    expect(acceptsDonations({ status: "draft", escrowStatus: "ready" })).toBe(false);
    expect(acceptsDonations({ status: "active", escrowStatus: "none" })).toBe(false);
    expect(acceptsDonations({ status: "active", escrowStatus: "preparing" })).toBe(false);
  });
});

describe("donationBlockReason", () => {
  it("Given a draft campaign, When checking, Then it reports unpublished", () => {
    expect(donationBlockReason({ status: "draft", escrowStatus: "none" })).toMatch(
      "no está publicada",
    );
  });

  it("Given an active campaign with ready escrow, When checking, Then it returns null", () => {
    expect(donationBlockReason({ status: "active", escrowStatus: "ready" })).toBeNull();
  });

  it("Given an active campaign ready escrow but unauthorized donations, When checking, Then it reports authorization", () => {
    expect(
      donationBlockReason({
        status: "active",
        escrowStatus: "ready",
        donationAuthorized: false,
      }),
    ).toMatch("autorizar el destino");
  });

  it("Given an active campaign with missing escrow, When checking, Then it reports escrow prep", () => {
    expect(donationBlockReason({ status: "active", escrowStatus: "none" })).toMatch(
      "Falta preparar el escrow",
    );
    expect(donationBlockReason({ status: "active", escrowStatus: "failed" })).toMatch(
      "falló",
    );
  });
});

describe("escrowOperatorNextStep", () => {
  it("Given a ready status, When checking, Then it returns null", () => {
    expect(escrowOperatorNextStep("ready")).toBeNull();
  });

  it("Given non-ready statuses, When checking, Then it returns actionable hints", () => {
    expect(escrowOperatorNextStep("none")).toMatch("Prepará el escrow");
    expect(escrowOperatorNextStep("preparing")).toMatch("Completá la firma");
    expect(escrowOperatorNextStep("failed")).toMatch("Reintentá");
  });
});

describe("buildCampaignProgress", () => {
  it("Given a partial raise, When building, Then progress reflects the share", () => {
    const progress = buildCampaignProgress("50", "100");
    expect(progress.remaining).toBe("50");
    expect(progress.percentLabel).toBe("50%");
    expect(progress.barPercent).toBe(50);
    expect(progress.goalReached).toBe(false);
    expect(progress.overfunded).toBe(false);
  });

  it("Given overfunding, When building, Then the bar caps at 100 while flags are set", () => {
    const progress = buildCampaignProgress("120", "100");
    expect(progress.goalReached).toBe(true);
    expect(progress.overfunded).toBe(true);
    expect(progress.barPercent).toBe(100);
    expect(progress.remaining).toBe("0");
  });
});
