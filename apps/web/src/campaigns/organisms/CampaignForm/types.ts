import type {
  BeneficiaryUnit,
  CampaignDetail,
  LatamCountryCode,
} from "@humanitarian-platform/shared";

export type CampaignFormValues = {
  organizationId: string;
  name: string;
  emergencyDescription: string;
  fundPurpose: string;
  beneficiaryDescription: string;
  beneficiaryCount: string;
  beneficiaryUnit: "" | BeneficiaryUnit;
  location: string;
  countryCode: "" | LatamCountryCode;
  subdivisionCode: string;
  helperCountries: LatamCountryCode[];
  helperCantonCodes: string[];
  latitude: number | null;
  longitude: number | null;
  goalAmount: string;
};

export type CampaignFormErrors = Partial<Record<keyof CampaignFormValues, string>>;

export const empty: CampaignFormValues = {
  organizationId: "",
  name: "",
  emergencyDescription: "",
  fundPurpose: "",
  beneficiaryDescription: "",
  beneficiaryCount: "",
  beneficiaryUnit: "",
  location: "",
  countryCode: "",
  subdivisionCode: "",
  helperCountries: [],
  helperCantonCodes: [],
  latitude: null,
  longitude: null,
  goalAmount: "",
};

export function fromCampaign(campaign: CampaignDetail): CampaignFormValues {
  return {
    organizationId: campaign.organizationId,
    name: campaign.name,
    emergencyDescription: campaign.emergencyDescription,
    fundPurpose: campaign.fundPurpose,
    beneficiaryDescription: campaign.beneficiaryDescription,
    beneficiaryCount:
      campaign.beneficiaryCount != null ? String(campaign.beneficiaryCount) : "",
    beneficiaryUnit: campaign.beneficiaryUnit ?? "",
    location: campaign.location,
    countryCode: campaign.countryCode ?? "",
    subdivisionCode: campaign.subdivisionCode ?? "",
    helperCountries: [...campaign.helperCountries],
    helperCantonCodes: campaign.helperSubdivisions
      .filter((row) => row.countryCode === "CR")
      .map((row) => row.code),
    latitude: campaign.latitude,
    longitude: campaign.longitude,
    goalAmount: campaign.goalAmount,
  };
}
