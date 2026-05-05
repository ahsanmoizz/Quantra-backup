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
    const { walletType, amount, walletAddress, network } = body;

    // Validate input
    if (!walletType || !["DEPOSIT", "PROFIT", "REFERRAL"].includes(walletType)) {
      return NextResponse.json(
        { error: "Valid wallet type is required (DEPOSIT, PROFIT or REFERRAL)" },
        { status: 400 }
      );
    }

    if (!amount || amount < 10) {
      return NextResponse.json(
        { error: "Minimum withdrawal amount is 10 USDT" },
        { status: 400 }
      );
    }

    if (!walletAddress || walletAddress.trim().length < 10) {
      return NextResponse.json(
        { error: "Valid wallet address is required" },
        { status: 400 }
      );
    }

    if (!network || !["TRC20", "ERC20", "BEP20"].includes(network)) {
      return NextResponse.json(
        { error: "Valid network is required (TRC20, ERC20, or BEP20)" },
        { status: 400 }
      );
    }

    // Check if user exists and is not banned
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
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

    // Check user's balance
    const balanceField = walletType === "DEPOSIT" ? "depositBalance" : walletType === "PROFIT" ? "profitBalance" : "referralBalance";
    const userBalance = user[balanceField];

    if (userBalance.lessThan(amount)) {
      return NextResponse.json(
        { error: `Insufficient balance in ${walletType.toLowerCase()} wallet` },
        { status: 400 }
      );
    }

    // Get platform settings for fee calculation
    const platformSettings = await prisma.platformSetting.findMany({
      where: {
        key: {
          in: ["withdrawal_fee_percent", "min_withdrawal", "max_withdrawal"],
        },
      },
    });

    const settingsMap = platformSettings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    const withdrawalFeePercent = parseFloat(settingsMap.withdrawal_fee_percent || "2");
    const minWithdrawal = parseFloat(settingsMap.min_withdrawal || "10");
    const maxWithdrawal = parseFloat(settingsMap.max_withdrawal || "10000");

    // Validate amount against platform limits
    if (amount < minWithdrawal) {
      return NextResponse.json(
        { error: `Minimum withdrawal amount is $${minWithdrawal} USDT` },
        { status: 400 }
      );
    }

    if (amount > maxWithdrawal) {
      return NextResponse.json(
        { error: `Maximum withdrawal amount is $${maxWithdrawal} USDT` },
        { status: 400 }
      );
    }

    // Calculate fee and net amount
    const fee = (amount * withdrawalFeePercent) / 100;
    const netAmount = amount - fee;

    // Deduct amount from user's balance immediately
    await prisma.user.update({
      where: { id: user.id },
      data: {
        [balanceField]: {
          decrement: amount,
        },
      },
    });

    // Create withdrawal record
    const withdrawal = await prisma.withdrawal.create({
      data: {
        userId: user.id,
        walletType,
        amount,
        netAmount,
        walletAddress: walletAddress.trim(),
        network,
        status: "PENDING",
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Withdrawal Request Submitted",
        message: `Your withdrawal of $${amount.toFixed(2)} has been submitted and is under review. Net amount: $${netAmount.toFixed(2)} (fee: $${fee.toFixed(2)})`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Withdrawal request submitted successfully. It is now under review.",
      withdrawalId: withdrawal.id,
      amount: withdrawal.amount.toNumber(),
      netAmount: withdrawal.netAmount.toNumber(),
      fee,
      status: withdrawal.status,
    });
  } catch (error) {
    console.error("Withdrawal submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit withdrawal request" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get user's withdrawal history
    const withdrawals = await prisma.withdrawal.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50, // Limit to last 50 withdrawals
    });

    // Format response
    const formattedWithdrawals = withdrawals.map((withdrawal) => ({
      id: withdrawal.id,
      walletType: withdrawal.walletType,
      amount: withdrawal.amount.toNumber(),
      netAmount: withdrawal.netAmount.toNumber(),
      walletAddress: withdrawal.walletAddress,
      network: withdrawal.network,
      txHash: withdrawal.txHash,
      status: withdrawal.status,
      adminNote: withdrawal.adminNote,
      createdAt: withdrawal.createdAt,
      updatedAt: withdrawal.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      withdrawals: formattedWithdrawals,
      count: withdrawals.length,
    });
  } catch (error) {
    console.error("Get withdrawals error:", error);
    return NextResponse.json(
      { error: "Failed to fetch withdrawal history" },
      { status: 500 }
    );
  }
}
