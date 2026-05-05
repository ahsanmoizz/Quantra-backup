import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { Decimal } from "@prisma/client/runtime/library";

const NETWORKS = ["TRC20", "ERC20", "BEP20"] as const;
type Network = (typeof NETWORKS)[number];

function keyForNetwork(network: Network) {
  return `DEPOSIT_${network}_ADDRESS` as const;
}

async function getSettlementWallet() {
  const keys = [
    "TRADE_SETTLEMENT_NETWORK",
    ...NETWORKS.map(keyForNetwork),
  ];

  const rows = await prisma.platformSetting.findMany({
    where: { key: { in: keys } },
  });

  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const networkRaw = (byKey.get("TRADE_SETTLEMENT_NETWORK") || "TRC20").trim().toUpperCase();
  const network: Network = NETWORKS.includes(networkRaw as Network)
    ? (networkRaw as Network)
    : "TRC20";

  const address = (byKey.get(keyForNetwork(network)) || "").trim();
  return { network, address: address || null };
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

    const body = await request.json();
    const { pairId, amount, direction } = body;

    // Validate input
    if (!pairId || amount === undefined || amount === null) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json(
        { error: "Invalid amount" },
        { status: 400 }
      );
    }

    const tradeDirection = typeof direction === "string" ? direction.toUpperCase() : "BUY";
    const allowedDirections = new Set(["BUY", "SELL", "LONG", "SHORT"]);
    if (!allowedDirections.has(tradeDirection)) {
      return NextResponse.json(
        { error: "Invalid direction" },
        { status: 400 }
      );
    }

    // Get the trading pair
    const tradingPair = await prisma.tradingPair.findUnique({
      where: { id: pairId },
    });

    if (!tradingPair) {
      return NextResponse.json(
        { error: "Trading pair not found" },
        { status: 404 }
      );
    }

    if (!tradingPair.isActive) {
      return NextResponse.json(
        { error: "Trading pair is inactive" },
        { status: 400 }
      );
    }

    // Check minimum investment
    if (parsedAmount < tradingPair.minInvestment.toNumber()) {
      return NextResponse.json(
        { error: `Minimum investment is $${tradingPair.minInvestment.toNumber()}` },
        { status: 400 }
      );
    }

    const { network: settlementNetwork, address: settlementAddress } = await getSettlementWallet();
    if (!settlementAddress) {
      return NextResponse.json(
        { error: `Platform wallet address not configured for ${settlementNetwork}` },
        { status: 400 }
      );
    }

    const qty = new Decimal(parsedAmount).dividedBy(tradingPair.currentPrice);
    const historyDirection = tradeDirection === "SELL" || tradeDirection === "SHORT" ? "SELL" : "BUY";

    const result = await prisma.$transaction(async (tx) => {
      // Deduct balance atomically (prevents race conditions)
      const updated = await tx.user.updateMany({
        where: {
          id: session.user.id,
          isBanned: false,
          depositBalance: { gte: new Decimal(parsedAmount) },
        },
        data: {
          depositBalance: { decrement: new Decimal(parsedAmount) },
        },
      });

      if (updated.count !== 1) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      // Create detailed trade record (includes adminWallet attribution)
      const trade = await tx.tradeRecord.create({
        data: {
          userId: session.user.id,
          pairId,
          direction: tradeDirection,
          entryPrice: tradingPair.currentPrice,
          exitPrice: tradingPair.currentPrice,
          quantity: qty,
          profit: new Decimal(0),
          status: "ACTIVE",
          adminWallet: settlementAddress,
        },
      });

      // Create record used by Trading Records page
      const tradingRecord = await tx.tradingRecord.create({
        data: {
          userId: session.user.id,
          pairId,
          direction: historyDirection,
          price: tradingPair.currentPrice,
          quantity: qty,
          profit: new Decimal(0),
        },
      });

      await tx.transaction.create({
        data: {
          userId: session.user.id,
          type: "TRADE",
          amount: new Decimal(parsedAmount),
          description: `Trade on ${tradingPair.symbol} via ${tradingPair.exchange} using ${tradingPair.strategy} strategy (settlement: ${settlementNetwork})`,
          status: "COMPLETED",
          reference: trade.id,
        },
      });

      await tx.notification.create({
        data: {
          userId: session.user.id,
          title: "Trade Executed",
          message: `Your trade on ${tradingPair.symbol} for $${parsedAmount} has been executed. Quantity: ${qty.toFixed(8)}`,
          type: "INFO",
        },
      });

      return { trade, tradingRecord };
    });

    return NextResponse.json({
      success: true,
      message: "Trade executed successfully",
      trade: {
        id: result.trade.id,
        symbol: tradingPair.symbol,
        amount: parsedAmount,
        entryPrice: tradingPair.currentPrice.toNumber(),
        quantity: qty.toNumber(),
        strategy: tradingPair.strategy,
        exchange: tradingPair.exchange,
        status: result.trade.status,
        adminWallet: settlementAddress,
        createdAt: result.trade.createdAt,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json(
        { error: "Insufficient balance" },
        { status: 400 }
      );
    }
    console.error("Trade execution error:", error);
    return NextResponse.json(
      { error: "Failed to execute trade" },
      { status: 500 }
    );
  }
}
