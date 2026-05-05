import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify admin
    const admin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true },
    });
    if (!admin?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ALL";
    const search = searchParams.get("search") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { user: { email: { contains: search, mode: "insensitive" } } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { pair: { symbol: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [trades, total] = await Promise.all([
      prisma.tradeRecord.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true } },
          pair: { select: { symbol: true, exchange: true, strategy: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.tradeRecord.count({ where }),
    ]);

    const formattedTrades = trades.map((t) => ({
      tradeRecordId: t.id,
      userId: t.userId,
      userEmail: t.user.email,
      userName: t.user.name || "N/A",
      pair: t.pair.symbol,
      exchange: t.pair.exchange,
      strategy: t.pair.strategy,
      direction: t.direction,
      entryPrice: t.entryPrice.toNumber(),
      quantity: t.quantity.toNumber(),
      investedAmount: t.entryPrice.toNumber() * t.quantity.toNumber(),
      currentProfit: t.profit.toNumber(),
      status: t.status,
      createdAt: t.createdAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      trades: formattedTrades,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin trade profits GET error:", error);
    return NextResponse.json({ error: "Failed to fetch trades" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const admin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true },
    });
    if (!admin?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { tradeRecordId, profit } = body;

    if (!tradeRecordId || profit === undefined || profit === null) {
      return NextResponse.json({ error: "tradeRecordId and profit are required" }, { status: 400 });
    }

    const parsedProfit = parseFloat(profit);
    if (isNaN(parsedProfit)) {
      return NextResponse.json({ error: "Invalid profit value" }, { status: 400 });
    }

    const tradeRecord = await prisma.tradeRecord.findUnique({
      where: { id: tradeRecordId },
      include: { pair: true, user: true },
    });

    if (!tradeRecord) {
      return NextResponse.json({ error: "Trade record not found" }, { status: 404 });
    }

    const investedAmount = tradeRecord.entryPrice.toNumber() * tradeRecord.quantity.toNumber();

    await prisma.$transaction(async (tx) => {
      // 1) Update TradeRecord with admin-assigned profit, close it
      await tx.tradeRecord.update({
        where: { id: tradeRecordId },
        data: {
          profit: new Decimal(parsedProfit),
          exitPrice: tradeRecord.pair.currentPrice,
          status: "CLOSED",
        },
      });

      // 2) Find and update the matching TradingRecord (user-facing)
      const tradingRecord = await tx.tradingRecord.findFirst({
        where: {
          userId: tradeRecord.userId,
          pairId: tradeRecord.pairId,
          profit: new Decimal(0),
        },
        orderBy: { createdAt: "desc" },
      });

      if (tradingRecord) {
        await tx.tradingRecord.update({
          where: { id: tradingRecord.id },
          data: { profit: new Decimal(parsedProfit) },
        });
      } else {
        // Backfill user-facing history when old/seed flows created only trade_records.
        await tx.tradingRecord.create({
          data: {
            userId: tradeRecord.userId,
            pairId: tradeRecord.pairId,
            direction:
              tradeRecord.direction === "SELL" || tradeRecord.direction === "SHORT"
                ? "SELL"
                : "BUY",
            price: tradeRecord.entryPrice,
            quantity: tradeRecord.quantity,
            profit: new Decimal(parsedProfit),
          },
        });
      }

      // 3) Credit user profit balance (only if positive)
      if (parsedProfit > 0) {
        await tx.user.update({
          where: { id: tradeRecord.userId },
          data: { profitBalance: { increment: new Decimal(parsedProfit) } },
        });
      }

      // 4) Return the invested amount back to deposit balance
      await tx.user.update({
        where: { id: tradeRecord.userId },
        data: { depositBalance: { increment: new Decimal(investedAmount) } },
      });

      // 5) Create notification
      await tx.notification.create({
        data: {
          userId: tradeRecord.userId,
          title: "Trade Completed",
          message: `Your trade on ${tradeRecord.pair.symbol} has been completed. Profit: $${parsedProfit.toFixed(2)}`,
          type: parsedProfit >= 0 ? "SUCCESS" : "WARNING",
        },
      });

      // 6) Create transaction record
      await tx.transaction.create({
        data: {
          userId: tradeRecord.userId,
          type: "PROFIT",
          amount: new Decimal(Math.abs(parsedProfit)),
          description: `Trade profit on ${tradeRecord.pair.symbol} (${tradeRecord.pair.exchange})`,
          status: "COMPLETED",
          reference: tradeRecordId,
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: `Profit of $${parsedProfit.toFixed(2)} assigned to trade successfully`,
    });
  } catch (error) {
    console.error("Admin trade profits PUT error:", error);
    return NextResponse.json({ error: "Failed to assign profit" }, { status: 500 });
  }
}
