import { qrMatrix } from "../src/qr-label.js";

describe("qrMatrix", () => {
  it("Given a valid public label, When encoding, Then it returns a 21x21 matrix", () => {
    const matrix = qrMatrix("PV-AB2C-DE3F");
    expect(matrix).toHaveLength(21);
    for (const row of matrix) {
      expect(row).toHaveLength(21);
    }
  });

  it("Given lowercase input, When encoding, Then it is normalized to uppercase", () => {
    expect(qrMatrix("pv-ab2c-de3f")).toEqual(qrMatrix("PV-AB2C-DE3F"));
  });

  it("Given an empty or over-long input, When encoding, Then it throws", () => {
    expect(() => qrMatrix("")).toThrow("El texto de la etiqueta QR");
    expect(() => qrMatrix("X".repeat(26))).toThrow(
      "El texto de la etiqueta QR",
    );
  });

  it("Given characters outside the alphanumeric alphabet, When encoding, Then it throws", () => {
    expect(() => qrMatrix("PV-AB2C-DE3Ñ")).toThrow(
      "El código QR solo admite texto alfanumérico",
    );
  });

  it("Given any valid label, When encoding, Then the finder patterns are dark", () => {
    const matrix = qrMatrix("PV-AB2C-DE3F");
    // Top-left finder: border modules are dark.
    expect(matrix[0]![0]).toBe(true);
    expect(matrix[0]![6]).toBe(true);
    expect(matrix[6]![0]).toBe(true);
    expect(matrix[6]![6]).toBe(true);
    // Quiet-zone / data contrast: the core of the finder is also dark.
    expect(matrix[2]![2]).toBe(true);
    expect(matrix[4]![4]).toBe(true);
  });

  it("Given equal inputs, When encoding, Then the result is deterministic", () => {
    expect(qrMatrix("PV-AB2C-DE3F")).toEqual(qrMatrix("PV-AB2C-DE3F"));
  });
});
