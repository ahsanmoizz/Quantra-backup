import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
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

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (user.hasPaidRobotFee) {
      return NextResponse.json(
        { error: "Robot fee has already been paid" },
        { status: 400 }
      );
    }

    const robotFeeAmount = new Decimal(10); // Fixed $10 robot fee

    // Check if user has sufficient balance
    if (user.depositBalance.lt(robotFeeAmount)) {
      return NextResponse.json(
        { error: "Insufficient balance to pay robot fee. Minimum required: $10" },
        { status: 400 }
      );
    }

    // Find admin user to credit the fee
    const adminUser = await prisma.user.findFirst({
      where: { isAdmin: true },
      select: { id: true },
    });

    // Process payment in atomic transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      // 1) Deduct from user's deposit balance, mark fee as paid
      const u = await tx.user.update({
        where: { id: session.user.id },
        data: {
          hasPaidRobotFee: true,
          depositBalance: user.depositBalance.minus(robotFeeAmount),
        },
      });

      // 2) Credit robot fee to admin's deposit balance
      if (adminUser) {
        await tx.user.update({
          where: { id: adminUser.id },
          data: {
            depositBalance: { increment: robotFeeAmount },
          },
        });
      }

      // 3) Create transaction record for user (debit)
      await tx.transaction.create({
        data: {
          userId: session.user.id,
          type: "ROBOT_FEE",
          amount: robotFeeAmount,
          description: "Robot Trading Fee Payment",
          status: "COMPLETED",
          reference: "robot-fee-debit",
        },
      });

      // 4) Create transaction record for admin (credit)
      if (adminUser) {
        await tx.transaction.create({
          data: {
            userId: adminUser.id,
            type: "ROBOT_FEE",
            amount: robotFeeAmount,
            description: `Robot Fee received from ${user.email}`,
            status: "COMPLETED",
            reference: `robot-fee-credit-${session.user.id}`,
          },
        });
      }

      // 5) Notify user
      await tx.notification.create({
        data: {
          userId: session.user.id,
          title: "Robot Fee Paid",
          message: "Robot trading fee of $10 has been paid successfully. You can now use AI trading features.",
          type: "SUCCESS",
        },
      });

      // 6) Notify admin
      if (adminUser) {
        await tx.notification.create({
          data: {
            userId: adminUser.id,
            title: "Robot Fee Received",
            message: `Robot fee of $10 received from user ${user.email}.`,
            type: "INFO",
          },
        });
      }

      return u;
    });

    return NextResponse.json({
      success: true,
      message: "Robot fee paid successfully",
      user: {
        id: updatedUser.id,
        hasPaidRobotFee: updatedUser.hasPaidRobotFee,
        depositBalance: parseFloat(updatedUser.depositBalance.toString()),
      },
    });
  } catch (error) {
    console.error("Error processing robot fee:", error);
    return NextResponse.json(
      { error: "Failed to process robot fee payment" },
      { status: 500 }
    );
  }
}
