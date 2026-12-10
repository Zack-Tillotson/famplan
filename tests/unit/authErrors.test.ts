import { describe, expect, it } from "vitest";
import { authErrorCode, describeAuthError } from "@/lib/auth/AuthProvider";

describe("sign-in error reporting", () => {
  it("reads the Firebase error code", () => {
    expect(authErrorCode({ code: "auth/operation-not-allowed" })).toBe("auth/operation-not-allowed");
  });

  it("falls back to 'unknown' for anything else", () => {
    expect(authErrorCode(new Error("x"))).toBe("unknown");
    expect(authErrorCode(null)).toBe("unknown");
    expect(authErrorCode({ code: 42 })).toBe("unknown");
  });

  it("explains the disabled-provider errors in plain language", () => {
    for (const code of ["auth/admin-restricted-operation", "auth/operation-not-allowed"]) {
      expect(describeAuthError(code)).toMatch(/Anonymous sign-in is turned off/);
    }
  });

  it("always includes the code for unknown errors", () => {
    expect(describeAuthError("auth/something-new")).toContain("auth/something-new");
  });
});
