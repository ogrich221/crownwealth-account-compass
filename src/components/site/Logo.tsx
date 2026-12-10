import { useId } from "react";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  // A unique id per mark: a shared one stops painting when another copy on the page is hidden.
  const gradient = useId();
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--primary-glow)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${gradient})`} />
      <path d="M14 24l9 9 9-15 9 15 9-9-4 20H18z" fill="var(--primary-foreground)" />
      <rect x="18" y="47" width="28" height="4" rx="2" fill="var(--primary-foreground)" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 sm:gap-2.5", className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[13px] font-extrabold tracking-[0.1em] sm:text-[15px] sm:tracking-[0.14em]",
            inverted ? "text-navy-foreground" : "text-foreground",
          )}
        >
          CROWNWEALTH
        </span>
        <span
          className={cn(
            "mt-1 text-[9px] font-semibold tracking-[0.42em]",
            inverted ? "text-navy-foreground/70" : "text-muted-foreground",
          )}
        >
          BANK
        </span>
      </span>
    </span>
  );
}
