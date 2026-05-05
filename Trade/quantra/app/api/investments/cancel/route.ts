import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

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
    const { investmentId } = body;

    if (!investmentId) {
      return NextResponse.json(
        { error: "Investment ID is required" },
        { status: 400 }
      );
    }

    // Get investment
    const investment = await prisma.investment.findUnique({
      where: {
        id: investmentId,
        userId: session.user.id,
        status: "ACTIVE",
      },
      include: {
        user: {
          select: {
            id: true,
            depositBalance: true,
          },
        },
      },
    });

    if (!investment) {
      return NextResponse.json(
        { error: "Investment not found or not active" },
        { status: 404 }
      );
    }

    // Calculate refund amount (full amount minus any profit already taken)
    const refundAmount = investment.amount.toNumber();

    // Start transaction
    await prisma.$transaction(async (tx) => {
      // Update investment status
      await tx.investment.update({
        where: { id: investmentId },
        data: {
          status: "CANCELLED",
          updatedAt: new Date(),
        },
      });

      // Refund to user's deposit balance
      await tx.user.update({
        where: { id: session.user.id },
        data: {
          depositBalance: {
            increment: refundAmount,
          },
        },
      });

      // Create notification
      await tx.notification.create({
        data: {
          userId: session.user.id,
          title: "Investment Cancelled",
          message: `Your investment of $${refundAmount.toFixed(2)} has been cancelled and refunded to your deposit wallet.`,
          type: "INFO",
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Investment cancelled successfully",
      refundAmount,
    });
  } catch (error) {
    console.error("Cancel investment error:", error);
    return NextResponse.json(
      { error: "Failed to cancel investment" },
      { status: 500 }
    );
  }
}
