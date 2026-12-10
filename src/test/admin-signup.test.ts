import { describe, expect, it } from "vitest";
import { adminSignupInput } from "@/lib/admin-signup";

describe("administrator signup", () => {
  const input = { email: "owner@example.com", password: "Example-password-1", confirmPassword: "Example-password-1" };

  it("accepts matching passwords", () => {
    expect(adminSignupInput.safeParse(input).success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    expect(adminSignupInput.safeParse({ ...input, confirmPassword: "Different-password-1" }).success).toBe(false);
  });

  it("rejects caller supplied administrator roles", () => {
    expect(adminSignupInput.safeParse({ ...input, role: "admin" }).success).toBe(false);
  });
});