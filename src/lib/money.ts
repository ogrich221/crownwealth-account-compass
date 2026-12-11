/** Transfers at or above this amount are held for an administrator's review. */
export const REVIEW_THRESHOLD_CENTS = 100_000;

export function formatMoney(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

/** "12.50" -> 1250. Returns null for anything that is not a positive amount with up to 2 decimals. */
export function parseAmountToCents(input: string): number | null {
  const cleaned = input.trim().replaceAll(",", "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(Number(cleaned) * 100);
  return cents > 0 ? cents : null;
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

interface TxLike {
  kind: string;
  status: string;
  amount_cents: number;
}

/** Balance minus money already promised to withdrawals, transfers or wires that are still under review. */
export function availableCents(balanceCents: number, txs: TxLike[]): number {
  const held = txs
    .filter(
      (t) =>
        (t.kind === "withdrawal" || t.kind === "transfer_out" || t.kind === "wire_out") &&
        (t.status === "pending" || t.status === "flagged"),
    )
    .reduce((sum, t) => sum + t.amount_cents, 0);
  return Math.max(0, balanceCents - held);
}

export function isMoneyIn(kind: string): boolean {
  return kind === "deposit" || kind === "transfer_in";
}

/** The balance as shown on screen: dots until the customer chooses to reveal it. */
export function balanceText(cents: number, revealed: boolean): string {
  return revealed ? formatMoney(cents) : "$ ••••••";
}
