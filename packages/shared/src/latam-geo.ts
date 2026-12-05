/** ISO 3166-1 alpha-2 countries in scope for ResQ LatAm MVP. */
export const LATAM_COUNTRIES = [
  { code: "AR", name: "Argentina" },
  { code: "BO", name: "Bolivia" },
  { code: "BR", name: "Brasil" },
  { code: "CL", name: "Chile" },
  { code: "CO", name: "Colombia" },
  { code: "CR", name: "Costa Rica" },
  { code: "CU", name: "Cuba" },
  { code: "DO", name: "República Dominicana" },
  { code: "EC", name: "Ecuador" },
  { code: "SV", name: "El Salvador" },
  { code: "GT", name: "Guatemala" },
  { code: "HN", name: "Honduras" },
  { code: "MX", name: "México" },
  { code: "NI", name: "Nicaragua" },
  { code: "PA", name: "Panamá" },
  { code: "PY", name: "Paraguay" },
  { code: "PE", name: "Perú" },
  { code: "UY", name: "Uruguay" },
  { code: "VE", name: "Venezuela" },
] as const;

export type LatamCountryCode = (typeof LATAM_COUNTRIES)[number]["code"];

export const LATAM_COUNTRY_CODES = LATAM_COUNTRIES.map((c) => c.code) as [
  LatamCountryCode,
  ...LatamCountryCode[],
];

/** Leaflet-style [[south, west], [north, east]] for map framing (approx.). */
export type LatLngBoundsLiteral = [[number, number], [number, number]];

/** Whole LatAm frame — default map view when no country is selected. */
export const LATAM_MAP_BOUNDS: LatLngBoundsLiteral = [
  [-56, -118],
  [33, -34],
];

export const LATAM_COUNTRY_BOUNDS: Record<
  LatamCountryCode,
  LatLngBoundsLiteral
> = {
  AR: [
    [-55.1, -73.6],
    [-21.8, -53.6],
  ],
  BO: [
    [-22.9, -69.6],
    [-9.7, -57.5],
  ],
  BR: [
    [-33.8, -73.9],
    [5.3, -34.8],
  ],
  CL: [
    [-55.9, -75.6],
    [-17.5, -66.4],
  ],
  CO: [
    [-4.2, -79.0],
    [12.5, -66.9],
  ],
  CR: [
    [8.0, -85.95],
    [11.2, -82.55],
  ],
  CU: [
    [19.8, -85.0],
    [23.3, -74.1],
  ],
  DO: [
    [17.5, -72.0],
    [19.9, -68.3],
  ],
  EC: [
    [-5.0, -81.1],
    [1.5, -75.2],
  ],
  SV: [
    [13.1, -90.1],
    [14.4, -87.7],
  ],
  GT: [
    [13.7, -92.2],
    [17.8, -88.2],
  ],
  HN: [
    [12.9, -89.4],
    [16.5, -83.1],
  ],
  MX: [
    [14.5, -118.4],
    [32.7, -86.7],
  ],
  NI: [
    [10.7, -87.7],
    [15.0, -82.7],
  ],
  PA: [
    [7.2, -83.0],
    [9.6, -77.2],
  ],
  PY: [
    [-27.6, -62.6],
    [-19.3, -54.3],
  ],
  PE: [
    [-18.4, -81.3],
    [0.0, -68.7],
  ],
  UY: [
    [-35.0, -58.5],
    [-30.1, -53.1],
  ],
  VE: [
    [0.6, -73.4],
    [12.2, -59.8],
  ],
};

export function latamCountryBounds(
  code: string,
): LatLngBoundsLiteral | null {
  if (!isLatamCountryCode(code)) return null;
  return LATAM_COUNTRY_BOUNDS[code];
}

/** Small Costa Rica canton list for subdivision picker MVP (not exhaustive). */
export const CR_CANTONS = [
  { code: "CR-SJ-01", label: "San José" },
  { code: "CR-A-01", label: "Alajuela" },
  { code: "CR-C-01", label: "Cartago" },
  { code: "CR-H-01", label: "Heredia" },
  { code: "CR-G-01", label: "Liberia" },
  { code: "CR-G-02", label: "Nicoya" },
  { code: "CR-G-03", label: "Santa Cruz" },
  { code: "CR-G-05", label: "Carrillo" },
  { code: "CR-P-01", label: "Puntarenas" },
  { code: "CR-L-01", label: "Limón" },
] as const;

export type CrCantonCode = (typeof CR_CANTONS)[number]["code"];

export interface HelperSubdivision {
  countryCode: LatamCountryCode;
  code: string;
  label: string;
}

export function isLatamCountryCode(value: string): value is LatamCountryCode {
  return (LATAM_COUNTRY_CODES as readonly string[]).includes(value);
}

export function latamCountryName(code: string): string | null {
  return LATAM_COUNTRIES.find((c) => c.code === code)?.name ?? null;
}

export function findCrCanton(
  code: string,
): { code: CrCantonCode; label: string } | null {
  const row = CR_CANTONS.find((c) => c.code === code);
  return row ? { code: row.code, label: row.label } : null;
}

export function isContactComplete(input: {
  phone: string | null;
  addressCity: string | null;
  countryCode: string | null;
}): boolean {
  return Boolean(
    input.phone?.trim() &&
      input.addressCity?.trim() &&
      input.countryCode &&
      isLatamCountryCode(input.countryCode),
  );
}

/** Empty helperCountries means any LatAm country may help. */
export function campaignAllowsDonorCountry(
  helperCountries: readonly string[],
  donorCountry: string,
): boolean {
  if (helperCountries.length === 0) return true;
  return helperCountries.includes(donorCountry);
}
