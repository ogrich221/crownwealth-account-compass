import { createFileRoute } from "@tanstack/react-router";
import { LineChart } from "lucide-react";
import { Invest } from "@/components/home/Invest";

export const Route = createFileRoute("/_authenticated/dashboard/invest")({
  staticData: { sitemap: false },
  component: InvestPage,
});

function InvestPage() {
  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-6 shadow-soft">
        <h1 className="text-2xl font-extrabold">Investment Portfolio</h1>
        <div className="mt-4 rounded-2xl border border-dashed border-input p-8 text-center">
          <LineChart className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold">You have no holdings</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Buying and selling opens once a licensed trading partner is connected. Until then you can follow market prices below.
          </p>
        </div>
      </section>
      <div className="overflow-hidden rounded-3xl border border-border">
        <Invest />
      </div>
    </>
  );
}
