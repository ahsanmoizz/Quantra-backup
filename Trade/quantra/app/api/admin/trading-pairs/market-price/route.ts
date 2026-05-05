import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { getMarketPrice } from "@/lib/market-price";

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

    const { searchParams } = new URL(request.url);
    const symbol = (searchParams.get("symbol") || "").trim();

    if (!symbol) {
      return NextResponse.json({ error: "symbol is required" }, { status: 400 });
    }

    const price = await getMarketPrice(symbol);
    if (!price) {
      return NextResponse.json(
        { success: false, error: "Could not fetch live price" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      symbol,
      price,
      currency: "USD",
    });
  } catch (error) {
    console.error("Admin market price error:", error);
    return NextResponse.json(
      { error: "Failed to fetch market price" },
      { status: 500 }
    );
  }
}
