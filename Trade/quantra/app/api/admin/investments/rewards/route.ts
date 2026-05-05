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

// POST — Admin assigns a reward (profit) to a user's investment
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { investmentId, amount, type = "DAILY", rate } = body;

    if (!investmentId) {
      return NextResponse.json({ error: "Investment ID is required" }, { status: 400 });
    }

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Valid positive amount is required" }, { status: 400 });
    }

    if (!["DAILY", "BONUS"].includes(type)) {
      return NextResponse.json({ error: "Type must be DAILY or BONUS" }, { status: 400 });
    }

    // Get the investment with user and package info
    const investment = await prisma.investment.findUnique({
      where: { id: investmentId },
      include: {
        user: { select: { id: true, email: true, name: true } },
        package: { select: { name: true, dailyRate: true } },
      },
    });

    if (!investment) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    if (investment.status !== "ACTIVE") {
      return NextResponse.json(
        { error: `Investment is ${investment.status}, not ACTIVE. Cannot assign rewards to inactive investments.` },
        { status: 400 }
      );
    }

    // Calculate rate if not provided
    const profitRate = rate || (investment.amount.toNumber() > 0
      ? (amount / investment.amount.toNumber()) * 100
      : 0);

    // Execute atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1) Create profit log
      const profitLog = await tx.profitLog.create({
        data: {
          userId: investment.userId,
          investmentId: investment.id,
          amount,
          rate: profitRate,
          type,
        },
      });

      // 2) Update investment profitEarned
      const updatedInvestment = await tx.investment.update({
        where: { id: investment.id },
        data: {
          profitEarned: { increment: amount },
        },
      });

      // 3) Credit the profit to user's profitBalance
      const updatedUser = await tx.user.update({
        where: { id: investment.userId },
        data: {
          profitBalance: { increment: amount },
        },
      });

      // 4) Notify user (they see it as AI trading return, not admin-given)
      await tx.notification.create({
        data: {
          userId: investment.userId,
          title: type === "DAILY" ? "AI Trading Return" : "Bonus Reward",
          message: type === "DAILY"
            ? `Your ${investment.package.name} investment earned $${amount.toFixed(2)} from AI trading today.`
            : `You received a $${amount.toFixed(2)} bonus reward on your ${investment.package.name} investment.`,
          type: "SUCCESS",
        },
      });

      // 5) Admin audit log
      await tx.notification.create({
        data: {
          userId: session!.user.id,
          title: "Reward Assigned",
          message: `$${amount.toFixed(2)} ${type} reward assigned to ${investment.user.email}'s ${investment.package.name} investment.`,
          type: "INFO",
        },
      });

      return { profitLog, updatedInvestment, updatedUser };
    });

    return NextResponse.json({
      success: true,
      message: `$${amount.toFixed(2)} ${type.toLowerCase()} reward assigned successfully`,
      profitLog: {
        id: result.profitLog.id,
        amount: result.profitLog.amount.toNumber(),
        rate: result.profitLog.rate.toNumber(),
        type: result.profitLog.type,
      },
      investmentProfit: result.updatedInvestment.profitEarned.toNumber(),
      userProfitBalance: result.updatedUser.profitBalance.toNumber(),
    });
  } catch (error) {
    console.error("Admin assign reward error:", error);
    return NextResponse.json({ error: "Failed to assign reward" }, { status: 500 });
  }
}
