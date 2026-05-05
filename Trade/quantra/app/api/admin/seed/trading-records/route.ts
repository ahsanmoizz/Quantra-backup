import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { Decimal } from "@prisma/client/runtime/library";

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
        { error: "Only admins can seed data" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, count = 50 } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    // Get target user
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "Target user not found" },
        { status: 404 }
      );
    }

    // Get all trading pairs
    const pairs = await prisma.tradingPair.findMany({
      take: 20,
    });

    if (pairs.length === 0) {
      return NextResponse.json(
        { error: "No trading pairs found. Create pairs first." },
        { status: 400 }
      );
    }

    const createdRecords = [];
    const now = new Date();

    // Generate realistic dummy trades
    for (let i = 0; i < Math.min(count, 100); i++) {
      const pair = pairs[Math.floor(Math.random() * pairs.length)];
      const direction = Math.random() > 0.5 ? "LONG" : "SHORT";
      const quantity = new Decimal((Math.random() * 10 + 0.5).toFixed(8));
      const entryPrice = new Decimal(
        (pair.currentPrice.toNumber() * (0.95 + Math.random() * 0.1)).toFixed(8)
      );
      const exitPrice = new Decimal(
        (
          entryPrice.toNumber() *
          (0.98 + Math.random() * 0.06)
        ).toFixed(8)
      );

      // Calculate realistic profit/loss
      let profit: Decimal;
      if (direction === "LONG") {
        profit = exitPrice.minus(entryPrice).times(quantity);
      } else {
        profit = entryPrice.minus(exitPrice).times(quantity);
      }

      // Add some randomness - 60% winning trades, 40% losing
      if (Math.random() > 0.6) {
        profit = profit.times(-1);
      }

      // Create trade with date spread across last 90 days
      const daysAgo = Math.floor(Math.random() * 90);
      const tradeDate = new Date(now);
      tradeDate.setDate(tradeDate.getDate() - daysAgo);
      tradeDate.setHours(
        Math.floor(Math.random() * 24),
        Math.floor(Math.random() * 60),
        Math.floor(Math.random() * 60)
      );

      const record = await prisma.tradeRecord.create({
        data: {
          userId,
          pairId: pair.id,
          direction,
          entryPrice,
          exitPrice,
          quantity,
          profit,
          status: "CLOSED",
          createdAt: tradeDate,
          updatedAt: tradeDate,
        },
      });

      // Keep user-facing history table in sync.
      await prisma.tradingRecord.create({
        data: {
          userId,
          pairId: pair.id,
          direction: direction === "SHORT" ? "SELL" : "BUY",
          price: entryPrice,
          quantity,
          profit,
          createdAt: tradeDate,
        },
      });

      createdRecords.push({
        id: record.id,
        pair: pair.symbol,
        direction: record.direction,
        entryPrice: entryPrice.toNumber(),
        exitPrice: exitPrice.toNumber(),
        quantity: quantity.toNumber(),
        profit: profit.toNumber(),
        date: tradeDate.toISOString(),
      });
    }

    // Calculate stats
    const totalProfit = createdRecords.reduce(
      (sum, r) => sum + r.profit,
      0
    );
    const winCount = createdRecords.filter((r) => r.profit > 0).length;
    const lossCount = createdRecords.filter((r) => r.profit < 0).length;
    const winRate = createdRecords.length > 0
      ? ((winCount / createdRecords.length) * 100).toFixed(2)
      : "0";

    return NextResponse.json({
      success: true,
      message: `Created ${createdRecords.length} dummy trading records`,
      data: {
        recordsCreated: createdRecords.length,
        stats: {
          totalProfit: totalProfit.toFixed(2),
          winCount,
          lossCount,
          winRate: `${winRate}%`,
          avgProfitPerTrade: (totalProfit / createdRecords.length).toFixed(2),
        },
        sample: createdRecords.slice(0, 5),
      },
    });
  } catch (error) {
    console.error("Seed trading records error:", error);
    return NextResponse.json(
      {
        error: "Failed to seed trading records",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
