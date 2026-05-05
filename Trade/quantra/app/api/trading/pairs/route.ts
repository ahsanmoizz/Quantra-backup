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
    const exchange = searchParams.get("exchange");
    const strategy = searchParams.get("strategy");
    const isActive = searchParams.get("isActive");
    const isFavorite = searchParams.get("isFavorite");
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

    if (isFavorite !== null) {
      where.isFavorite = isFavorite === "true";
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
        orderBy: [
          { isFavorite: "desc" },
          { createdAt: "desc" },
        ],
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
    console.error("Get trading pairs error:", error);
    return NextResponse.json(
      { error: "Failed to fetch trading pairs" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
    const { pairId, isFavorite } = body;

    // Validate input
    if (!pairId) {
      return NextResponse.json(
        { error: "Trading pair ID is required" },
        { status: 400 }
      );
    }

    if (isFavorite === undefined) {
      return NextResponse.json(
        { error: "isFavorite flag is required" },
        { status: 400 }
      );
    }

    // Check if trading pair exists
    const tradingPair = await prisma.tradingPair.findUnique({
      where: { id: pairId },
    });

    if (!tradingPair) {
      return NextResponse.json(
        { error: "Trading pair not found" },
        { status: 404 }
      );
    }

    // Update favorite status
    const updatedPair = await prisma.tradingPair.update({
      where: { id: pairId },
      data: { isFavorite },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        title: `Pair ${isFavorite ? "Added to" : "Removed from"} Favorites`,
        message: `${tradingPair.symbol} has been ${isFavorite ? "added to" : "removed from"} your favorites.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: `Trading pair ${isFavorite ? "added to" : "removed from"} favorites`,
      pair: {
        id: updatedPair.id,
        symbol: updatedPair.symbol,
        isFavorite: updatedPair.isFavorite,
      },
    });
  } catch (error) {
    console.error("Update trading pair favorite error:", error);
    return NextResponse.json(
      { error: "Failed to update trading pair" },
      { status: 500 }
    );
  }
}
