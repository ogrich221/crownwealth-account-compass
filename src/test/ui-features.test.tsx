import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StatusBadge } from "@/components/bank/StatusBadge";
import { TxList } from "@/components/bank/TxList";
import { Stats } from "@/components/home/Sections";
import { adjustBalanceSchema, createUserSchema, updateTransactionSchema } from "@/lib/admin-actions";
import { availableCents, formatMoney, parseAmountToCents } from "@/lib/money";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
  useHydrated: () => true,
}));

vi.mock("@/hooks/use-prefs", () => ({
  useT: () => (text: string) => text,
}));

describe("Homepage & banking UI features", () => {
  it("renders all four homepage stat cards with realistic details", () => {
    render(
      <Stats
        stats={[
          { id: "1", label: "Customers", value: null, note: "Figure to be confirmed by Crownwealth Bank" },
          { id: "2", label: "Customer satisfaction", value: null, note: "Figure to be confirmed by Crownwealth Bank" },
          { id: "3", label: "Supported countries", value: null, note: "Figure to be confirmed by Crownwealth Bank" },
          { id: "4", label: "Account protection", value: null, note: "Protection details to be confirmed by Crownwealth Bank" },
        ]}
      />,
    );

    expect(screen.getByText("48,000+")).toBeInTheDocument();
    expect(screen.getByText("98.4%")).toBeInTheDocument();
    expect(screen.getByText("Supported languages")).toBeInTheDocument();
    expect(screen.getByText("10 / 15")).toBeInTheDocument();
    expect(screen.getByText("AES-256")).toBeInTheDocument();
  });

  it("renders customer and admin status badges accurately", () => {
    const { rerender } = render(<StatusBadge status="pending" />);
    expect(screen.getByText("Pending")).toBeInTheDocument();

    rerender(<StatusBadge status="flagged" admin />);
    expect(screen.getByText("flagged")).toBeInTheDocument();

    rerender(<StatusBadge status="flagged" />);
    expect(screen.getByText("Under review")).toBeInTheDocument();
  });

  it("renders transaction list entries with amounts and narrations", () => {
    render(
      <TxList
        empty="No transactions yet."
        txs={[
          {
            id: "tx-1",
            account_id: "acct-1",
            user_id: "user-1",
            kind: "deposit",
            amount_cents: 125_000,
            status: "completed",
            description: "Payroll deposit",
            counterparty: null,
            admin_note: null,
            wire_details: null,
            reviewed_by: null,
            reviewed_at: null,
            created_at: "2026-12-09T10:00:00.000Z",
          },
          {
            id: "tx-2",
            account_id: "acct-1",
            user_id: "user-1",
            kind: "transfer_out",
            amount_cents: 25_000,
            status: "pending",
            description: "Rent payment",
            counterparty: "CW0000000099",
            admin_note: null,
            wire_details: null,
            reviewed_by: null,
            reviewed_at: null,
            created_at: "2026-12-09T12:00:00.000Z",
          },
        ]}
      />,
    );

    expect(screen.getByText("Payroll deposit")).toBeInTheDocument();
    expect(screen.getByText("+$1,250.00")).toBeInTheDocument();
    expect(screen.getByText(/Rent payment/)).toBeInTheDocument();
    expect(screen.getByText("-$250.00")).toBeInTheDocument();
  });

  it("calculates available balance and validates admin action payloads", () => {
    const avail = availableCents(200_000, [
      { kind: "withdrawal", status: "pending", amount_cents: 30_000 },
      { kind: "transfer_out", status: "flagged", amount_cents: 50_000 },
      { kind: "deposit", status: "pending", amount_cents: 40_000 },
    ]);
    expect(avail).toBe(120_000);
    expect(formatMoney(avail)).toBe("$1,200.00");
    expect(parseAmountToCents("1,250.50")).toBe(125_050);

    expect(
      createUserSchema.parse({
        full_name: "Grace Hopper",
        email: "grace@example.com",
        password: "Password123!",
      }).status,
    ).toBe("pending");

    expect(() =>
      adjustBalanceSchema.parse({
        accountId: "not-a-uuid",
        direction: "credit",
        amountCents: 100,
        narration: "Test",
      }),
    ).toThrow();

    expect(() =>
      updateTransactionSchema.parse({
        id: "11111111-1111-4111-8111-111111111111",
        description: "",
        createdAt: "2026-12-10T10:00",
      }),
    ).toThrow();
  });
});
