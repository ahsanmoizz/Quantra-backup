import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { fromWallet, toWallet, amount } = body;

    // Validate input
    if (!fromWallet || !toWallet || !amount || amount <= 0) {
      return NextResponse.json(
        { error: "From wallet, to wallet, and valid amount are required" },
        { status: 400 }
      );
    }

    const validFromWallets = ["PROFIT", "REFERRAL"];
    const validToWallets = ["DEPOSIT"];

    if (!validFromWallets.includes(fromWallet)) {
      return NextResponse.json({ error: "Invalid from wallet type" }, { status: 400 });
    }

    if (!validToWallets.includes(toWallet)) {
      return NextResponse.json({ error: "Invalid to wallet type" }, { status: 400 });
    }

    if (fromWallet === toWallet) {
      return NextResponse.json({ error: "Cannot transfer to the same wallet" }, { status: 400 });
    }

    // Get user with current balances (fresh from DB)
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.isBanned) {
      return NextResponse.json({ error: "Your account has been suspended" }, { status: 403 });
    }

    // Check source wallet balance from actual DB values
    const sourceBalance = fromWallet === "PROFIT"
      ? user.profitBalance.toNumber()
      : user.referralBalance.toNumber();

    if (sourceBalance < amount) {
      return NextResponse.json(
        { error: `Insufficient balance in ${fromWallet.toLowerCase()} wallet. Available: $${sourceBalance.toFixed(2)}` },
        { status: 400 }
      );
    }

    // Execute atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // Build update: deduct from source, add to deposit
      const updateData: any = {};

      if (fromWallet === "PROFIT") {
        updateData.profitBalance = { decrement: amount };
      } else if (fromWallet === "REFERRAL") {
        updateData.referralBalance = { decrement: amount };
      }

      updateData.depositBalance = { increment: amount };

      // Update user balances
      const updatedUser = await tx.user.update({
        where: { id: user.id },
        data: updateData,
      });

      // Create transfer record
      const transfer = await tx.transfer.create({
        data: {
          userId: user.id,
          fromWallet,
          toWallet,
          amount,
        },
      });

      // Create transaction log for audit
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "TRANSFER",
          amount,
          description: `Transfer from ${fromWallet.toLowerCase()} wallet to ${toWallet.toLowerCase()} wallet`,
          status: "COMPLETED",
          reference: transfer.id,
        },
      });

      // Create notification
      await tx.notification.create({
        data: {
          userId: user.id,
          title: "Transfer Completed",
          message: `Successfully transferred $${amount.toFixed(2)} from ${fromWallet.toLowerCase()} wallet to ${toWallet.toLowerCase()} wallet.`,
          type: "SUCCESS",
        },
      });

      return { transfer, updatedUser };
    });

    return NextResponse.json({
      success: true,
      message: "Transfer completed successfully",
      transferId: result.transfer.id,
      newBalances: {
        depositBalance: result.updatedUser.depositBalance.toNumber(),
        profitBalance: result.updatedUser.profitBalance.toNumber(),
        referralBalance: result.updatedUser.referralBalance.toNumber(),
      },
    });
  } catch (error) {
    console.error("Transfer error:", error);
    return NextResponse.json(
      { error: "Failed to process transfer" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const transfers = await prisma.transfer.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const formatted = transfers.map((t) => ({
      id: t.id,
      fromWallet: t.fromWallet,
      toWallet: t.toWallet,
      amount: t.amount.toNumber(),
      createdAt: t.createdAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      transfers: formatted,
      count: formatted.length,
    });
  } catch (error) {
    console.error("Get transfers error:", error);
    return NextResponse.json(
      { error: "Failed to fetch transfer history" },
      { status: 500 }
    );
  }
}
