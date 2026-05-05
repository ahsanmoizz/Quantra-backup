import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/lib/auth-options";
import { prisma } from '@/lib/prisma';
import { Decimal } from '@prisma/client/runtime/library';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // Get user with balance fields directly on the user model
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get active investments
    const activeInvestments = await prisma.investment.findMany({
      where: {
        userId,
        status: 'ACTIVE',
      },
      include: {
        package: {
          select: {
            name: true,
            dailyRate: true,
            durationDays: true,
          },
        },
      },
    });

    // Calculate total invested amount
    const totalInvested = activeInvestments.reduce(
      (sum, inv) => sum.plus(inv.amount),
      new Decimal(0)
    );

    // Calculate total profit earned from investments
    const investmentProfitEarned = activeInvestments.reduce(
      (sum, inv) => sum.plus(inv.profitEarned || 0),
      new Decimal(0)
    );

    // Include realized trading profits from both history sources.
    const [tradingRecordProfitAgg, tradeRecordProfitAgg] = await Promise.all([
      prisma.tradingRecord.aggregate({
        where: { userId },
        _sum: { profit: true },
      }),
      prisma.tradeRecord.aggregate({
        where: { userId },
        _sum: { profit: true },
      }),
    ]);

    const tradingRecordProfit = new Decimal(tradingRecordProfitAgg._sum.profit || 0);
    const tradeRecordProfit = new Decimal(tradeRecordProfitAgg._sum.profit || 0);
    const totalProfitEarned = investmentProfitEarned
      .plus(tradingRecordProfit)
      .plus(tradeRecordProfit);

    // Get referral count
    const referralCount = await prisma.user.count({
      where: { referredBy: user.referralCode },
    });

    // Get recent transactions (using deposit/withdrawal models)
    const recentDeposits = await prisma.deposit.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    const recentWithdrawals = await prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // Get unread notifications count
    const unreadNotifications = await prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });

    // Format response
    const { depositBalance, profitBalance, referralBalance } = user;
    const totalAssets = depositBalance.plus(profitBalance).plus(referralBalance);

    const response = {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        country: user.country,
        isBanned: user.isBanned,
        createdAt: user.createdAt,
      },
      balances: {
        depositBalance: Number(depositBalance),
        profitBalance: Number(profitBalance),
        referralBalance: Number(referralBalance),
      },
      stats: {
        totalAssets: Number(totalAssets),
        totalInvested: Number(totalInvested),
        totalProfitEarned: Number(totalProfitEarned),
        activeInvestments: activeInvestments.length,
        totalReferrals: referralCount,
        unreadNotifications,
      },
      investments: activeInvestments.map((inv) => ({
        id: inv.id,
        packageName: inv.package?.name || 'Unknown Package',
        amount: Number(inv.amount),
        dailyRate: inv.package?.dailyRate || 0,
        duration: inv.package?.durationDays || 0,
        profitEarned: Number(inv.profitEarned || 0),
        startDate: inv.startDate,
        endDate: inv.endDate,
        status: inv.status,
      })),
      recentTransactions: [
        ...recentDeposits.map((d) => ({
          id: d.id,
          type: 'deposit' as const,
          amount: Number(d.amount),
          description: `Deposit - ${d.network || 'Manual'}`,
          status: d.status,
          createdAt: d.createdAt,
          reference: d.id,
        })),
        ...recentWithdrawals.map((w) => ({
          id: w.id,
          type: 'withdrawal' as const,
          amount: -Number(w.amount),
          description: `Withdrawal to ${w.network || 'Bank'}`,
          status: w.status,
          createdAt: w.createdAt,
          reference: w.id,
        })),
      ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10),
      announcement: null,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}
