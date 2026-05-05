// Fetch real market prices from CoinGecko (free, no auth required)
const COINGECKO_API = "https://api.coingecko.com/api/v3";

const SYMBOL_TO_COINGECKO_ID: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  BNB: "binancecoin",
  XRP: "ripple",
  SOL: "solana",
  ADA: "cardano",
  DOGE: "dogecoin",
  POLKADOT: "polkadot",
  LTC: "litecoin",
  LINK: "chainlink",
  USDC: "usd-coin",
  USDT: "tether",
  DAI: "dai",
  MATIC: "matic-network",
  AVAX: "avalanche-2",
  FTX: "ftx-token",
  AAVE: "aave",
  UNI: "uniswap",
};

export async function getMarketPrice(symbol: string): Promise<number | null> {
  try {
    // Extract base currency from pair (e.g., "BTC" from "BTC/USDT")
    const baseCurrency = symbol.split("/")[0].toUpperCase();
    const coingeckoId = SYMBOL_TO_COINGECKO_ID[baseCurrency];

    if (!coingeckoId) {
      console.warn(`No CoinGecko mapping for ${baseCurrency}`);
      return null;
    }

    const response = await fetch(
      `${COINGECKO_API}/simple/price?ids=${coingeckoId}&vs_currencies=usd`,
      {
        method: "GET",
        headers: {
          "Accept": "application/json",
        },
      }
    );

    if (!response.ok) {
      console.error(`CoinGecko API error: ${response.status}`);
      return null;
    }

    const data = await response.json();
    const price = data[coingeckoId]?.usd;

    if (!price) {
      console.warn(`No price data for ${coingeckoId}`);
      return null;
    }

    return price;
  } catch (error) {
    console.error("Market price fetch error:", error);
    return null;
  }
}

export async function getMultipleMarketPrices(
  symbols: string[]
): Promise<Record<string, number | null>> {
  const prices: Record<string, number | null> = {};

  // Batch requests to avoid rate limiting
  for (const symbol of symbols) {
    const price = await getMarketPrice(symbol);
    prices[symbol] = price;
    // Add delay between requests to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return prices;
}
