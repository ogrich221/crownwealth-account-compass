import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { HistoryNav } from "./HistoryNav";
import { Logo } from "./Logo";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-soft px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" aria-label="Crownwealth Bank home" className="inline-block">
            <Logo />
          </Link>
          <HistoryNav />
        </div>
        <div className="mt-8 rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-8">
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {subtitle ? <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {label}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
