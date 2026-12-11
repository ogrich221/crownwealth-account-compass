import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { shortDate } from "@/lib/bank";
import { formatMoney, isMoneyIn } from "@/lib/money";
import { cn } from "@/lib/utils";
import { StatusBadge } from "./StatusBadge";

const KIND_LABEL: Record<string, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer_out: "Transfer sent",
  transfer_in: "Transfer received",
  wire_out: "International wire",
};

export function kindLabel(kind: string): string {
  return KIND_LABEL[kind] ?? kind;
}

export function TxList({ txs, empty }: { txs: Tables<"transactions">[]; empty: string }) {
  if (txs.length === 0) {
    return <p className="rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {txs.map((t) => {
        const incoming = isMoneyIn(t.kind);
        const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
        return (
          <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
            <span className={cn("grid size-9 place-items-center rounded-xl", incoming ? "bg-success/15 text-success" : "bg-accent text-accent-foreground")}>
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{t.description || kindLabel(t.kind)}</p>
              <p className="truncate text-xs text-muted-foreground">
                {kindLabel(t.kind)} · {shortDate(t.created_at)}
                {t.counterparty ? ` · ${t.counterparty}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className={cn("text-sm font-bold", incoming ? "text-success" : "text-foreground")}>
                {incoming ? "+" : "-"}
                {formatMoney(t.amount_cents)}
              </p>
              <StatusBadge status={t.status} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
