import { describe, expect, it } from "vitest";

import { shouldWaitForStaffRedirect } from "@/lib/staff-access";

describe("administrator application routing", () => {
  it("never shows customer profile setup to an administrator", () => {
    expect(shouldWaitForStaffRedirect(true, true, false)).toBe(true);
  });

  it("hides customer profile setup while the administrator check is pending", () => {
    expect(shouldWaitForStaffRedirect(true, undefined, true)).toBe(true);
  });

  it("allows a confirmed customer to continue their application", () => {
    expect(shouldWaitForStaffRedirect(true, false, false)).toBe(false);
  });

  it("allows a visitor to start an application", () => {
    expect(shouldWaitForStaffRedirect(false, undefined, false)).toBe(false);
  });
});
