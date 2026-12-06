import {
  address,
  amount,
  deployPayload,
  fundPayload,
  USDC_ISSUER,
} from "../src/trustless-work.js";

/** Build a 56-character Stellar public key (prefix + 55 base32 chars). */
const gaddr = (ch: string) => `G${ch.repeat(55)}`;
/** Build a 56-character Stellar contract address. */
const caddr = (ch: string) => `C${ch.repeat(55)}`;

describe("address", () => {
  it("Given a valid G address, When validating, Then it returns it", () => {
    const value = gaddr("A");
    expect(address(value)).toBe(value);
  });

  it("Given a valid C address, When validating with C prefix, Then it returns it", () => {
    const value = caddr("B");
    expect(address(value, "C")).toBe(value);
  });

  it("Given an invalid value, When validating, Then it throws", () => {
    expect(() => address(123)).toThrow("Se requiere una dirección Stellar");
    expect(() => address("G-short")).toThrow("Se requiere una dirección Stellar");
    expect(() => address(gaddr("a"))).toThrow("Se requiere una dirección Stellar"); // lowercase not in base32
    expect(() => address(caddr("A"))).toThrow("Se requiere una dirección Stellar"); // C prefix with G default
  });
});

describe("amount", () => {
  it("Given a valid decimal, When validating, Then it returns the number", () => {
    expect(amount("1.5")).toBe(1.5);
    expect(amount("0.5")).toBe(0.5);
    expect(amount("1.0000001")).toBe(1.0000001);
  });

  it("Given a non-positive amount, When validating, Then it throws", () => {
    expect(() => amount("0")).toThrow("fuera del rango seguro");
    expect(() => amount("0.0000000")).toThrow("fuera del rango seguro");
  });

  it("Given too many decimals, When validating, Then it throws", () => {
    expect(() => amount("1.12345678")).toThrow(
      "El monto debe ser un decimal positivo",
    );
  });

  it("Given malformed input, When validating, Then it throws", () => {
    expect(() => amount("-1")).toThrow("El monto debe ser un decimal positivo");
    expect(() => amount("abc")).toThrow("El monto debe ser un decimal positivo");
    expect(() => amount(1.5)).toThrow("El monto debe ser un decimal positivo");
  });

  it("Given an amount beyond the safe integer range, When validating, Then it throws", () => {
    expect(() => amount("99999999999999999999")).toThrow(
      "fuera del rango seguro",
    );
  });
});

describe("deployPayload", () => {
  const baseInput = {
    campaignId: "camp-123",
    title: "Entrega de agua",
    description: "Aguas para la comunidad tras la emergencia.",
    amount: "500",
    signer: gaddr("A"),
    admin: gaddr("B"),
    approver: gaddr("C"),
    releaseSigner: gaddr("D"),
    disputeResolver: gaddr("E"),
    platform: gaddr("F"),
  };

  it("Given a valid input, When building the payload, Then it returns the Trustless Work deployment", () => {
    const payload = deployPayload(baseInput);
    expect(payload.engagementId).toBe("camp-123");
    expect(payload.amount).toBe(500);
    expect(payload.platformFee).toBe(0);
    expect(payload.roles.admin).toBe(baseInput.admin);
    expect(payload.roles.serviceProviders).toEqual([baseInput.signer]);
    expect(payload.roles.receiver).toBe(baseInput.signer);
    expect(payload.roles.approvers).toEqual([baseInput.approver]);
    expect(payload.roles.releaseSigners).toEqual([baseInput.releaseSigner]);
    expect(payload.roles.disputeResolvers).toEqual([baseInput.disputeResolver]);
    expect(payload.roles.platform).toBe(baseInput.platform);
    expect(payload.trustline).toEqual({ symbol: "USDC", address: USDC_ISSUER });
    expect(payload.milestones).toHaveLength(1);
  });

  it("Given an admin equal to the signer, When building the payload, Then it throws", () => {
    expect(() =>
      deployPayload({ ...baseInput, admin: baseInput.signer }),
    ).toThrow("El administrador debe tener una billetera diferente");
  });

  it("Given a disputeResolver equal to the signer, When building the payload, Then it throws", () => {
    expect(() =>
      deployPayload({ ...baseInput, disputeResolver: baseInput.signer }),
    ).toThrow("El responsable de disputas debe ser independiente");
  });

  it("Given a signer equal to the approver, When building the payload, Then it throws", () => {
    expect(() =>
      deployPayload({ ...baseInput, approver: baseInput.signer }),
    ).toThrow("La organización beneficiaria no puede aprobar");
  });
});

describe("fundPayload", () => {
  it("Given a valid input, When building the payload, Then it returns contractId, signer and amount", () => {
    const payload = fundPayload({
      contractId: caddr("A"),
      signer: gaddr("B"),
      amount: "10",
    });
    expect(payload.contractId).toBe(caddr("A"));
    expect(payload.signer).toBe(gaddr("B"));
    expect(payload.amount).toBe(10);
  });

  it("Given a G-prefixed contractId, When building the payload, Then it throws", () => {
    expect(() =>
      fundPayload({ contractId: gaddr("A"), signer: gaddr("B"), amount: "1" }),
    ).toThrow("Se requiere una dirección Stellar C");
  });
});
