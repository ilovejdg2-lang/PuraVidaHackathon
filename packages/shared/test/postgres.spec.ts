import { describe, expect, it } from "vitest";
import { databaseSslInsecureFromEnv } from "../src/postgres.js";

describe("databaseSslInsecureFromEnv", () => {
  it("is false when the flag is unset", () => {
    expect(databaseSslInsecureFromEnv({})).toBe(false);
    expect(databaseSslInsecureFromEnv({ DATABASE_SSL_INSECURE: "0" })).toBe(
      false,
    );
  });

  it("is true when the flag is set outside production", () => {
    expect(
      databaseSslInsecureFromEnv({
        DATABASE_SSL_INSECURE: "1",
        NODE_ENV: "development",
      }),
    ).toBe(true);
  });

  it("throws when the flag is set in production", () => {
    expect(() =>
      databaseSslInsecureFromEnv({
        DATABASE_SSL_INSECURE: "1",
        NODE_ENV: "production",
      }),
    ).toThrow(/DATABASE_SSL_INSECURE/);
  });
});
