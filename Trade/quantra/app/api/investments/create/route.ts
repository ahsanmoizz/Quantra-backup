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
    const { packageId, amount } = body;

    // Validate input
    if (!packageId || !amount || amount <= 0) {
      return NextResponse.json(
        { error: "Package ID and valid amount are required" },
        { status: 400 }
      );
    }

    // Get user with current balances
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        investments: {
          where: { status: "ACTIVE" },
        },
      },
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

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Account is inactive. Please make a deposit to activate." },
        { status: 403 }
      );
    }

    // Get investment package
    const investmentPackage = await prisma.investmentPackage.findUnique({
      where: { id: packageId, isActive: true },
    });

    if (!investmentPackage) {
      return NextResponse.json(
        { error: "Investment package not found or inactive" },
        { status: 404 }
      );
    }

    // Validate amount against package limits
    if (amount < investmentPackage.minAmount || amount > investmentPackage.maxAmount) {
      return NextResponse.json(
        { error: `Amount must be between $${investmentPackage.minAmount} and $${investmentPackage.maxAmount}` },
        { status: 400 }
      );
    }

    // Calculate robot fee (only for first investment)
    const robotFee = !user.hasPaidRobotFee ? Number(investmentPackage.robotFee) : 0;
    const totalDeduction = amount + robotFee;

    // Check if user has sufficient deposit balance (use Decimal comparison)
    if (user.depositBalance.toNumber() < totalDeduction) {
      return NextResponse.json(
        { error: `Insufficient deposit balance. Need $${totalDeduction.toFixed(2)} but have $${user.depositBalance.toNumber().toFixed(2)}` },
        { status: 400 }
      );
    }

    // Find admin to credit robot fee
    let adminUser = null;
    if (robotFee > 0) {
      adminUser = await prisma.user.findFirst({
        where: { isAdmin: true },
        select: { id: true },
      });
    }

    // Calculate end date
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + investmentPackage.durationDays);

    // Start atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // Deduct investment + robot fee from user
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: {
          depositBalance: {
            decrement: totalDeduction,
          },
          hasPaidRobotFee: user.hasPaidRobotFee || robotFee > 0,
        },
      });

      // Credit robot fee to admin
      if (robotFee > 0 && adminUser) {
        await tx.user.update({
          where: { id: adminUser.id },
          data: {
            depositBalance: { increment: robotFee },
          },
        });

        // Log the robot fee transaction for admin
        await tx.notification.create({
          data: {
            userId: adminUser.id,
            title: "Robot Fee Received",
            message: `Robot fee of $${robotFee.toFixed(2)} received from ${user.email} on investment in ${investmentPackage.name}.`,
            type: "INFO",
          },
        });
      }

      // Create investment
      const investment = await tx.investment.create({
        data: {
          userId: user.id,
          packageId: investmentPackage.id,
          amount,
          startDate,
          endDate,
          status: "ACTIVE",
        },
      });

      // Create notification for user
      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Investment Created",
          message: `You have successfully invested $${amount.toFixed(2)} in ${investmentPackage.name}.${robotFee > 0 ? ` Robot fee of $${robotFee.toFixed(2)} was charged.` : ""}`,
          type: "SUCCESS",
        },
      });

      // Calculate referral commissions
      if (user.referredBy) {
        await calculateReferralCommissions(tx, user.id, amount, investment.id);
      }

      return { investment, updatedUser };
    });


    return NextResponse.json({
      success: true,
      message: "Investment created successfully",
      investmentId: result.investment.id,
      robotFee,
      totalDeduction,
    });
  } catch (error) {
    console.error("Investment creation error:", error);
    return NextResponse.json(
      { error: "Failed to create investment" },
      { status: 500 }
    );
  }
}

async function calculateReferralCommissions(
  tx: any,
  userId: string,
  amount: number,
  investmentId: string
) {
  try {
    // Get referral commission settings
    const settings = await tx.platformSetting.findMany({
      where: {
        key: {
          in: ["REFERRAL_LEVEL1", "REFERRAL_LEVEL2", "REFERRAL_LEVEL3"],
        },
      },
    });

    const commissionRates = {
      level1: parseFloat(settings.find((s: any) => s.key === "REFERRAL_LEVEL1")?.value || "10"),
      level2: parseFloat(settings.find((s: any) => s.key === "REFERRAL_LEVEL2")?.value || "5"),
      level3: parseFloat(settings.find((s: any) => s.key === "REFERRAL_LEVEL3")?.value || "2"),
    };

    // Find upline users (up to 3 levels)
    const uplines = await findUplines(tx, userId, 3);

    for (let i = 0; i < uplines.length; i++) {
      const upline = uplines[i];
      const level = i + 1;
      const commissionRate = level === 1 ? commissionRates.level1 :
                           level === 2 ? commissionRates.level2 :
                           commissionRates.level3;

      if (commissionRate > 0) {
        const commissionAmount = (amount * commissionRate) / 100;

        // Update upline's referral balance
        await tx.user.update({
          where: { id: upline.id },
          data: {
            referralBalance: {
              increment: commissionAmount,
            },
          },
        });

        // Create referral earning record
        await tx.referralEarning.create({
          data: {
            userId: upline.id,
            referredUserId: userId,
            level,
            amount: commissionAmount,
            source: "INVESTMENT",
            sourceId: investmentId,
          },
        });

        // Create notification for upline
        await tx.notification.create({
          data: {
            userId: upline.id,
            title: "Referral Commission",
            message: `You earned $${commissionAmount.toFixed(2)} commission from level ${level} referral.`,
            type: "SUCCESS",
          },
        });
      }
    }
  } catch (error) {
    console.error("Referral commission calculation error:", error);
    // Don't fail the investment if referral commission fails
  }
}

async function findUplines(tx: any, userId: string, maxLevels: number) {
  const uplines = [];
  let currentUserId = userId;

  for (let level = 1; level <= maxLevels; level++) {
    // Find current user to get their referrer
    const currentUser = await tx.user.findUnique({
      where: { id: currentUserId },
      select: { referredBy: true },
    });

    if (!currentUser?.referredBy) {
      break;
    }

    // Find upline user
    const upline = await tx.user.findUnique({
      where: { referralCode: currentUser.referredBy },
      select: { id: true, email: true, isActive: true },
    });

    if (upline && upline.isActive) {
      uplines.push(upline);
      currentUserId = upline.id;
    } else {
      break;
    }
  }

  return uplines;
}
