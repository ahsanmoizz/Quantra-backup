import { PrismaClient, Prisma } from "@prisma/client";

const prisma = new PrismaClient();

// CoinGecko ID mapping for live price fetching
const SYMBOL_TO_COINGECKO: Record<string, string> = {
  "BTC/USDT": "bitcoin",
  "ETH/USDT": "ethereum",
  "BNB/USDT": "binancecoin",
  "SOL/USDT": "solana",
  "XRP/USDT": "ripple",
};

const EXCHANGES = ["BINANCE", "OKX", "BYBIT", "KUCOIN"];
const STRATEGIES = ["CYCLE", "ONE_SHOT", "STOP_MARGIN"];
const SYMBOLS = [
  { symbol: "BTC/USDT", minInvestment: 100 },
  { symbol: "ETH/USDT", minInvestment: 50 },
  { symbol: "BNB/USDT", minInvestment: 20 },
  { symbol: "SOL/USDT", minInvestment: 30 },
  { symbol: "XRP/USDT", minInvestment: 10 },
];

async function fetchPrice(symbol: string): Promise<number> {
  const geckoId = SYMBOL_TO_COINGECKO[symbol];
  if (!geckoId) return 1;

  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${geckoId}&vs_currencies=usd`
    );
    const data = await res.json();
    return data[geckoId]?.usd || 1;
  } catch {
    console.warn(`Failed to fetch price for ${symbol}, using fallback`);
    return 1;
  }
}

async function main() {
  console.log("🔄 Fetching live prices from CoinGecko...\n");

  // Fetch all prices first
  const prices: Record<string, number> = {};
  for (const s of SYMBOLS) {
    prices[s.symbol] = await fetchPrice(s.symbol);
    console.log(`  ${s.symbol}: $${prices[s.symbol].toLocaleString()}`);
    // Rate limit
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log("\n📦 Seeding trading pairs...\n");

  let created = 0;
  let updated = 0;
  let errors = 0;

  for (const exchange of EXCHANGES) {
    for (const strategy of STRATEGIES) {
      for (const { symbol, minInvestment } of SYMBOLS) {
        try {
          const existing = await prisma.tradingPair.findFirst({
            where: { symbol, exchange, strategy },
          });

          if (existing) {
            await prisma.tradingPair.update({
              where: { id: existing.id },
              data: {
                currentPrice: new Prisma.Decimal(prices[symbol]),
                minInvestment: new Prisma.Decimal(minInvestment),
                isActive: true,
              },
            });
            updated++;
          } else {
            await prisma.tradingPair.create({
              data: {
                symbol,
                exchange,
                strategy,
                currentPrice: new Prisma.Decimal(prices[symbol]),
                minInvestment: new Prisma.Decimal(minInvestment),
                isActive: true,
                isFavorite: false,
              },
            });
            created++;
          }
        } catch (err: any) {
          console.error(`  ❌ ${symbol} ${exchange} ${strategy}: ${err.message}`);
          errors++;
        }
      }
    }
    console.log(`  ✅ ${exchange}: done`);
  }

  console.log(`\n📊 Summary:`);
  console.log(`  Created: ${created}`);
  console.log(`  Updated: ${updated}`);
  console.log(`  Errors:  ${errors}`);
  console.log(`  Total:   ${created + updated + errors}`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
