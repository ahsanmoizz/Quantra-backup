import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { userId: session.user.id };
    if (status && status !== "all") where.status = status;

    const [withdrawals, total] = await Promise.all([
      prisma.withdrawal.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.withdrawal.count({ where }),
    ]);

    // Format response with proper number conversion
    const formattedWithdrawals = withdrawals.map((withdrawal) => {
      const amount =
        typeof withdrawal.amount === "number"
          ? withdrawal.amount
          : parseFloat(withdrawal.amount.toString());

      const netAmount =
        typeof withdrawal.netAmount === "number"
          ? withdrawal.netAmount
          : parseFloat(withdrawal.netAmount.toString());

      return {
        id: withdrawal.id,
        amount,
        netAmount,
        walletType: withdrawal.walletType,
        walletAddress: withdrawal.walletAddress,
        network: withdrawal.network,
        txHash: withdrawal.txHash,
        status: withdrawal.status,
        adminNote: withdrawal.adminNote,
        createdAt: withdrawal.createdAt.toISOString(),
        updatedAt: withdrawal.updatedAt.toISOString(),
      };
    });

    return NextResponse.json({
      success: true,
      withdrawals: formattedWithdrawals,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching withdrawals:", error);
    return NextResponse.json(
      { error: "Failed to fetch withdrawals" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { walletType, amount, network, walletAddress } = body;

    if (!walletType || !amount || !network || !walletAddress) {
      return NextResponse.json(
        { error: "Missing required fields: walletType, amount, network, walletAddress" },
        { status: 400 }
      );
    }

    if (!["PROFIT", "REFERRAL"].includes(walletType)) {
      return NextResponse.json(
        { error: "walletType must be PROFIT or REFERRAL" },
        { status: 400 }
      );
    }

    const withdrawalAmount = new Decimal(amount);
    if (withdrawalAmount.lte(0)) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check balance based on wallet type
    const balanceField = walletType === "PROFIT" ? "profitBalance" : "referralBalance";
    const currentBalance = user[balanceField as keyof typeof user] as Decimal;
    if (currentBalance.lt(withdrawalAmount)) {
      return NextResponse.json(
        { error: `Insufficient ${walletType.toLowerCase()} balance` },
        { status: 400 }
      );
    }

    // Get platform settings
    const settings = await prisma.platformSetting.findMany({
      where: {
        key: { in: ["withdrawal_fee_percent", "min_withdrawal", "max_withdrawal"] },
      },
    });

    const minWithdrawal = new Decimal(
      settings.find((s) => s.key === "min_withdrawal")?.value || "10"
    );
    const maxWithdrawal = new Decimal(
      settings.find((s) => s.key === "max_withdrawal")?.value || "10000"
    );

    if (withdrawalAmount.lt(minWithdrawal)) {
      return NextResponse.json(
        { error: `Minimum withdrawal is $${minWithdrawal.toString()}` },
        { status: 400 }
      );
    }
    if (withdrawalAmount.gt(maxWithdrawal)) {
      return NextResponse.json(
        { error: `Maximum withdrawal is $${maxWithdrawal.toString()}` },
        { status: 400 }
      );
    }

    const feePercent = new Decimal(
      settings.find((s) => s.key === "withdrawal_fee_percent")?.value || "2"
    );
    const fee = withdrawalAmount.mul(feePercent).div(100);
    const netAmount = withdrawalAmount.minus(fee);

    // Execute in transaction
    const withdrawal = await prisma.$transaction(async (tx) => {
      const w = await tx.withdrawal.create({
        data: {
          userId: session.user.id,
          walletType,
          amount: withdrawalAmount,
          netAmount,
          walletAddress,
          network,
          status: "PENDING",
        },
      });

      await tx.user.update({
        where: { id: session.user.id },
        data: { [balanceField]: { decrement: withdrawalAmount } },
      });

      await tx.notification.create({
        data: {
          userId: session.user.id,
          title: "Withdrawal Request Submitted",
          message: `Withdrawal of $${withdrawalAmount.toString()} from ${walletType.toLowerCase()} balance submitted for approval.`,
          type: "INFO",
        },
      });

      return w;
    });

    return NextResponse.json(
      { message: "Withdrawal request submitted", withdrawal },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating withdrawal:", error);
    return NextResponse.json(
      { error: "Failed to create withdrawal request" },
      { status: 500 }
    );
  }
}

