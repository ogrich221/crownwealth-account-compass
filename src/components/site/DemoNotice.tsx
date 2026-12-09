import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** Owner confirmed the bank is not yet licensed: this notice must stay visible wherever balances appear. */
export function DemoNotice({ className }: { className?: string }) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft px-3 py-2 text-xs leading-relaxed text-foreground",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      <p>
        <strong>Demonstration only.</strong> Crownwealth Bank is not yet a licensed bank. Accounts
        and balances shown here are for demonstration and no real money is held or moved.
      </p>
    </div>
  );
}
