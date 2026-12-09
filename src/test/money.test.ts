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
