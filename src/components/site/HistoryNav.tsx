import { useSyncExternalStore } from "react";
import { useCanGoBack, useHydrated, useRouter, useRouterState } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "@/hooks/use-prefs";
import { getHistoryMax, subscribeHistoryMax } from "@/lib/history-nav";
import { cn } from "@/lib/utils";

const serverMax = () => 0;

/** Back and forward keys. `onNavy` is for the dark administrator bar. */
export function HistoryNav({ className, onNavy = false }: { className?: string; onNavy?: boolean }) {
  const t = useT();
  const router = useRouter();
  const hydrated = useHydrated();
  const canGoBack = useCanGoBack();
  const index = useRouterState({ select: (s) => s.location.state.__TSR_index });
  const max = useSyncExternalStore(subscribeHistoryMax, getHistoryMax, serverMax);
  const key = cn(
    "inline-flex h-9 items-center gap-1 rounded-full border px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
    onNavy
      ? "border-navy-foreground/25 text-navy-foreground hover:bg-navy-soft disabled:hover:bg-transparent"
      : "border-border bg-card text-foreground hover:bg-secondary disabled:hover:bg-card",
  );
  return (
    <div className={cn("flex shrink-0 items-center gap-2", className)}>
      <button type="button" className={key} disabled={!hydrated || !canGoBack} onClick={() => router.history.back()}>
        <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        {t("Back")}
      </button>
      <button type="button" className={key} disabled={!hydrated || index >= max} onClick={() => router.history.forward()}>
        {t("Forward")}
        <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );
}
