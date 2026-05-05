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

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id } = await context.params;
    await prisma.tradingPair.update({
      where: { id },
      data: {
        symbol,
        exchange,
        strategy,
        minInvestment,
        currentPrice,
        isActive,
        isFavorite,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Trading pair updated successfully",
    });
  } catch (error) {
    console.error("Error updating trading pair:", error);
    return NextResponse.json(
      { error: "Failed to update trading pair" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await context.params;
    await prisma.tradingPair.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Trading pair deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting trading pair:", error);
    return NextResponse.json(
      { error: "Failed to delete trading pair" },
      { status: 500 }
    );
  }
}
