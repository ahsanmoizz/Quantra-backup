import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

async function checkAdmin(session: any) {
  if (!session?.user?.id) return false;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });
  return user?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const pairs = await prisma.tradingPair.findMany({
      orderBy: { createdAt: "desc" },
    });

    const formattedPairs = pairs.map((pair) => ({
      ...pair,
      minInvestment: pair.minInvestment.toNumber(),
      currentPrice: pair.currentPrice.toNumber(),
      priceChangePercent24h: 0,
      volume24h: 0,
    }));

    return NextResponse.json({
      success: true,
      pairs: formattedPairs,
    });
  } catch (error) {
    console.error("Error fetching trading pairs:", error);
    return NextResponse.json(
      { error: "Failed to fetch trading pairs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const {
      symbol,
      exchange,
      strategy,
      minInvestment,
      currentPrice,
      isActive,
      isFavorite,
    } = body;

    if (!symbol || !exchange || !strategy || minInvestment === undefined || currentPrice === undefined) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Insert new trading pair
    await prisma.tradingPair.create({
      data: {
        symbol,
        exchange,
        strategy,
        minInvestment,
        currentPrice,
        isActive: isActive ?? true,
        isFavorite: isFavorite ?? false,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trading pair added successfully",
    });
  } catch (error) {
    console.error("Error adding trading pair:", error);
    return NextResponse.json(
      { error: "Failed to add trading pair" },
      { status: 500 }
    );
  }
}
