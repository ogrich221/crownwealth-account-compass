export interface DailyArticle {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
  image_url: string | null;
  created_at: string;
}

interface ArticleSeed {
  id: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
}

const DAILY_POOL: ArticleSeed[] = [
  {
    id: "00000000-0000-4000-8000-000000000101",
    title: "Five habits that make saving automatic",
    category: "Savings tips",
    excerpt: "Small routines that help your balance grow without thinking about it.",
    body: "Start with a goal you can name, pay yourself first on payday, round up everyday spending, review subscriptions every quarter, and celebrate each milestone you reach.",
  },
  {
    id: "00000000-0000-4000-8000-000000000102",
    title: "Instant spending alerts and card freeze controls",
    category: "Product news",
    excerpt: "New real-time notifications and one-tap card controls are live in your dashboard.",
    body: "Every card transaction now triggers an instant alert in your activity feed. If you ever misplace your card, freeze it in one tap from Card Management and unfreeze it just as quickly when found.",
  },
  {
    id: "00000000-0000-4000-8000-000000000103",
    title: "Keeping your PIN and password safe",
    category: "Digital security",
    excerpt: "Simple steps that stop the most common account takeovers.",
    body: "Never share your transaction PIN, use a unique password you use nowhere else, and be cautious of urgent messages asking you to move funds. Crownwealth Bank will never ask for your PIN by email or phone.",
  },
  {
    id: "00000000-0000-4000-8000-000000000104",
    title: "The 50/30/20 check-in for monthly cash flow",
    category: "Financial planning",
    excerpt: "A fast weekly habit to keep essentials, lifestyle, and savings in balance.",
    body: "Group your monthly outflows into essentials, flexible spending, and savings goals. Reviewing those three totals once a week takes five minutes and prevents end-of-month surprises.",
  },
  {
    id: "00000000-0000-4000-8000-000000000105",
    title: "Multi-language banking across 10 supported languages",
    category: "Product news",
    excerpt: "Switch your Crownwealth experience seamlessly from the homepage language selector.",
    body: "Our language selector now supports 10 localized languages including English, Spanish, French, German, Portuguese, Italian, Dutch, Arabic, Chinese, and Japanese—with automatic right-to-left layout support for Arabic.",
  },
  {
    id: "00000000-0000-4000-8000-000000000106",
    title: "How to spot and pause unused subscriptions",
    category: "Money tips",
    excerpt: "Audit recurring charges in minutes and redirect the savings to your goals.",
    body: "Filter your transaction history for recurring monthly charges, cancel services you haven't used in 30 days, and route that exact monthly amount into a dedicated Crownwealth Savings Goal.",
  },
  {
    id: "00000000-0000-4000-8000-000000000107",
    title: "Understanding transfer limits and anomaly holds",
    category: "Digital security",
    excerpt: "Why large or unusual transfers pause briefly for extra protection.",
    body: "To protect your balance, transfers above review thresholds or with unusual patterns are held for administrator verification. You can track every pending or completed item live in Transaction History.",
  },
  {
    id: "00000000-0000-4000-8000-000000000108",
    title: "Building an emergency buffer one payday at a time",
    category: "Savings tips",
    excerpt: "Start with a one-month cushion before aiming for three to six months.",
    body: "Big savings targets feel daunting at zero. Setting your first Savings Goal to a single month of essential expenses creates momentum and gives you immediate peace of mind.",
  },
  {
    id: "00000000-0000-4000-8000-000000000109",
    title: "Faster bill payments across 20+ everyday categories",
    category: "Product news",
    excerpt: "Pay utilities, mobile data, tuition, and insurance from one unified screen.",
    body: "From electricity and internet to education and healthcare, Crownwealth organizes your billers by category with saved references and instant PIN-protected confirmation.",
  },
  {
    id: "00000000-0000-4000-8000-000000000110",
    title: "Comparing Everyday, Premium, and Elite account tiers",
    category: "Financial education",
    excerpt: "Choose the transaction limits and card benefits that fit your routine.",
    body: "Everyday Accounts carry zero monthly maintenance fees, while Premium and Elite tiers unlock higher per-transaction limits, priority support, and metal-style or invitation card designs.",
  },
  {
    id: "00000000-0000-4000-8000-000000000111",
    title: "How to read a market chart without the jargon",
    category: "Investment information",
    excerpt: "A plain-language guide to timeframes, price direction, and volatility.",
    body: "Always check the chart timeframe first, then look at the overall direction and how sharply the line moves. Short-term swings look dramatic zoomed in, so compare daily and monthly views together.",
  },
  {
    id: "00000000-0000-4000-8000-000000000112",
    title: "Zero-fee transfers between Crownwealth accounts",
    category: "Product news",
    excerpt: "Send funds to family, friends, or business partners with transparent pricing.",
    body: "Transfers between Crownwealth Bank accounts carry zero transfer fees across every tier. Enter the recipient's CW account number, confirm with your PIN, and track settlement in real time.",
  },
];

function utcDayIndex(now: Date): number {
  return Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000);
}

/** Returns a deterministic daily-rotating set of Money Tips and Product News articles. */
export function getDailyNewsArticles(now = new Date(), count = 6): DailyArticle[] {
  const day = utcDayIndex(now);
  const startOffset = (day * 3) % DAILY_POOL.length;
  const baseMidnightUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 9, 0, 0);

  const selected: DailyArticle[] = [];
  for (let i = 0; i < Math.min(count, DAILY_POOL.length); i += 1) {
    const seed = DAILY_POOL[(startOffset + i) % DAILY_POOL.length];
    if (!seed) continue;
    // Stagger timestamps by 1 day/hour so today's lead story shows today's date
    const publishedAt = new Date(baseMidnightUtc - i * 86_400_000).toISOString();
    selected.push({
      ...seed,
      image_url: null,
      created_at: publishedAt,
    });
  }
  return selected;
}

export function findDailyArticleById(id: string, now = new Date()): DailyArticle | null {
  const idx = DAILY_POOL.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  const seed = DAILY_POOL[idx];
  if (!seed) return null;
  const baseMidnightUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 9, 0, 0);
  return {
    ...seed,
    image_url: null,
    created_at: new Date(baseMidnightUtc).toISOString(),
  };
}
