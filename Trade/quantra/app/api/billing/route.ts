import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    // Get user balances
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        depositBalance: true,
        profitBalance: true,
        referralBalance: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Fetch all financial data in parallel
    const [deposits, withdrawals, tradingRecords, transfers] = await Promise.all([
      prisma.deposit.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          amount: true,
          network: true,
          txHash: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.withdrawal.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          walletType: true,
          amount: true,
          netAmount: true,
          walletAddress: true,
          network: true,
          txHash: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.tradingRecord.findMany({
        where: { userId, NOT: { profit: 0 } },
        orderBy: { createdAt: "desc" },
        include: {
          pair: { select: { symbol: true, exchange: true } },
        },
      }),
      prisma.transfer.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // Calculate totals
    const totalDeposited = deposits
      .filter((d) => d.status === "APPROVED")
      .reduce((sum, d) => sum + Number(d.amount), 0);

    const totalPendingDeposits = deposits
      .filter((d) => d.status === "PENDING")
      .reduce((sum, d) => sum + Number(d.amount), 0);

    const totalWithdrawn = withdrawals
      .filter((w) => w.status === "APPROVED")
      .reduce((sum, w) => sum + Number(w.amount), 0);

    const totalPendingWithdrawals = withdrawals
      .filter((w) => w.status === "PENDING")
      .reduce((sum, w) => sum + Number(w.amount), 0);

    const totalTradeProfit = tradingRecords.reduce(
      (sum, r) => sum + Number(r.profit),
      0
    );

    const totalTransferred = transfers.reduce(
      (sum, t) => sum + Number(t.amount),
      0
    );

    const depositBalance = Number(user.depositBalance);
    const profitBalance = Number(user.profitBalance);
    const referralBalance = Number(user.referralBalance);
    const netBalance = depositBalance + profitBalance + referralBalance;

    // Build combined transaction timeline
    const formatWallet = (w: string) => {
      switch (w) {
        case "PROFIT": return "Profit";
        case "REFERRAL": return "Referral";
        case "DEPOSIT": return "Deposit";
        default: return w;
      }
    };

    const transactions = [
      ...deposits.map((d) => ({
        id: d.id,
        type: "DEPOSIT" as const,
        amount: Number(d.amount),
        description: `Deposit via ${d.network}`,
        reference: d.txHash || "—",
        status: d.status,
        date: d.createdAt.toISOString(),
      })),
      ...withdrawals.map((w) => ({
        id: w.id,
        type: "WITHDRAWAL" as const,
        amount: -Number(w.amount),
        description: `Withdrawal to ${w.walletAddress.substring(0, 8)}...${w.walletAddress.slice(-6)} (${w.network})`,
        reference: w.txHash || "Pending",
        status: w.status,
        date: w.createdAt.toISOString(),
      })),
      ...tradingRecords.map((r) => ({
        id: r.id,
        type: "TRADE_PROFIT" as const,
        amount: Number(r.profit),
        description: `Trade ${r.direction} ${r.pair.symbol} (${r.pair.exchange})`,
        reference: r.id.substring(0, 12),
        status: "COMPLETED",
        date: r.createdAt.toISOString(),
      })),
      ...transfers.map((t) => ({
        id: t.id,
        type: "TRANSFER" as const,
        amount: Number(t.amount),
        description: `${formatWallet(t.fromWallet)} → ${formatWallet(t.toWallet)} wallet`,
        reference: t.id.substring(0, 12),
        status: "COMPLETED",
        date: t.createdAt.toISOString(),
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json({
      summary: {
        totalDeposited,
        totalPendingDeposits,
        totalWithdrawn,
        totalPendingWithdrawals,
        totalTradeProfit,
        totalTransferred,
        depositBalance,
        profitBalance,
        referralBalance,
        netBalance,
      },
      transactions,
      counts: {
        deposits: deposits.length,
        withdrawals: withdrawals.length,
        trades: tradingRecords.length,
        transfers: transfers.length,
      },
    });
  } catch (error) {
    console.error("Billing API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch billing data" },
      { status: 500 }
    );
  }
}

