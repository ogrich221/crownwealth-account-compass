import { useState } from "react";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionHeading } from "@/components/site/Section";
import { iconFor } from "@/lib/icons";
import { formatMoney, parseAmountToCents } from "@/lib/money";
import type { SiteData } from "@/lib/site.functions";

type Bill = SiteData["bills"][number];

function BillFlow({ bill }: { bill: Bill }) {
  const [step, setStep] = useState<"details" | "review">("details");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const cents = parseAmountToCents(amount);

  if (step === "review" && cents !== null) {
    return (
      <div className="space-y-4">
        <dl className="space-y-2 rounded-2xl bg-secondary p-4 text-sm">
          {[
            ["Category", bill.name],
            [bill.field_label, reference],
            ["Amount", formatMoney(cents)],
          ].map(([k, v]) => (
            <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft p-3 text-xs leading-relaxed">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <p>
            Bill payments are not switched on yet. Crownwealth Bank must connect a licensed
            payment provider before it can pay billers, so nothing will be charged.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="rounded-full" onClick={() => setStep("details")}>
            <ArrowLeft /> Back
          </Button>
          <Button disabled className="rounded-full">Confirm with PIN</Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (reference.trim().length < 3) return setError(`Enter your ${bill.field_label.toLowerCase()}.`);
        if (cents === null) return setError("Enter a valid amount.");
        setError(null);
        setStep("review");
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="bill-ref">{bill.field_label}</Label>
        <Input id="bill-ref" value={reference} maxLength={40} onChange={(e) => setReference(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="bill-amount">Amount (USD)</Label>
        <Input id="bill-amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" className="h-11 w-full rounded-full bg-brand">Review payment</Button>
    </form>
  );
}

export function Bills({ bills }: { bills: SiteData["bills"] }) {
  const [open, setOpen] = useState<Bill | null>(null);
  return (
    <section id="bills" className="bg-background py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow="Bill payment centre"
          title={`${bills.length} Bill Categories, One Tap Away.`}
          description="Pick a category, enter your details, review and confirm."
        />
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {bills.map((b) => {
            const Icon = iconFor(b.icon);
            return (
              <li key={b.id} className="reveal">
                <button
                  type="button"
                  onClick={() => setOpen(b)}
                  className="flex h-full w-full flex-col items-center gap-3 rounded-2xl border border-border bg-card px-3 py-5 text-center shadow-soft transition-all duration-200 hover:-translate-y-1 hover:border-primary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-foreground">{b.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <Dialog open={open !== null} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pay {open?.name}</DialogTitle>
            <DialogDescription>Enter your details, then review before confirming.</DialogDescription>
          </DialogHeader>
          {open ? <BillFlow key={open.id} bill={open} /> : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
