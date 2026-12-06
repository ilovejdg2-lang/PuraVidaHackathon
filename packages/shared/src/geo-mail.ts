/** Sandbox email preferences. Nothing here sends mail to a provider. */

export interface GeoMailPrefs {
  notifyEnabled: boolean;
  notifyEmail: string | null;
  notifyCountries: string[];
  notifySubdivisions: string[];
}

export function profileWantsCampaignMail(input: {
  prefs: GeoMailPrefs;
  campaignCountry: string | null;
  campaignSubdivision: string | null;
}): boolean {
  const email = input.prefs.notifyEmail?.trim() ?? "";
  if (!input.prefs.notifyEnabled || !email.includes("@")) return false;
  const country = input.campaignCountry?.trim().toUpperCase() ?? "";
  const subdivision = input.campaignSubdivision?.trim() ?? "";
  const countries = input.prefs.notifyCountries.map((code) =>
    code.trim().toUpperCase(),
  );
  const countryHit = country.length === 2 && countries.includes(country);
  const subHit =
    subdivision.length > 0 &&
    input.prefs.notifySubdivisions.some((code) => code.trim() === subdivision);
  return countryHit || subHit;
}
