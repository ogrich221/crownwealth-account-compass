import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";

interface ApprovalPendingCardProps {
  status: "pending" | "incomplete";
  fullName?: string | null | undefined;
  email?: string | null | undefined;
  checking?: boolean;
  onCheckStatus: () => void;
  onSignOut: () => void;
}

const STEPS = [
  { label: "Profile registered", done: true },
  { label: "Admin approval", active: true },
  { label: "Dashboard unlocked", done: false },
];

export function ApprovalPendingCard({
  status,
  fullName,
  email,
  checking = false,
  onCheckStatus,
  onSignOut,
}: ApprovalPendingCardProps) {
  const isIncomplete = status === "incomplete";
  const firstName = fullName?.trim().split(/\s+/)[0];

  return (
    <section
      aria-label="Account approval status"
      className="mx-auto my-6 max-w-2xl overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
    >
      <div className="border-b border-border bg-gradient-to-br from-brand/10 via-primary/5 to-transparent px-6 py-7 text-center sm:px-10">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-background/80 px-3.5 py-1 text-xs font-semibold text-primary shadow-sm">
          <Clock className="size-3.5 animate-pulse" aria-hidden="true" />
          {isIncomplete ? "Application Incomplete" : "Awaiting Administrator Approval"}
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          {isIncomplete
            ? "Finish Your Account Setup"
            : firstName
              ? `Welcome, ${firstName} — Your Account Is Under Review`
              : "Your Account Is Awaiting Approval"}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
          {isIncomplete
            ? "A few onboarding steps remain before our team can review your profile. Complete your application so an administrator can approve and activate your Crownwealth Bank dashboard."
            : "Thank you for choosing Crownwealth Bank. For your security, every new account goes through an administrator verification check before balances, cards, and transfers are unlocked."}
        </p>
      </div>

      <div className="space-y-6 px-6 py-7 sm:px-10">
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.label}
              className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-semibold ${
                step.done
                  ? "border-success/30 bg-success/10 text-foreground"
                  : step.active
                    ? "border-primary/40 bg-primary/5 text-primary"
                    : "border-border bg-secondary/40 text-muted-foreground"
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
              ) : step.active ? (
                <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Lock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span>
                {index + 1}. {step.label}
              </span>
            </li>
          ))}
        </ol>

        <div className="rounded-2xl border border-border bg-secondary/40 p-4 text-left text-xs leading-relaxed text-muted-foreground">
          <p className="font-semibold text-foreground">What happens next?</p>
          <p className="mt-1">
            An administrator is reviewing{email ? ` (${email})` : " your registration"}. Once approved, your personal
            account number is issued automatically and full dashboard access opens immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {isIncomplete ? (
            <Button asChild className="h-11 rounded-full bg-brand px-7 shadow-elegant">
              <Link to="/open-account">Continue application</Link>
            </Button>
          ) : null}
          <Button
            type="button"
            variant={isIncomplete ? "outline" : "default"}
            className={isIncomplete ? "h-11 rounded-full px-6" : "h-11 rounded-full bg-brand px-7 shadow-elegant"}
            disabled={checking}
            onClick={onCheckStatus}
          >
            <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
            {checking ? "Checking status…" : "Check approval status"}
          </Button>
          <Button type="button" variant="ghost" className="h-11 rounded-full px-5" onClick={onSignOut}>
            Sign out
          </Button>
        </div>
      </div>
    </section>
  );
}
