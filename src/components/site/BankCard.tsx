import { Wifi } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  classic: "card-classic",
  premium: "card-premium",
  black: "card-black",
  elite: "card-elite",
};

export function BankCard({
  style,
  tier,
  holder = "ALEX MORGAN",
  last4 = "4821",
  expiry = "09/29",
  className,
}: {
  style: string;
  tier: string;
  holder?: string;
  last4?: string;
  expiry?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[1.586] w-full overflow-hidden rounded-2xl p-5 text-primary-foreground shadow-elegant",
        STYLES[style] ?? "card-classic",
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full bg-primary-foreground/10" />
      <div className="pointer-events-none absolute -bottom-20 -left-8 size-56 rounded-full bg-primary-foreground/5" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-display text-[11px] font-extrabold tracking-[0.18em]">CROWNWEALTH</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-widest opacity-80">
              {tier}
            </p>
          </div>
          <Wifi className="size-5 rotate-90 opacity-80" aria-hidden="true" />
        </div>
        <div>
          <div className="mb-3 h-7 w-10 rounded-md bg-warning/90 shadow-inner" />
          <p className="font-mono text-base tracking-[0.18em] sm:text-lg">
            •••• •••• •••• {last4}
          </p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="min-w-0 truncate text-[11px] font-medium uppercase tracking-widest">
              {holder}
            </p>
            <p className="shrink-0 text-[11px] tracking-widest opacity-90">{expiry}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
