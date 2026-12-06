import {
  campaignAllowsDonorCountry,
  CR_CANTONS,
  findCrCanton,
  isContactComplete,
  isLatamCountryCode,
  LATAM_COUNTRY_CODES,
  LATAM_COUNTRY_BOUNDS,
  latamCountryBounds,
  latamCountryName,
  LATAM_MAP_BOUNDS,
} from "../src/latam-geo.js";

describe("latam-geo catalog", () => {
  it("Given the catalog, When inspecting, Then all country codes are unique two-letter codes", () => {
    const codes = LATAM_COUNTRY_CODES;
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Z]{2}$/);
      expect(LATAM_COUNTRY_BOUNDS[code]).toBeDefined();
    }
  });

  it("Given the map frame, When inspecting, Then it has south-west and north-east corners", () => {
    expect(LATAM_MAP_BOUNDS[0]![0]).toBeLessThan(LATAM_MAP_BOUNDS[1]![0]);
    expect(LATAM_MAP_BOUNDS[0]![1]).toBeLessThan(LATAM_MAP_BOUNDS[1]![1]);
  });

  it("Given the CR canton list, When inspecting, Then each code is unique", () => {
    const codes = CR_CANTONS.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("isLatamCountryCode", () => {
  it("Given a known LatAm code, When checking, Then it returns true", () => {
    expect(isLatamCountryCode("CR")).toBe(true);
    expect(isLatamCountryCode("MX")).toBe(true);
  });

  it("Given a code outside the catalog, When checking, Then it returns false", () => {
    expect(isLatamCountryCode("US")).toBe(false);
    expect(isLatamCountryCode("cr")).toBe(false);
  });
});

describe("latamCountryName", () => {
  it("Given a known code, When resolving, Then it returns the Spanish name", () => {
    expect(latamCountryName("CR")).toBe("Costa Rica");
    expect(latamCountryName("MX")).toBe("México");
  });

  it("Given an unknown code, When resolving, Then it returns null", () => {
    expect(latamCountryName("US")).toBeNull();
  });
});

describe("latamCountryBounds", () => {
  it("Given a known code, When resolving, Then it returns a bounds tuple", () => {
    expect(latamCountryBounds("CR")).toEqual(LATAM_COUNTRY_BOUNDS.CR);
  });

  it("Given an unknown code, When resolving, Then it returns null", () => {
    expect(latamCountryBounds("US")).toBeNull();
  });
});

describe("findCrCanton", () => {
  it("Given a known canton code, When resolving, Then it returns the label", () => {
    expect(findCrCanton("CR-SJ-01")).toEqual({ code: "CR-SJ-01", label: "San José" });
  });

  it("Given an unknown canton code, When resolving, Then it returns null", () => {
    expect(findCrCanton("CR-XX-99")).toBeNull();
  });
});

describe("isContactComplete", () => {
  it("Given complete contact fields, When checking, Then it returns true", () => {
    expect(isContactComplete({ phone: "506 8888 8888", addressCity: "San José", countryCode: "CR" })).toBe(true);
  });

  it("Given a missing field or non-LatAm country, When checking, Then it returns false", () => {
    expect(isContactComplete({ phone: null, addressCity: "San José", countryCode: "CR" })).toBe(false);
    expect(isContactComplete({ phone: "506 8888 8888", addressCity: "", countryCode: "CR" })).toBe(false);
    expect(isContactComplete({ phone: "506 8888 8888", addressCity: "San José", countryCode: "" })).toBe(false);
    expect(isContactComplete({ phone: "506 8888 8888", addressCity: "San José", countryCode: "US" })).toBe(false);
  });
});

describe("campaignAllowsDonorCountry", () => {
  it("Given empty helper countries, When checking, Then any country is allowed", () => {
    expect(campaignAllowsDonorCountry([], "US")).toBe(true);
  });

  it("Given a listed helper country, When checking, Then it is allowed", () => {
    expect(campaignAllowsDonorCountry(["CR", "MX"], "MX")).toBe(true);
  });

  it("Given an unlisted helper country, When checking, Then it is rejected", () => {
    expect(campaignAllowsDonorCountry(["CR", "MX"], "BR")).toBe(false);
  });
});
