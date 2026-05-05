import { NextResponse } from "next/server";

interface CachedData {
  data: any;
  timestamp: number;
}

const CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes
let cache: CachedData | null = null;

async function fetchFearGreedIndex() {
  try {
    const response = await fetch("https://api.alternative.me/fng/?limit=1", {
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const data = await response.json();
    const entry = data?.data?.[0];
    if (!entry) return null;
    return {
      value: parseInt(entry.value),
      label: entry.value_classification,
      timestamp: new Date(parseInt(entry.timestamp) * 1000).toISOString(),
    };
  } catch (error) {
    console.error("Fear & Greed fetch error:", error);
    return null;
  }
}

async function fetchGlobalMarketData() {
  try {
    const response = await fetch(
      "https://api.coingecko.com/api/v3/global",
      {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const globalData = data?.data;
    if (!globalData) return null;
    return {
      totalMarketCap: globalData.total_market_cap?.usd || 0,
      total24hVolume: globalData.total_volume?.usd || 0,
      btcDominance: globalData.market_cap_percentage?.btc || 0,
      ethDominance: globalData.market_cap_percentage?.eth || 0,
      activeCryptocurrencies: globalData.active_cryptocurrencies || 0,
      marketCapChangePercentage24h:
        globalData.market_cap_change_percentage_24h_usd || 0,
    };
  } catch (error) {
    console.error("Global market data fetch error:", error);
    return null;
  }
}

export async function GET() {
  try {
    // Return cached data if valid
    if (cache && Date.now() - cache.timestamp < CACHE_DURATION_MS) {
      return NextResponse.json({ success: true, ...cache.data, cached: true });
    }

    const [fearGreed, globalMarket] = await Promise.all([
      fetchFearGreedIndex(),
      fetchGlobalMarketData(),
    ]);

    const result = {
      fearGreedIndex: fearGreed || {
        value: 0,
        label: "N/A",
        timestamp: new Date().toISOString(),
      },
      btcDominance: globalMarket?.btcDominance || 0,
      ethDominance: globalMarket?.ethDominance || 0,
      totalMarketCap: globalMarket?.totalMarketCap || 0,
      total24hVolume: globalMarket?.total24hVolume || 0,
      activeCryptocurrencies: globalMarket?.activeCryptocurrencies || 0,
      marketCapChangePercentage24h:
        globalMarket?.marketCapChangePercentage24h || 0,
    };

    // Update cache
    cache = { data: result, timestamp: Date.now() };

    return NextResponse.json({ success: true, ...result, cached: false });
  } catch (error) {
    console.error("Market sentiment error:", error);
    return NextResponse.json(
      { error: "Failed to fetch market sentiment data" },
      { status: 500 }
    );
  }
}
