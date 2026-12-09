import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { TrendingDown, TrendingUp, Unplug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SectionHeading } from "@/components/site/Section";
import { getMarkets } from "@/lib/markets.functions";
import { cn } from "@/lib/utils";

interface Asset {
  id: string;
  name: string;
  group: string;
  price: number | null;
  change: number | null;
  spark: number[];
  decimals: number;
  prefix: string;
}

const UNCONNECTED: Asset[] = [
  { id: "gold", name: "Gold", group: "Metals", price: null, change: null, spark: [], decimals: 2, prefix: "$" },
  { id: "silver", name: "Silver", group: "Metals", price: null, change: null, spark: [], decimals: 2, prefix: "$" },
  { id: "stocks", name: "Stocks", group: "Equities", price: null, change: null, spark: [], decimals: 2, prefix: "$" },
];

function fmt(asset: Asset): string {
  if (asset.price === null) return "Not connected";
  return `${asset.prefix}${asset.price.toLocaleString("en-US", { minimumFractionDigits: asset.decimals, maximumFractionDigits: asset.decimals })}`;
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted-foreground">—</span>;
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", up ? "text-success" : "text-destructive")}>
      <Icon className="size-3.5" aria-hidden="true" />
      {up ? "+" : ""}
      {value.toFixed(2)}%
    </span>
  );
}

function OrderTicket({ side, asset }: { side: "Buy" | "Sell"; asset: Asset }) {
  const [amount, setAmount] = useState("");
  const usd = Number(amount);
  const units = asset.price && usd > 0 ? usd / asset.price : null;
  return (
    <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
      <div className="space-y-1.5">
        <Label htmlFor={`${side}-amount`}>Amount in USD</Label>
        <Input
          id={`${side}-amount`}
          inputMode="decimal"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {units !== null
          ? `≈ ${units.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${asset.name} at the indicative price`
          : `Enter an amount to see an estimate for ${asset.name}.`}
      </p>
      <Button type="submit" disabled className="h-11 w-full rounded-full">
        {side} {asset.name}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Trading is not open yet. Orders will be enabled once a licensed trading partner is
        connected. Prices are indicative and not a quote.
      </p>
    </form>
  );
}

export function Invest() {
  const fetchMarkets = useServerFn(getMarkets);
  const { data, isPending } = useQuery({
    queryKey: ["markets"],
    queryFn: () => fetchMarkets(),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
  const [selectedId, setSelectedId] = useState("bitcoin");

  const assets: Asset[] = [
    ...(data?.crypto ?? []).map((c) => ({
      id: c.id, name: c.name, group: `${c.symbol} · Crypto`, price: c.price, change: c.change24h, spark: c.spark, decimals: 2, prefix: "$",
    })),
    ...UNCONNECTED,
    ...(data?.forex?.rates ?? []).map((r) => ({
      id: r.pair, name: r.pair, group: "Forex · daily reference rate", price: r.rate, change: null, spark: [], decimals: 4, prefix: "",
    })),
  ];
  const selected = assets.find((a) => a.id === selectedId) ?? assets[0];
  const sparkData = (selected?.spark ?? []).map((price, i) => ({ i, price }));
  const first = selected?.spark[0];
  const last = selected?.spark.at(-1);
  const weekChange = first && last ? ((last - first) / first) * 100 : null;

  return (
    <section id="invest" className="bg-soft py-20">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow="Markets"
          title="Trade Crypto, Stocks, Gold and Forex."
          description="Explore financial markets and monitor your investment portfolio from one convenient platform."
        />
        <div className="reveal mt-12 grid gap-5 lg:grid-cols-[1fr_1.35fr]">
          <div className="rounded-3xl border border-border bg-card p-3 shadow-soft">
            {isPending ? (
              <div className="space-y-2 p-2" aria-label="Loading market prices">
                {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
              </div>
            ) : (
              <ul>
                {assets.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(a.id)}
                      aria-pressed={a.id === selected?.id}
                      className={cn(
                        "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors",
                        a.id === selected?.id ? "bg-accent" : "hover:bg-secondary",
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-foreground">{a.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">{a.group}</span>
                      </span>
                      <span className="text-right">
                        <span className={cn("block text-sm font-semibold", a.price === null && "font-normal text-muted-foreground")}>
                          {fmt(a)}
                        </span>
                        <Change value={a.change} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="px-4 pb-2 pt-3 text-[11px] leading-relaxed text-muted-foreground">
              {data?.crypto ? "Crypto prices from CoinGecko. " : "Crypto prices are unavailable right now. "}
              {data?.forex ? `Forex: European Central Bank reference rates for ${data.forex.date}. ` : "Forex rates are unavailable right now. "}
              Gold, silver and stock price feeds are not connected yet.
            </p>
          </div>

          {selected ? (
            <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{selected.group}</p>
                  <h3 className="truncate text-xl font-extrabold">{selected.name}</h3>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-extrabold">{fmt(selected)}</p>
                  <Change value={selected.change} />
                </div>
              </div>
              <div className="mt-4 h-44">
                {sparkData.length > 1 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                      <defs>
                        <linearGradient id="spark" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="var(--primary)" stopOpacity={0.35} />
                          <stop offset="1" stopColor="var(--primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <YAxis hide domain={["dataMin", "dataMax"]} />
                      <Tooltip
                        formatter={(v) => [`$${Number(v).toLocaleString("en-US", { maximumFractionDigits: 2 })}`, "Price"]}
                        labelFormatter={() => "Last 7 days"}
                        contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }}
                      />
                      <Area isAnimationActive={false} type="monotone" dataKey="price" stroke="var(--primary)" strokeWidth={2} fill="url(#spark)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="grid h-full place-items-center rounded-2xl border border-dashed border-input text-center">
                    <div className="px-6">
                      <Unplug className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        {selected.price === null
                          ? "This price feed is not connected yet."
                          : "A chart is not available for daily reference rates."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
              {weekChange !== null ? (
                <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  7-day trend <Change value={weekChange} />
                </p>
              ) : null}
              <Tabs defaultValue="buy" className="mt-5">
                <TabsList className="grid w-full grid-cols-2 rounded-full">
                  <TabsTrigger value="buy" className="rounded-full">Buy</TabsTrigger>
                  <TabsTrigger value="sell" className="rounded-full">Sell</TabsTrigger>
                </TabsList>
                <TabsContent value="buy" className="pt-3"><OrderTicket side="Buy" asset={selected} /></TabsContent>
                <TabsContent value="sell" className="pt-3"><OrderTicket side="Sell" asset={selected} /></TabsContent>
              </Tabs>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
