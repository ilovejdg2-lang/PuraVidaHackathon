import { afterEach, describe, expect, it } from "vitest";
import {
  authProviderLabel,
  buildAuthProviders,
  configuredAuthProviderOptions,
  safeAuthRedirect,
} from "./providers";

const KEYS = [
  "AUTH_GITHUB_ID",
  "AUTH_GITHUB_SECRET",
  "AUTH_GOOGLE_ID",
  "AUTH_GOOGLE_SECRET",
] as const;

const previous = Object.fromEntries(
  KEYS.map((key) => [key, process.env[key]]),
) as Record<(typeof KEYS)[number], string | undefined>;

afterEach(() => {
  for (const key of KEYS) {
    const value = previous[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("buildAuthProviders", () => {
  it("omits providers when secrets are missing", () => {
    for (const key of KEYS) delete process.env[key];
    expect(buildAuthProviders()).toEqual([]);
    expect(configuredAuthProviderOptions()).toEqual([]);
  });

  it("includes only GitHub when that pair is set", () => {
    for (const key of KEYS) delete process.env[key];
    process.env.AUTH_GITHUB_ID = "gh-id";
    process.env.AUTH_GITHUB_SECRET = "gh-secret";
    const providers = buildAuthProviders();
    expect(providers).toHaveLength(1);
    expect(configuredAuthProviderOptions().map((p) => p.id)).toEqual([
      "github",
    ]);
  });

  it("includes Google and GitHub when both pairs are set", () => {
    process.env.AUTH_GITHUB_ID = "gh-id";
    process.env.AUTH_GITHUB_SECRET = "gh-secret";
    process.env.AUTH_GOOGLE_ID = "go-id";
    process.env.AUTH_GOOGLE_SECRET = "go-secret";
    expect(buildAuthProviders()).toHaveLength(2);
    expect(configuredAuthProviderOptions().map((p) => p.id)).toEqual([
      "github",
      "google",
    ]);
  });

  it("ignores whitespace-only credentials", () => {
    for (const key of KEYS) delete process.env[key];
    process.env.AUTH_GOOGLE_ID = "  ";
    process.env.AUTH_GOOGLE_SECRET = "secret";
    expect(buildAuthProviders()).toEqual([]);
  });
});

describe("safeAuthRedirect", () => {
  it("allows same-origin relative paths", () => {
    expect(safeAuthRedirect("/cuenta")).toBe("/cuenta");
    expect(safeAuthRedirect("/cuenta?next=%2Fmapa")).toBe(
      "/cuenta?next=%2Fmapa",
    );
  });

  it("rejects external and protocol-relative targets", () => {
    expect(safeAuthRedirect("https://evil.example/phish")).toBeNull();
    expect(safeAuthRedirect("//evil.example")).toBeNull();
    expect(safeAuthRedirect("\\\\evil")).toBeNull();
    expect(safeAuthRedirect("/\\evil")).toBeNull();
    expect(safeAuthRedirect(null)).toBeNull();
  });
});

describe("authProviderLabel", () => {
  it("returns Spanish labels for known providers", () => {
    expect(authProviderLabel("github")).toBe("Entrar con GitHub");
    expect(authProviderLabel("google")).toBe("Entrar con Google");
  });
});
