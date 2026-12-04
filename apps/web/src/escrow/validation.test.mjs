import assert from "node:assert/strict";
import test from "node:test";
import { amount, deployPayload, fundPayload, USDC_ISSUER } from "./validation.ts";

const g = (char) => `G${char.repeat(55)}`;
const c = `C${"A".repeat(55)}`;
const input = {
  campaignId: "campaign-42", title: "Emergency response", description: "Supplies",
  amount: "100.50", signer: g("A"), admin: g("B"), approver: g("C"),
  releaseSigner: g("D"), disputeResolver: g("E"), platform: g("F"),
};

test("Given independent roles, when an org creates a campaign, then its escrow is single-release USDC", () => {
  const payload = deployPayload(input);
  assert.equal(payload.engagementId, "campaign-42");
  assert.equal(payload.amount, 100.5);
  assert.equal(payload.platformFee, 0);
  assert.deepEqual(payload.roles.serviceProviders, [input.signer]);
  assert.deepEqual(payload.roles.approvers, [input.approver]);
  assert.equal(payload.roles.receiver, input.signer);
  assert.equal(payload.milestones[0].approvalsTarget, 1);
  assert.equal(payload.trustline.address, USDC_ISSUER);
});

test("Given multiple donors, when preparing deposits, then each wallet is the signer", () => {
  assert.deepEqual(fundPayload({ contractId: c, signer: g("G"), amount: "2.75" }),
    { contractId: c, signer: g("G"), amount: 2.75 });
  assert.equal(fundPayload({ contractId: c, signer: g("H"), amount: "1" }).signer, g("H"));
});

test("Given unsafe or imprecise amounts, when validating, then no transaction is built", () => {
  assert.equal(amount("0.0000003"), 0.0000003);
  for (const value of ["0", "-1", "1.00000001", "NaN", "1e3", "01", "9007199254740992"]) {
    assert.throws(() => amount(value));
  }
});

test("Given a beneficiary controlling approval or release, when deploying, then reject", () => {
  assert.throws(() => deployPayload({ ...input, approver: input.signer }));
  assert.throws(() => deployPayload({ ...input, releaseSigner: input.signer }));
  assert.throws(() => deployPayload({ ...input, admin: input.signer }));
  assert.throws(() => deployPayload({ ...input, disputeResolver: input.approver }));
});

test("Given an invalid contract address, when funding, then reject", () => {
  assert.throws(() => fundPayload({ contractId: "not-a-contract", signer: g("G"), amount: "1" }));
});
