import {
  addMoney,
  assertPositiveMoney,
  formatMoney,
  maxMoney,
  minMoney,
  moneyCmp,
  parseMoney,
  progressBasisPoints,
  progressPercentLabel,
  remainingToGoal,
  subMoney,
} from "../src/money.js";

describe("parseMoney", () => {
  it("Given a whole number, When parsing, Then it is scaled by 1e7", () => {
    expect(parseMoney("1")).toBe(10_000_000n);
    expect(parseMoney("0")).toBe(0n);
  });

  it("Given decimals, When parsing, Then they are right-padded to scale 7", () => {
    expect(parseMoney("1.5")).toBe(15_000_000n);
    expect(parseMoney("0.0000001")).toBe(1n);
    expect(parseMoney("1.234567")).toBe(12_345_670n);
  });

  it("Given a value with whitespace, When parsing, Then it is trimmed", () => {
    expect(parseMoney("  2.50  ")).toBe(25_000_000n);
  });

  it("Given more than 7 decimals, When parsing, Then it throws", () => {
    expect(() => parseMoney("1.00000001")).toThrow("Demasiados decimales");
  });

  it("Given a non-numeric or malformed value, When parsing, Then it throws", () => {
    expect(() => parseMoney("abc")).toThrow("Monto inválido");
    expect(() => parseMoney("1.2.3")).toThrow("Monto inválido");
    expect(() => parseMoney("1.")).toThrow("Monto inválido");
    expect(() => parseMoney("-1")).toThrow("Monto inválido");
    expect(() => parseMoney("")).toThrow("Monto inválido");
  });
});

describe("formatMoney", () => {
  it("Given integer units, When formatting, Then trailing decimals are removed", () => {
    expect(formatMoney(0n)).toBe("0");
    expect(formatMoney(10_000_000n)).toBe("1");
  });

  it("Given fractional units, When formatting, Then trailing zeros are trimmed", () => {
    expect(formatMoney(15_000_000n)).toBe("1.5");
    expect(formatMoney(1n)).toBe("0.0000001");
    expect(formatMoney(12_345_670n)).toBe("1.234567");
  });

  it("Given negative units, When formatting, Then a minus sign is kept", () => {
    expect(formatMoney(-10_000_000n)).toBe("-1");
    expect(formatMoney(-15_000_000n)).toBe("-1.5");
  });
});

describe("money arithmetic helpers", () => {
  it("Given a zero amount, When asserting positive, Then it throws", () => {
    expect(() => assertPositiveMoney("0")).toThrow("La meta debe ser mayor que cero");
  });

  it("Given a positive amount, When asserting positive, Then it normalizes", () => {
    expect(assertPositiveMoney("5.50")).toBe("5.5");
  });

  it("addMoney sums two fixed-scale values", () => {
    expect(addMoney("1.5", "0.5")).toBe("2");
    expect(addMoney("0.0000001", "0.0000001")).toBe("0.0000002");
  });

  it("subMoney subtracts two fixed-scale values", () => {
    expect(subMoney("2", "0.5")).toBe("1.5");
    expect(subMoney("1", "2")).toBe("-1");
  });

  it("maxMoney/minMoney return the larger/smaller value", () => {
    expect(maxMoney("1.5", "1.25")).toBe("1.5");
    expect(minMoney("1.5", "1.25")).toBe("1.25");
  });

  it("moneyCmp compares order", () => {
    expect(moneyCmp("1.5", "1.5")).toBe(0);
    expect(moneyCmp("2", "1")).toBe(1);
    expect(moneyCmp("1", "2")).toBe(-1);
  });
});

describe("progress helpers", () => {
  it("Given a partial raise, When computing basis points, Then it reflects the share", () => {
    expect(progressBasisPoints("50", "100")).toBe(5000);
  });

  it("Given overfunding, When computing basis points, Then it caps at 10000", () => {
    expect(progressBasisPoints("120", "100")).toBe(10000);
  });

  it("Given zero goal or raise, When computing basis points, Then it returns 0", () => {
    expect(progressBasisPoints("50", "0")).toBe(0);
    expect(progressBasisPoints("0", "100")).toBe(0);
  });

  it("Given basis points, When labeling percent, Then it formats whole or fractional percent", () => {
    expect(progressPercentLabel("50", "100")).toBe("50%");
    expect(progressPercentLabel("50.50", "100")).toBe("50.50%");
  });

  it("remainingToGoal returns the gap or zero when overfunded", () => {
    expect(remainingToGoal("40", "100")).toBe("60");
    expect(remainingToGoal("120", "100")).toBe("0");
  });
});
