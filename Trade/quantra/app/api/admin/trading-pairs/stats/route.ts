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

    const totalPairs = await prisma.tradingPair.count();
    const activePairs = await prisma.tradingPair.count({ where: { isActive: true } });
    const binancePairs = await prisma.tradingPair.count({ where: { exchange: 'BINANCE' } });
    const kucoinPairs = await prisma.tradingPair.count({ where: { exchange: 'KUCOIN' } });
    const bybitPairs = await prisma.tradingPair.count({ where: { exchange: 'BYBIT' } });

    return NextResponse.json({
      success: true,
      stats: {
        totalPairs,
        activePairs,
        binancePairs,
        kucoinPairs,
        bybitPairs
      },
    });
  } catch (error) {
    console.error("Error fetching trading pairs stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch trading pair stats" },
      { status: 500 }
    );
  }
}
