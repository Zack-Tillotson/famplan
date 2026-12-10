import { describe, expect, it } from "vitest";
import { isAdminValue } from "@/lib/auth/AuthProvider";

// M1.12: only the boolean true from admins/{uid} grants organizer status.
describe("isAdminValue", () => {
  it("grants organizer status only for true", () => {
    expect(isAdminValue(true)).toBe(true);
  });

  it.each([null, undefined, false, "true", 1, {}, []])("denies %j", (value) => {
    expect(isAdminValue(value)).toBe(false);
  });
});
