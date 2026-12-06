import {
  applyPackageAccept,
  applyPartialReceive,
  assertContributionLines,
  assertDistributable,
  assertPackagingPlan,
  assertPositiveQuantity,
  availableForNewPledges,
  deriveNeedLifecycle,
  formatPublicCode,
  formatQuantity,
  isPublicCode,
  legacyStatusToLifecycleHint,
  materialCoverage,
  normalizePublicCode,
  parseQuantity,
  pendingToReceive,
  publicCodeFromBytes,
  publicCodePrefix,
} from "../src/materials.js";

describe("parseQuantity / formatQuantity", () => {
  it("Given a full number, When parsing, Then it returns the number", () => {
    expect(parseQuantity("10")).toBe(10);
    expect(parseQuantity("10.5")).toBe(10.5);
    expect(parseQuantity("0")).toBe(0);
  });

  it("Given a malformed quantity, When parsing, Then it throws", () => {
    expect(() => parseQuantity("abc")).toThrow("Cantidad inválida");
    expect(() => parseQuantity("-1")).toThrow("Cantidad inválida");
    expect(() => parseQuantity("1.12345")).toThrow("Cantidad inválida"); // 5 decimals
  });

  it("Given a value, When formatting, Then it is trimmed to 4 decimals", () => {
    expect(formatQuantity(10)).toBe("10");
    expect(formatQuantity(10.5)).toBe("10.5");
    expect(formatQuantity(10.1234)).toBe("10.1234");
    expect(() => formatQuantity(-1)).toThrow("Cantidad inválida");
  });

  it("Given a zero amount, When asserting positive, Then it throws", () => {
    expect(() => assertPositiveQuantity("0")).toThrow(
      "La cantidad debe ser mayor que cero",
    );
  });
});

describe("pendingToReceive", () => {
  it("Given a pledge with partial acceptance and cancellation, When computing, Then it returns the pending units", () => {
    expect(
      pendingToReceive({
        quantityPledged: "10",
        quantityReceivedAccepted: "4",
        quantityCancelled: "1",
      }),
    ).toBe(5);
  });

  it("Given an inconsistent state, When computing, Then it throws", () => {
    expect(() =>
      pendingToReceive({
        quantityPledged: "10",
        quantityReceivedAccepted: "12",
        quantityCancelled: "0",
      }),
    ).toThrow("Estado de compromiso inconsistente");
  });
});

describe("availableForNewPledges", () => {
  it("Given requested 100 with no pledges, When computing, Then 100 remain", () => {
    expect(availableForNewPledges({ quantityRequested: "100", pledges: [] })).toBe(100);
  });

  it("Given a cancelled pledge, When computing, Then cancelled units free up availability", () => {
    expect(
      availableForNewPledges({
        quantityRequested: "100",
        pledges: [
          {
            quantityPledged: "40",
            quantityReceivedAccepted: "0",
            quantityCancelled: "10",
          },
        ],
      }),
    ).toBe(70);
  });
});

describe("materialCoverage", () => {
  it("Given a need with pledges, When computing, Then it returns a full coverage summary", () => {
    const coverage = materialCoverage({
      quantityRequested: "100",
      pledges: [
        {
          quantityPledged: "40",
          quantityReceivedAccepted: "10",
          quantityCancelled: "5",
        },
      ],
    });
    expect(coverage.requested).toBe("100");
    expect(coverage.committed).toBe("35");
    expect(coverage.received).toBe("10");
    expect(coverage.outstanding).toBe("25");
    expect(coverage.remainingForNew).toBe("65");
    expect(coverage.distributed).toBe("0");
  });
});

describe("applyPartialReceive", () => {
  const base = {
    quantityPledged: "10",
    quantityReceivedAccepted: "0",
    quantityCancelled: "0",
  };

  it("Given a partial acceptance without cancelling the remainder, When applying, Then status is partially_received", () => {
    const result = applyPartialReceive({ ...base, acceptQuantity: "4", cancelRemainder: false });
    expect(result.status).toBe("partially_received");
    expect(result.acceptedDelta).toBe(4);
    expect(result.cancelledDelta).toBe(0);
    expect(result.quantityReceivedAccepted).toBe("4");
  });

  it("Given a partial acceptance with cancelling the remainder, When applying, Then status is received", () => {
    const result = applyPartialReceive({ ...base, acceptQuantity: "4", cancelRemainder: true });
    expect(result.status).toBe("received");
    expect(result.acceptedDelta).toBe(4);
    expect(result.cancelledDelta).toBe(6);
    expect(result.quantityReceivedAccepted).toBe("4");
    expect(result.quantityCancelled).toBe("6");
  });

  it("Given an accept above pending, When applying, Then it throws", () => {
    expect(() =>
      applyPartialReceive({ ...base, acceptQuantity: "11", cancelRemainder: false }),
    ).toThrow("No se puede aceptar más de lo pendiente");
  });

  it("Given a non-positive accept, When applying, Then it throws", () => {
    expect(() =>
      applyPartialReceive({ ...base, acceptQuantity: "0", cancelRemainder: false }),
    ).toThrow("La cantidad aceptada debe ser mayor que cero");
  });
});

describe("public codes", () => {
  it("normalizePublicCode trims and uppercases and strips internal spaces", () => {
    expect(normalizePublicCode("  pv-ab2c-de3f  ")).toBe("PV-AB2C-DE3F");
  });

  it("isPublicCode accepts valid PV/PK codes", () => {
    expect(isPublicCode("PV-AB2C-DE3F")).toBe(true);
    expect(isPublicCode("pk-ab2c-de3f")).toBe(true);
    expect(isPublicCode("PV-AB2C-DE3")).toBe(false);
    expect(isPublicCode("not-a-code")).toBe(false);
  });

  it("publicCodePrefix returns the prefix or null", () => {
    expect(publicCodePrefix("PV-AB2C-DE3F")).toBe("PV");
    expect(publicCodePrefix("PK-AB2C-DE3F")).toBe("PK");
    expect(publicCodePrefix("ZZ-AB2C-DE3F")).toBeNull();
  });

  it("formatPublicCode formats an 8-symbol body with a dash", () => {
    expect(formatPublicCode("PV", "AB2CDE3F")).toBe("PV-AB2C-DE3F");
    expect(() => formatPublicCode("PV", "AB2")).toThrow("Código público inválido");
    expect(() => formatPublicCode("PV", "AB2CDE30")).toThrow("Código público inválido"); // 0 not allowed
  });

  it("publicCodeFromBytes maps 8 bytes onto the alphabet", () => {
    const bytes = Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
    const code = publicCodeFromBytes("PV", bytes);
    expect(isPublicCode(code)).toBe(true);
    expect(code.startsWith("PV-")).toBe(true);
  });

  it("publicCodeFromBytes throws when entropy is insufficient", () => {
    expect(() => publicCodeFromBytes("PV", Uint8Array.from([1, 2, 3]))).toThrow(
      "Entropía insuficiente",
    );
  });
});

describe("assertContributionLines", () => {
  it("Given valid lines within availability, When asserting, Then it returns normalized lines", () => {
    const lines = assertContributionLines({
      lines: [
        { needId: "n1", quantity: "5" },
        { needId: "n2", quantity: "3.5" },
      ],
      availability: [
        { needId: "n1", remaining: "10" },
        { needId: "n2", remaining: "4" },
      ],
    });
    expect(lines).toEqual([
      { needId: "n1", quantity: "5" },
      { needId: "n2", quantity: "3.5" },
    ]);
  });

  it("Given empty lines, When asserting, Then it throws", () => {
    expect(() => assertContributionLines({ lines: [], availability: [] })).toThrow(
      "al menos un ítem",
    );
  });

  it("Given a duplicated need, When asserting, Then it throws", () => {
    expect(() =>
      assertContributionLines({
        lines: [
          { needId: "n1", quantity: "1" },
          { needId: "n1", quantity: "2" },
        ],
        availability: [{ needId: "n1", remaining: "10" }],
      }),
    ).toThrow("La necesidad está repetida");
  });

  it("Given a quantity above remaining, When asserting, Then it throws", () => {
    expect(() =>
      assertContributionLines({
        lines: [{ needId: "n1", quantity: "11" }],
        availability: [{ needId: "n1", remaining: "10" }],
      }),
    ).toThrow("supera lo disponible");
  });
});

describe("assertPackagingPlan", () => {
  const baseLines = [
    { id: "l1", quantity: "10", alreadyPackaged: "2" },
    { id: "l2", quantity: "5", alreadyPackaged: "0" },
  ];

  it("Given a valid packaging plan, When asserting, Then it does not throw", () => {
    expect(() =>
      assertPackagingPlan({
        lines: baseLines,
        packages: [{ contents: [{ lineId: "l1", quantity: "4" }] }],
      }),
    ).not.toThrow();
  });

  it("Given no packages, When asserting, Then it throws", () => {
    expect(() => assertPackagingPlan({ lines: baseLines, packages: [] })).toThrow(
      "al menos un paquete",
    );
  });

  it("Given an empty package, When asserting, Then it throws", () => {
    expect(() =>
      assertPackagingPlan({
        lines: baseLines,
        packages: [{ contents: [] }],
      }),
    ).toThrow("El paquete no tiene contenido");
  });

  it("Given a quantity above remaining, When asserting, Then it throws", () => {
    expect(() =>
      assertPackagingPlan({
        lines: baseLines,
        packages: [{ contents: [{ lineId: "l1", quantity: "9" }] }],
      }),
    ).toThrow("supera lo pendiente de etiquetar");
  });

  it("Given an unknown line, When asserting, Then it throws", () => {
    expect(() =>
      assertPackagingPlan({
        lines: baseLines,
        packages: [{ contents: [{ lineId: "l9", quantity: "1" }] }],
      }),
    ).toThrow("El ítem no pertenece al aporte");
  });
});

describe("applyPackageAccept", () => {
  it("Given a valid acceptance, When applying, Then it returns the updated accepted quantity", () => {
    const result = applyPackageAccept({
      quantity: "10",
      quantityAccepted: "2",
      acceptQuantity: "3",
    });
    expect(result.quantityAccepted).toBe("5");
    expect(result.acceptedDelta).toBe(3);
  });

  it("Given an acceptance above pending, When applying, Then it throws", () => {
    expect(() =>
      applyPackageAccept({
        quantity: "10",
        quantityAccepted: "2",
        acceptQuantity: "9",
      }),
    ).toThrow("No se puede aceptar más de lo pendiente del paquete");
  });

  it("Given a non-positive acceptance, When applying, Then it throws", () => {
    expect(() =>
      applyPackageAccept({
        quantity: "10",
        quantityAccepted: "0",
        acceptQuantity: "0",
      }),
    ).toThrow("La cantidad aceptada debe ser mayor que cero");
  });
});

describe("assertDistributable", () => {
  it("Given a quantity within received, When asserting, Then it returns the quantity", () => {
    expect(
      assertDistributable({
        quantityReceived: "10",
        quantityDistributed: "4",
        quantity: "5",
      }),
    ).toBe("5");
  });

  it("Given a quantity above the available remainder, When asserting, Then it throws", () => {
    expect(() =>
      assertDistributable({
        quantityReceived: "10",
        quantityDistributed: "4",
        quantity: "7",
      }),
    ).toThrow("No se puede distribuir más de lo recibido");
  });
});

describe("deriveNeedLifecycle", () => {
  const base = {
    quantityRequested: "100",
    quantityCommitted: "0",
    quantityReceived: "0",
    quantityDistributed: "0",
  };

  it("Given no commitments, When deriving, Then it is pendiente", () => {
    expect(deriveNeedLifecycle(base)).toBe("pendiente");
  });

  it("Given a partial commitment, When deriving, Then it is parcialmente cubierta", () => {
    expect(deriveNeedLifecycle({ ...base, quantityCommitted: "40" })).toBe(
      "parcialmente_cubierta",
    );
  });

  it("Given full commitment, When deriving, Then it is cubierta", () => {
    expect(deriveNeedLifecycle({ ...base, quantityCommitted: "100" })).toBe(
      "cubierta",
    );
  });

  it("Given an outstanding purchase, When deriving, Then it is en compra", () => {
    expect(
      deriveNeedLifecycle({
        ...base,
        quantityCommitted: "100",
        hasPurchasePending: true,
      }),
    ).toBe("en_compra");
  });

  it("Given an outstanding in-transit flow, When deriving, Then it is en tránsito", () => {
    expect(
      deriveNeedLifecycle({
        ...base,
        quantityCommitted: "100",
        hasTransitPending: true,
      }),
    ).toBe("en_transito");
  });

  it("Given everything received and handed over, When deriving, Then it is entregada", () => {
    expect(
      deriveNeedLifecycle({
        ...base,
        quantityCommitted: "100",
        quantityReceived: "100",
        quantityDistributed: "100",
      }),
    ).toBe("entregada");
  });

  it("Given everything received but not distributed, When deriving, Then it is cubierta", () => {
    expect(
      deriveNeedLifecycle({
        ...base,
        quantityCommitted: "100",
        quantityReceived: "100",
        quantityDistributed: "0",
      }),
    ).toBe("cubierta");
  });
});

describe("legacyStatusToLifecycleHint", () => {
  it("Given a legacy in_transit status, Then it maps to en tránsito", () => {
    expect(legacyStatusToLifecycleHint("in_transit")).toBe("en_transito");
  });

  it("Given a legacy received status, Then it maps to cubierta", () => {
    expect(legacyStatusToLifecycleHint("received")).toBe("cubierta");
  });

  it("Given a legacy pending_delivery status, Then it maps to parcialmente cubierta", () => {
    expect(legacyStatusToLifecycleHint("pending_delivery")).toBe(
      "parcialmente_cubierta",
    );
  });

  it("Given a cancelled status, Then it maps to pendiente", () => {
    expect(legacyStatusToLifecycleHint("cancelled")).toBe("pendiente");
  });
});
