import { describe, expect, it } from "vitest";
import { authjsProfileId } from "../src/authjs-profile-id.js";

describe("authjsProfileId", () => {
  it("returns a stable UUID for the same provider subject", () => {
    const a = authjsProfileId("github", "123456");
    const b = authjsProfileId("github", "123456");
    expect(a).toBe(b);
    expect(a).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("differs across providers and subjects", () => {
    expect(authjsProfileId("github", "1")).not.toBe(
      authjsProfileId("github", "2"),
    );
    expect(authjsProfileId("github", "1")).not.toBe(
      authjsProfileId("google", "1"),
    );
  });
});
