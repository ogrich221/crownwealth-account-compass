import { describe, expect, it } from "vitest";
import { availableCents, isValidPin, parseAmountToCents, REVIEW_THRESHOLD_CENTS } from "@/lib/money";

describe("transaction PIN", () => {
  it("accepts 4 to 6 digits only", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("1234567")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
  });
});

describe("amounts", () => {
  it("turns typed amounts into cents and rejects invalid ones", () => {
    expect(parseAmountToCents("12.50")).toBe(1250);
    expect(parseAmountToCents("1,000")).toBe(100000);
    expect(parseAmountToCents("0")).toBeNull();
    expect(parseAmountToCents("-5")).toBeNull();
    expect(parseAmountToCents("1.234")).toBeNull();
    expect(parseAmountToCents("abc")).toBeNull();
  });

  it("holds transfers of $1,000 or more for review", () => {
    expect(REVIEW_THRESHOLD_CENTS).toBe(100000);
  });
});

describe("available balance", () => {
  it("subtracts withdrawals and transfers still under review", () => {
    const txs = [
      { kind: "withdrawal", status: "pending", amount_cents: 2000 },
      { kind: "transfer_out", status: "flagged", amount_cents: 3000 },
      { kind: "withdrawal", status: "completed", amount_cents: 9000 },
      { kind: "deposit", status: "pending", amount_cents: 5000 },
    ];
    expect(availableCents(10000, txs)).toBe(5000);
  });
});

describe("balance display", () => {
  it("stays masked until the customer reveals it", async () => {
    const { balanceText } = await import("@/lib/money");
    expect(balanceText(123456, false)).not.toContain("1,234.56");
    expect(balanceText(123456, false)).toContain("••••");
    expect(balanceText(123456, true)).toBe("$1,234.56");
  });
});

describe("profile picture files", () => {
  it("accepts small images and refuses other files or large ones", async () => {
    const { avatarFileError, AVATAR_MAX_BYTES } = await import("@/lib/avatar");
    expect(avatarFileError({ type: "image/png", size: 1000 })).toBeNull();
    expect(avatarFileError({ type: "application/pdf", size: 1000 })).not.toBeNull();
    expect(avatarFileError({ type: "image/svg+xml", size: 1000 })).not.toBeNull();
    expect(avatarFileError({ type: "image/jpeg", size: AVATAR_MAX_BYTES + 1 })).not.toBeNull();
  });
});

describe("international wire transfer", () => {
  const wire = {
    recipient_name: "Ada Lovelace", bank_name: "Barclays", bank_address: "1 Churchill Place, London E14 5HP",
    swift: "barc gb22", account: "GB33 BUKB 2020 1555 5555 55", country: "United Kingdom",
  };

  it("always requires the recipient bank address", async () => {
    const { wireSchema } = await import("@/lib/wire");
    expect(wireSchema.safeParse(wire).success).toBe(true);
    expect(wireSchema.safeParse({ ...wire, bank_address: "" }).success).toBe(false);
    expect(wireSchema.safeParse({ ...wire, bank_address: "   " }).success).toBe(false);
  });

  it("holds a wire under review from the available balance", () => {
    expect(availableCents(10_000, [{ kind: "wire_out", status: "pending", amount_cents: 4000 }])).toBe(6000);
  });
});
