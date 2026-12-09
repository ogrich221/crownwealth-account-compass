import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const coinSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    symbol: z.string(),
    current_price: z.number(),
    price_change_percentage_24h: z.number().nullable(),
    sparkline_in_7d: z.object({ price: z.array(z.number()) }).optional(),
  }),
);
const fxSchema = z.object({ date: z.string(), rates: z.record(z.string(), z.number()) });

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

/** Real market data only. A source that fails comes back as null and the page says so. */
export const getMarkets = createServerFn({ method: "GET" }).handler(async () => {
  const [coins, fx] = await Promise.allSettled([
    getJson(
      "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum&sparkline=true&price_change_percentage=24h",
    ),
    getJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR,GBP,JPY,CAD"),
  ]);
  if (coins.status === "rejected") console.error("coingecko", coins.reason);
  if (fx.status === "rejected") console.error("frankfurter", fx.reason);

  const parsedCoins = coins.status === "fulfilled" ? coinSchema.safeParse(coins.value) : null;
  const parsedFx = fx.status === "fulfilled" ? fxSchema.safeParse(fx.value) : null;

  return {
    crypto: parsedCoins?.success
      ? parsedCoins.data.map((c) => ({
          id: c.id,
          name: c.name,
          symbol: c.symbol.toUpperCase(),
          price: c.current_price,
          change24h: c.price_change_percentage_24h,
          // 7 days of hourly prices, thinned to one point every 4 hours
          spark: (c.sparkline_in_7d?.price ?? []).filter((_, i) => i % 4 === 0),
        }))
      : null,
    forex: parsedFx?.success
      ? {
          date: parsedFx.data.date,
          rates: Object.entries(parsedFx.data.rates).map(([code, rate]) => ({
            pair: `USD/${code}`,
            rate,
          })),
        }
      : null,
    fetchedAt: new Date().toISOString(),
  };
});
