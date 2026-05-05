import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { getMarketPrice } from "@/lib/market-price";
import { Decimal } from "@prisma/client/runtime/library";

interface BulkPairRequest {
  pairs: Array<{
    symbol: string;
    exchange: string;
    strategy: string;
    minInvestment: number;
    fetchLivePrice?: boolean; // If true, fetch real price from CoinGecko
    currentPrice?: number; // Manual price if not fetching live
  }>;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: "Only admins can create trading pairs" },
        { status: 403 }
      );
    }

    const body: BulkPairRequest = await request.json();

    // Validate input
    if (!Array.isArray(body.pairs) || body.pairs.length === 0) {
      return NextResponse.json(
        { error: "Pairs array is required and must not be empty" },
        { status: 400 }
      );
    }

    if (body.pairs.length > 100) {
      return NextResponse.json(
        { error: "Maximum 100 pairs can be added at once" },
        { status: 400 }
      );
    }

    const createdPairs = [];
    const errors = [];

    // Process each pair
    for (const pairData of body.pairs) {
      try {
        // Validate required fields
        if (!pairData.symbol || !pairData.exchange || !pairData.strategy || pairData.minInvestment === undefined) {
          errors.push({
            symbol: pairData.symbol,
            error: "Missing required fields (symbol, exchange, strategy, minInvestment)",
          });
          continue;
        }

        // Fetch live price if requested, otherwise use provided price
        let currentPrice = pairData.currentPrice;

        if (pairData.fetchLivePrice && !currentPrice) {
          const livePrice = await getMarketPrice(pairData.symbol);
          if (!livePrice) {
            errors.push({
              symbol: pairData.symbol,
              error: "Could not fetch live price from market. Please provide currentPrice manually.",
            });
            continue;
          }
          currentPrice = livePrice;
        }

        if (!currentPrice) {
          errors.push({
            symbol: pairData.symbol,
            error: "currentPrice is required if not fetching live price",
          });
          continue;
        }

        // Check if pair already exists
        const existingPairs: any[] = await prisma.$queryRaw`
          SELECT id FROM trading_pairs 
          WHERE symbol = ${pairData.symbol} 
            AND exchange = ${pairData.exchange} 
            AND strategy = ${pairData.strategy}
          LIMIT 1
        `;

        if (existingPairs.length > 0) {
          const existingPair = existingPairs[0];
          // Update existing pair
          await prisma.$executeRaw`
            UPDATE trading_pairs 
            SET "currentPrice" = ${currentPrice}, 
                "minInvestment" = ${pairData.minInvestment}, 
                "updatedAt" = NOW()
            WHERE id = ${existingPair.id}
          `;

          createdPairs.push({
            id: existingPair.id,
            symbol: pairData.symbol,
            exchange: pairData.exchange,
            strategy: pairData.strategy,
            currentPrice: currentPrice,
            status: "updated",
          });
        } else {
          // Create new pair
          await prisma.$executeRaw`
            INSERT INTO trading_pairs (id, symbol, exchange, strategy, "minInvestment", "currentPrice", "isActive", "isFavorite", "updatedAt")
            VALUES (gen_random_uuid()::text, ${pairData.symbol}, ${pairData.exchange}, ${pairData.strategy}, ${pairData.minInvestment}, ${currentPrice}, true, false, NOW())
          `;

          createdPairs.push({
            symbol: pairData.symbol,
            exchange: pairData.exchange,
            strategy: pairData.strategy,
            currentPrice: currentPrice,
            status: "created",
          });
        }
      } catch (error: any) {
        errors.push({
          symbol: pairData.symbol,
          error: error.message || "Failed to process pair",
        });
      }
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "BULK_TRADING_PAIRS_CREATE",
        description: `Bulk created/updated ${createdPairs.length} trading pairs`,
        changes: JSON.stringify({
          created: createdPairs.filter((p) => p.status === "created").length,
          updated: createdPairs.filter((p) => p.status === "updated").length,
          errors: errors.length,
        }),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully processed ${createdPairs.length} pairs${errors.length > 0 ? ` (${errors.length} errors)` : ""}`,
      data: {
        created: createdPairs.filter((p) => p.status === "created"),
        updated: createdPairs.filter((p) => p.status === "updated"),
        errors,
        summary: {
          total: body.pairs.length,
          successful: createdPairs.length,
          failed: errors.length,
        },
      },
    });
  } catch (error) {
    console.error("Bulk create trading pairs error:", error);
    return NextResponse.json(
      {
        error: "Failed to create trading pairs",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: "Only admins can view this data" },
        { status: 403 }
      );
    }

    // Get all distinct exchanges and strategies
    const pairs = await prisma.tradingPair.findMany({
      select: {
        exchange: true,
        strategy: true,
      },
      distinct: ["exchange", "strategy"],
    });

    const exchanges = [...new Set(pairs.map((p) => p.exchange))];
    const strategies = [...new Set(pairs.map((p) => p.strategy))];

    return NextResponse.json({
      success: true,
      metadata: {
        exchanges,
        strategies,
        supportedSymbols: Object.keys({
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
          AAVE: "aave",
          UNI: "uniswap",
        }),
      },
    });
  } catch (error) {
    console.error("Get trading pairs metadata error:", error);
    return NextResponse.json(
      { error: "Failed to fetch metadata" },
      { status: 500 }
    );
  }
}
