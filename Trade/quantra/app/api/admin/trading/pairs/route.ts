import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

// Middleware to check if user is admin
async function checkAdmin(session: any) {
  if (!session?.user?.id) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  return user?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const exchange = searchParams.get("exchange");
    const strategy = searchParams.get("strategy");
    const isActive = searchParams.get("isActive");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (exchange && exchange !== "ALL") {
      where.exchange = exchange;
    }

    if (strategy && strategy !== "ALL") {
      where.strategy = strategy;
    }

    if (isActive !== null) {
      where.isActive = isActive === "true";
    }

    if (search) {
      where.OR = [
        {
          symbol: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          exchange: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          strategy: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    // Get trading pairs with pagination
    const [pairs, total] = await Promise.all([
      prisma.tradingPair.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.tradingPair.count({ where }),
    ]);

    // Format response
    const formattedPairs = pairs.map((pair) => ({
      id: pair.id,
      symbol: pair.symbol,
      exchange: pair.exchange,
      strategy: pair.strategy,
      minInvestment: pair.minInvestment.toNumber(),
      currentPrice: pair.currentPrice.toNumber(),
      isActive: pair.isActive,
      isFavorite: pair.isFavorite,
      createdAt: pair.createdAt,
      updatedAt: pair.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      pairs: formattedPairs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin get trading pairs error:", error);
    return NextResponse.json(
      { error: "Failed to fetch trading pairs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { symbol, exchange, strategy, minInvestment, currentPrice, isActive = true } = body;

    // Validate input
    if (!symbol?.trim()) {
      return NextResponse.json(
        { error: "Symbol is required" },
        { status: 400 }
      );
    }

    if (!exchange?.trim()) {
      return NextResponse.json(
        { error: "Exchange is required" },
        { status: 400 }
      );
    }

    if (!strategy?.trim()) {
      return NextResponse.json(
        { error: "Strategy is required" },
        { status: 400 }
      );
    }

    if (!minInvestment || minInvestment <= 0) {
      return NextResponse.json(
        { error: "Valid minimum investment is required" },
        { status: 400 }
      );
    }

    if (!currentPrice || currentPrice <= 0) {
      return NextResponse.json(
        { error: "Valid current price is required" },
        { status: 400 }
      );
    }

    // Check if symbol already exists
    const existingPair = await prisma.tradingPair.findFirst({
      where: {
        symbol: symbol.trim(),
        exchange: exchange.trim(),
      },
    });

    if (existingPair) {
      return NextResponse.json(
        { error: "Trading pair already exists for this exchange" },
        { status: 400 }
      );
    }

    // Create trading pair
    const tradingPair = await prisma.tradingPair.create({
      data: {
        symbol: symbol.trim(),
        exchange: exchange.trim(),
        strategy: strategy.trim(),
        minInvestment,
        currentPrice,
        isActive,
      },
    });

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "Trading Pair Created",
        message: `Trading pair ${tradingPair.symbol} (${tradingPair.exchange}) has been created.`,
        type: "SUCCESS",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trading pair created successfully",
      pair: {
        id: tradingPair.id,
        symbol: tradingPair.symbol,
        exchange: tradingPair.exchange,
        strategy: tradingPair.strategy,
        minInvestment: tradingPair.minInvestment.toNumber(),
        currentPrice: tradingPair.currentPrice.toNumber(),
        isActive: tradingPair.isActive,
        createdAt: tradingPair.createdAt,
      },
    });
  } catch (error) {
    console.error("Admin create trading pair error:", error);
    return NextResponse.json(
      { error: "Failed to create trading pair" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, symbol, exchange, strategy, minInvestment, currentPrice, isActive, isFavorite } = body;

    // Validate input
    if (!id) {
      return NextResponse.json(
        { error: "Trading pair ID is required" },
        { status: 400 }
      );
    }

    // Check if trading pair exists
    const tradingPair = await prisma.tradingPair.findUnique({
      where: { id },
    });

    if (!tradingPair) {
      return NextResponse.json(
        { error: "Trading pair not found" },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: any = {};
    if (symbol !== undefined) updateData.symbol = symbol.trim();
    if (exchange !== undefined) updateData.exchange = exchange.trim();
    if (strategy !== undefined) updateData.strategy = strategy.trim();
    if (minInvestment !== undefined) updateData.minInvestment = minInvestment;
    if (currentPrice !== undefined) updateData.currentPrice = currentPrice;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (isFavorite !== undefined) updateData.isFavorite = isFavorite;

    // Update trading pair
    const updatedPair = await prisma.tradingPair.update({
      where: { id },
      data: updateData,
    });

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "Trading Pair Updated",
        message: `Trading pair ${updatedPair.symbol} (${updatedPair.exchange}) has been updated.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trading pair updated successfully",
      pair: {
        id: updatedPair.id,
        symbol: updatedPair.symbol,
        exchange: updatedPair.exchange,
        strategy: updatedPair.strategy,
        minInvestment: updatedPair.minInvestment.toNumber(),
        currentPrice: updatedPair.currentPrice.toNumber(),
        isActive: updatedPair.isActive,
        isFavorite: updatedPair.isFavorite,
        updatedAt: updatedPair.updatedAt,
      },
    });
  } catch (error) {
    console.error("Admin update trading pair error:", error);
    return NextResponse.json(
      { error: "Failed to update trading pair" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Trading pair ID is required" },
        { status: 400 }
      );
    }

    // Check if trading pair exists
    const tradingPair = await prisma.tradingPair.findUnique({
      where: { id },
    });

    if (!tradingPair) {
      return NextResponse.json(
        { error: "Trading pair not found" },
        { status: 404 }
      );
    }

    // Check if there are any trading records for this pair
    const tradingRecordsCount = await prisma.tradingRecord.count({
      where: { pairId: id },
    });

    if (tradingRecordsCount > 0) {
      return NextResponse.json(
        { error: "Cannot delete trading pair with existing trading records" },
        { status: 400 }
      );
    }

    // Delete trading pair
    await prisma.tradingPair.delete({
      where: { id },
    });

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "Trading Pair Deleted",
        message: `Trading pair ${tradingPair.symbol} (${tradingPair.exchange}) has been deleted.`,
        type: "WARNING",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trading pair deleted successfully",
    });
  } catch (error) {
    console.error("Admin delete trading pair error:", error);
    return NextResponse.json(
      { error: "Failed to delete trading pair" },
      { status: 500 }
    );
  }
}
