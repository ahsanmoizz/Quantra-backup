import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: NextRequest) {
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

    return NextResponse.json({
      success: true,
      isActivated: user.isActive,
      activationCode: user.referralCode,
      activatedAt: user.createdAt.toISOString(),
      robotFeePaid: user.hasPaidRobotFee,
      robotFeeAmount: 10, // Fixed robot fee amount
    });
  } catch (error) {
    console.error("Error fetching activation status:", error);
    return NextResponse.json(
      { error: "Failed to fetch activation status" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { code } = body;

    if (!code) {
      return NextResponse.json(
        { error: "Activation code is required" },
        { status: 400 }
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

    if (user.isActive) {
      return NextResponse.json(
        { error: "Account is already activated" },
        { status: 400 }
      );
    }

    // Validate activation code
    const activationCode = await prisma.activationCode.findUnique({
      where: { code },
    });

    if (!activationCode) {
      return NextResponse.json(
        { error: "Invalid activation code" },
        { status: 400 }
      );
    }

    if (activationCode.isUsed) {
      return NextResponse.json(
        { error: "This activation code has already been used" },
        { status: 400 }
      );
    }

    if (activationCode.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Activation code has expired" },
        { status: 400 }
      );
    }

    // Activate user and mark code as used in transaction
    const updatedUser = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: session.user.id },
        data: { isActive: true },
      });

      await tx.activationCode.update({
        where: { code },
        data: { isUsed: true, usedAt: new Date(), usedBy: session.user.id },
      });

      return u;
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        title: "Account Activated",
        message: "Your account has been successfully activated! You can now start trading.",
        type: "SUCCESS",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Account activated successfully",
      user: {
        id: updatedUser.id,
        isActive: updatedUser.isActive,
      },
    });
  } catch (error) {
    console.error("Error activating account:", error);
    return NextResponse.json(
      { error: "Failed to activate account" },
      { status: 500 }
    );
  }
}
