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

    // Get user with direct balance fields
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get investment history (all investments)
    const investments = await prisma.investment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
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

    // Get referral commissions from ReferralEarning model
    const referralCommissions = await prisma.referralEarning.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Get recent deposits
    const recentDeposits = await prisma.deposit.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get recent withdrawals
    const recentWithdrawals = await prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get profit logs
    const profitLogs = await prisma.profitLog.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Format response
    const response = {
      wallets: {
        deposit: {
          balance: user.depositBalance,
          transactions: [
            ...recentDeposits.map(d => ({
              id: d.id,
              type: 'deposit' as const,
              amount: d.amount,
              status: d.status,
              date: d.createdAt,
            })),
            ...recentWithdrawals.map(w => ({
              id: w.id,
              type: 'withdrawal' as const,
              amount: w.amount,
              status: w.status,
              date: w.createdAt,
            })),
          ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 10),
        },
        profit: {
          balance: user.profitBalance,
          transactions: profitLogs.map(log => ({
            id: log.id,
            amount: log.amount,
            type: log.type,
            date: log.createdAt,
          })),
        },
        referral: {
          balance: user.referralBalance,
          commissions: referralCommissions.map(com => ({
            id: com.id,
            amount: com.amount,
            level: com.level,
            date: com.createdAt,
          })),
        },
      },
      investmentHistory: investments.map(inv => ({
        id: inv.id,
        packageName: inv.package?.name || 'Unknown Package',
        investAmount: inv.amount,
        dailyRate: inv.package?.dailyRate || new Decimal(0),
        profitEarned: inv.profitEarned || new Decimal(0),
        status: inv.status,
        startDate: inv.startDate,
        endDate: inv.endDate,
      })),
      totalAssets: user.depositBalance
        .plus(user.profitBalance)
        .plus(user.referralBalance),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching wallet data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch wallet data' },
      { status: 500 }
    );
  }
}
