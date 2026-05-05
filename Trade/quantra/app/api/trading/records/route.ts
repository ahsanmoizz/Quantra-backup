import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const direction = searchParams.get("direction");
    const pairId = searchParams.get("pairId");
    const search = searchParams.get("search");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      userId: session.user.id,
    };

    if (direction && direction !== "ALL") {
      where.direction = direction;
    }

    if (pairId && pairId !== "ALL") {
      where.pairId = pairId;
    }

    if (search) {
      where.OR = [
        {
          pair: {
            symbol: {
              contains: search,
              mode: "insensitive",
            },
          },
        },
      ];
    }

    // Get total count
    const total = await prisma.tradingRecord.count({ where });

    // Get trading records with pagination and sorting
    const records = await prisma.tradingRecord.findMany({
      where,
      include: {
        pair: {
          select: {
            symbol: true,
            exchange: true,
          },
        },
      },
      orderBy: {
        [sortBy]: sortOrder,
      },
      skip,
      take: limit,
    });

    // Format response
    const formattedRecords = records.map((record) => ({
      id: record.id,
      pair: record.pair.symbol,
      exchange: record.pair.exchange,
      direction: record.direction,
      price: record.price.toNumber(),
      quantity: record.quantity.toNumber(),
      profit: record.profit.toNumber(),
      date: record.createdAt,
    }));

    return NextResponse.json({
      success: true,
      records: formattedRecords,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get trading records error:", error);
    return NextResponse.json(
      { error: "Failed to fetch trading records" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { pairId, direction, price, quantity, profit } = body;

    // Validate input
    if (!pairId) {
      return NextResponse.json(
        { error: "Trading pair is required" },
        { status: 400 }
      );
    }

    if (!direction || !["BUY", "SELL"].includes(direction)) {
      return NextResponse.json(
        { error: "Valid direction is required (BUY or SELL)" },
        { status: 400 }
      );
    }

    if (!price || price <= 0) {
      return NextResponse.json(
        { error: "Valid price is required" },
        { status: 400 }
      );
    }

    if (!quantity || quantity <= 0) {
      return NextResponse.json(
        { error: "Valid quantity is required" },
        { status: 400 }
      );
    }

    if (profit === undefined) {
      return NextResponse.json(
        { error: "Profit amount is required" },
        { status: 400 }
      );
    }

    // Check if user exists and is not banned
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (user.isBanned) {
      return NextResponse.json(
        { error: "Your account has been suspended" },
        { status: 403 }
      );
    }

    // Check if trading pair exists and is active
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
        { error: "Trading pair is not active" },
        { status: 400 }
      );
    }

    // Create trading record
    const tradingRecord = await prisma.tradingRecord.create({
      data: {
        userId: user.id,
        pairId,
        direction,
        price,
        quantity,
        profit,
      },
      include: {
        pair: {
          select: {
            symbol: true,
          },
        },
      },
    });

    // Update user's profit balance if profit is positive
    if (profit > 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          profitBalance: {
            increment: profit,
          },
        },
      });

      // Create profit log
      await prisma.profitLog.create({
        data: {
          userId: user.id,
          amount: profit,
          rate: 0, // Trading profit doesn't have a rate
          type: "DAILY",
        },
      });

      // Create notification for profit
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: "Trading Profit",
          message: `You earned $${profit.toFixed(2)} from trading ${tradingPair.symbol}`,
          type: "SUCCESS",
        },
      });
    }

    // Create notification for trade
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: `Trade ${direction} ${tradingPair.symbol}`,
        message: `${direction} ${quantity} ${tradingPair.symbol} at $${price.toFixed(2)} each. Profit: $${profit.toFixed(2)}`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trading record created successfully",
      record: {
        id: tradingRecord.id,
        pair: tradingRecord.pair.symbol,
        direction: tradingRecord.direction,
        price: tradingRecord.price.toNumber(),
        quantity: tradingRecord.quantity.toNumber(),
        profit: tradingRecord.profit.toNumber(),
        date: tradingRecord.createdAt,
      },
    });
  } catch (error) {
    console.error("Create trading record error:", error);
    return NextResponse.json(
      { error: "Failed to create trading record" },
      { status: 500 }
    );
  }
}
