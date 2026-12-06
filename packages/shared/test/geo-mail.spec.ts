import { profileWantsCampaignMail } from "../src/geo-mail.js";

const prefs = (overrides: Partial<{
  notifyEnabled: boolean;
  notifyEmail: string | null;
  notifyCountries: string[];
  notifySubdivisions: string[];
}> = {}) => ({
  notifyEnabled: true,
  notifyEmail: "user@example.com",
  notifyCountries: ["CR", "MX"],
  notifySubdivisions: ["CR-SJ-01"],
  ...overrides,
});

describe("profileWantsCampaignMail", () => {
  it("Given notifications disabled, When evaluating, Then it returns false", () => {
    expect(
      profileWantsCampaignMail({
        prefs: prefs({ notifyEnabled: false }),
        campaignCountry: "CR",
        campaignSubdivision: null,
      }),
    ).toBe(false);
  });

  it("Given a missing or malformed email, When evaluating, Then it returns false", () => {
    expect(
      profileWantsCampaignMail({
        prefs: prefs({ notifyEmail: null }),
        campaignCountry: "CR",
        campaignSubdivision: null,
      }),
    ).toBe(false);
    expect(
      profileWantsCampaignMail({
        prefs: prefs({ notifyEmail: "not-an-email" }),
        campaignCountry: "CR",
        campaignSubdivision: null,
      }),
    ).toBe(false);
  });

  it("Given a matching country, When evaluating, Then it returns true", () => {
    expect(
      profileWantsCampaignMail({
        prefs: prefs(),
        campaignCountry: "cr",
        campaignSubdivision: null,
      }),
    ).toBe(true);
  });

  it("Given a matching subdivision, When evaluating, Then it returns true", () => {
    expect(
      profileWantsCampaignMail({
        prefs: prefs(),
        campaignCountry: null,
        campaignSubdivision: "CR-SJ-01",
      }),
    ).toBe(true);
  });

  it("Given no matching country or subdivision, When evaluating, Then it returns false", () => {
    expect(
      profileWantsCampaignMail({
        prefs: prefs(),
        campaignCountry: "BR",
        campaignSubdivision: null,
      }),
    ).toBe(false);
  });
});
