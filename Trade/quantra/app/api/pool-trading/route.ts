import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/lib/auth-options";
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Fetch all data in parallel for performance
    const [packages, activeInvestments, allInvestments, profitLogs, totalInvestedAgg, totalProfitAgg] = await Promise.all([
      prisma.investmentPackage.findMany({
        where: { isActive: true },
        orderBy: { minAmount: 'asc' },
      }),
      prisma.investment.findMany({
        where: { userId, status: 'ACTIVE' },
        include: {
          package: { select: { name: true, dailyRate: true, durationDays: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.investment.findMany({
        where: { userId },
        include: {
          package: { select: { name: true, dailyRate: true, durationDays: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.profitLog.findMany({
        where: { userId },
        include: {
          investment: {
            select: {
              id: true,
              amount: true,
              package: { select: { name: true, dailyRate: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.investment.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
      prisma.profitLog.aggregate({
        where: { userId },
        _sum: { amount: true },
      }),
    ]);

    // Calculate active investment details
    const now = new Date();
    const investmentsWithDetails = activeInvestments.map((investment) => {
      const pkg = investment.package;
      const endDate = new Date(investment.endDate);
      const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      return {
        id: investment.id,
        packageName: pkg?.name ?? 'Unknown',
        amount: investment.amount.toNumber(),
        dailyRate: pkg ? Number(pkg.dailyRate) : 0,
        durationDays: pkg?.durationDays ?? 0,
        daysRemaining,
        profitEarned: investment.profitEarned.toNumber(),
        startDate: investment.startDate,
        endDate: investment.endDate,
        status: investment.status,
      };
    });

    // Format investment history
    const investmentHistory = allInvestments.map((investment) => ({
      id: investment.id,
      packageName: investment.package?.name || 'Unknown Package',
      amount: investment.amount.toNumber(),
      profitEarned: investment.profitEarned.toNumber(),
      dailyRate: investment.package ? Number(investment.package.dailyRate) : 0,
      durationDays: investment.package?.durationDays ?? 0,
      status: investment.status,
      startDate: investment.startDate,
      endDate: investment.endDate,
    }));

    // Format profit logs with full detail
    const formattedProfitLogs = profitLogs.map((log) => ({
      id: log.id,
      amount: log.amount.toNumber(),
      rate: log.rate.toNumber(),
      type: log.type,
      investmentId: log.investmentId,
      packageName: log.investment?.package?.name || null,
      investmentAmount: log.investment?.amount?.toNumber() || null,
      date: log.createdAt,
      description: log.type === 'DAILY'
        ? `AI Trading Return — ${log.investment?.package?.name || 'Investment'}`
        : log.type === 'REFERRAL'
          ? 'Referral Commission'
          : 'Bonus Reward',
      reference: log.investmentId
        ? `INV-${log.investmentId.substring(0, 8).toUpperCase()}`
        : `LOG-${log.id.substring(0, 8).toUpperCase()}`,
    }));

    // Calculate income breakdown by type
    const dailyTotal = profitLogs.filter(l => l.type === 'DAILY').reduce((s, l) => s + l.amount.toNumber(), 0);
    const referralTotal = profitLogs.filter(l => l.type === 'REFERRAL').reduce((s, l) => s + l.amount.toNumber(), 0);
    const bonusTotal = profitLogs.filter(l => l.type === 'BONUS').reduce((s, l) => s + l.amount.toNumber(), 0);
    const totalProfit = dailyTotal + referralTotal + bonusTotal;

    // Calculate per-investment breakdown
    const investmentBreakdown = allInvestments.map((inv) => {
      const invLogs = profitLogs.filter(l => l.investmentId === inv.id);
      const invProfit = invLogs.reduce((s, l) => s + l.amount.toNumber(), 0);
      return {
        investmentId: inv.id,
        packageName: inv.package?.name || 'Unknown',
        investedAmount: inv.amount.toNumber(),
        totalProfit: inv.profitEarned.toNumber() + invProfit,
        rewardCount: invLogs.length,
        status: inv.status,
      };
    });

    const formattedPackages = packages.map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      minAmount: pkg.minAmount.toNumber(),
      maxAmount: pkg.maxAmount.toNumber(),
      dailyRate: pkg.dailyRate.toNumber(),
      durationDays: pkg.durationDays,
      robotFee: pkg.robotFee.toNumber(),
    }));

    return NextResponse.json({
      userBalance: user.depositBalance.toNumber(),
      hasPaidRobotFee: user.hasPaidRobotFee || false,
      packages: formattedPackages,
      activeInvestments: investmentsWithDetails,
      investmentHistory,
      profitLogs: formattedProfitLogs,
      incomeBreakdown: {
        dailyTotal,
        referralTotal,
        bonusTotal,
        totalProfit,
      },
      investmentBreakdown,
      stats: {
        totalInvested: totalInvestedAgg._sum.amount?.toNumber() || 0,
        totalProfitEarned: totalProfitAgg._sum.amount?.toNumber() || 0,
        activeInvestmentsCount: activeInvestments.length,
      },
    });
  } catch (error) {
    console.error('Error fetching pool trading data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pool trading data' },
      { status: 500 }
    );
  }
}
