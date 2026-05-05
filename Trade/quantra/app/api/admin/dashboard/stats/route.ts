import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

// Middleware to check if user is admin
async function checkAdmin(session: any) {
  if (!session?.user?.id) {
    return false;
  }

  if (session.user.adminSecretVerified !== true) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  return user?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    // Get query parameters for date range
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Build date filter
    const dateFilter: any = {};
    if (startDate) {
      dateFilter.gte = new Date(startDate);
    }
    if (endDate) {
      dateFilter.lte = new Date(endDate);
    }

    const where = startDate || endDate ? { createdAt: dateFilter } : {};
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    const lastMonth = new Date(today);
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    // Get all statistics in parallel
    const [
      totalUsers,
      activeUsers,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
      totalDeposits,
      totalWithdrawals,
      totalInvestments,
      activeInvestments,
      pendingWithdrawals,
      totalProfitDistributed,
      totalReferralEarnings,
      recentActivities,
      topInvestors,
      platformBalances,
    ] = await Promise.all([
      // User statistics
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true, isBanned: false } }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
          },
        },
      }),
      prisma.user.count({ where: { createdAt: { gte: lastWeek } } }),
      prisma.user.count({ where: { createdAt: { gte: lastMonth } } }),

      // Financial statistics
      prisma.deposit.aggregate({
        where: { status: "APPROVED", ...where },
        _sum: { amount: true },
      }),
      prisma.withdrawal.aggregate({
        where: { status: "APPROVED", ...where },
        _sum: { amount: true },
      }),
      prisma.investment.count({ where }),
      prisma.investment.count({ where: { status: "ACTIVE", ...where } }),
      prisma.withdrawal.count({ where: { status: "PENDING", ...where } }),

      // Profit and referral statistics
      prisma.profitLog.aggregate({
        where,
        _sum: { amount: true },
      }),
      prisma.referralEarning.aggregate({
        where,
        _sum: { amount: true },
      }),

      // Recent activities (last 10)
      prisma.$queryRaw`
        SELECT
          'DEPOSIT' as type,
          id,
          "userId" as "userId",
          amount,
          status,
          "createdAt" as "createdAt"
        FROM deposits
        WHERE "createdAt" >= NOW() - INTERVAL '7 days'
        UNION ALL
        SELECT
          'WITHDRAWAL' as type,
          id,
          "userId" as "userId",
          amount,
          status,
          "createdAt" as "createdAt"
        FROM withdrawals
        WHERE "createdAt" >= NOW() - INTERVAL '7 days'
        UNION ALL
        SELECT
          'INVESTMENT' as type,
          id,
          "userId" as "userId",
          amount,
          status,
          "createdAt" as "createdAt"
        FROM investments
        WHERE "createdAt" >= NOW() - INTERVAL '7 days'
        ORDER BY "createdAt" DESC
        LIMIT 10
      `,

      // Top investors by total investment amount
      prisma.investment.groupBy({
        by: ["userId"],
        _sum: {
          amount: true,
        },
        orderBy: {
          _sum: {
            amount: "desc",
          },
        },
        take: 5,
      }),

      // Platform balances
      prisma.user.aggregate({
        _sum: {
          depositBalance: true,
          profitBalance: true,
          referralBalance: true,
        },
      }),
    ]);

    // Get user details for top investors
    const topInvestorsWithDetails = await Promise.all(
      topInvestors.map(async (investor) => {
        const user = await prisma.user.findUnique({
          where: { id: investor.userId },
          select: {
            email: true,
            name: true,
            phone: true,
            country: true,
          },
        });

        return {
          userId: investor.userId,
          email: user?.email || "Unknown",
          name: user?.name || "Unknown",
          phone: user?.phone || "Unknown",
          country: user?.country || "Unknown",
          totalInvested: investor._sum.amount?.toNumber() || 0,
        };
      })
    );

    // Get user details for recent activities
    const recentActivitiesWithDetails = await Promise.all(
      (recentActivities as any[]).map(async (activity) => {
        const user = await prisma.user.findUnique({
          where: { id: activity.userId },
          select: {
            email: true,
            name: true,
          },
        });

        const numericAmount =
          typeof activity.amount === "number"
            ? activity.amount
            : typeof activity.amount?.toNumber === "function"
              ? activity.amount.toNumber()
              : Number(activity.amount);

        return {
          ...activity,
          userEmail: user?.email || "Unknown",
          userName: user?.name || "Unknown",
          amount: Number.isFinite(numericAmount) ? numericAmount : 0,
        };
      })
    );

    // Calculate growth percentages
    const lastWeekUsers = await prisma.user.count({
      where: {
        createdAt: {
          gte: new Date(lastWeek.getTime() - 7 * 24 * 60 * 60 * 1000),
          lt: lastWeek,
        },
      },
    });

    const userGrowth = lastWeekUsers > 0
      ? ((newUsersThisWeek - lastWeekUsers) / lastWeekUsers) * 100
      : newUsersThisWeek > 0 ? 100 : 0;

    // Get deposit and withdrawal amounts for last week for growth calculation
    const lastWeekDeposits = await prisma.deposit.aggregate({
      where: {
        status: "APPROVED",
        createdAt: {
          gte: new Date(lastWeek.getTime() - 7 * 24 * 60 * 60 * 1000),
          lt: lastWeek,
        },
      },
      _sum: { amount: true },
    });

    const lastWeekWithdrawals = await prisma.withdrawal.aggregate({
      where: {
        status: "APPROVED",
        createdAt: {
          gte: new Date(lastWeek.getTime() - 7 * 24 * 60 * 60 * 1000),
          lt: lastWeek,
        },
      },
      _sum: { amount: true },
    });

    const depositGrowth = lastWeekDeposits._sum.amount?.toNumber() || 0 > 0
      ? ((totalDeposits._sum.amount?.toNumber() || 0) - (lastWeekDeposits._sum.amount?.toNumber() || 0)) /
        (lastWeekDeposits._sum.amount?.toNumber() || 0) * 100
      : (totalDeposits._sum.amount?.toNumber() || 0) > 0 ? 100 : 0;

    const withdrawalGrowth = lastWeekWithdrawals._sum.amount?.toNumber() || 0 > 0
      ? ((totalWithdrawals._sum.amount?.toNumber() || 0) - (lastWeekWithdrawals._sum.amount?.toNumber() || 0)) /
        (lastWeekWithdrawals._sum.amount?.toNumber() || 0) * 100
      : (totalWithdrawals._sum.amount?.toNumber() || 0) > 0 ? 100 : 0;

    return NextResponse.json({
      success: true,
      stats: {
        overview: {
          totalUsers,
          activeUsers,
          newUsersToday,
          newUsersThisWeek,
          newUsersThisMonth,
          userGrowth: userGrowth.toFixed(1),
        },
        financial: {
          totalDeposits: totalDeposits._sum.amount?.toNumber() || 0,
          totalWithdrawals: totalWithdrawals._sum.amount?.toNumber() || 0,
          pendingWithdrawals,
          depositGrowth: depositGrowth.toFixed(1),
          withdrawalGrowth: withdrawalGrowth.toFixed(1),
        },
        investments: {
          totalInvestments,
          activeInvestments,
          completionRate: totalInvestments > 0
            ? ((totalInvestments - activeInvestments) / totalInvestments * 100).toFixed(1)
            : "0.0",
        },
        profits: {
          totalProfitDistributed: totalProfitDistributed._sum.amount?.toNumber() || 0,
          totalReferralEarnings: totalReferralEarnings._sum.amount?.toNumber() || 0,
        },
        platformBalances: {
          totalUserBalance: platformBalances._sum.depositBalance?.toNumber() || 0,
          totalDepositBalance: platformBalances._sum.depositBalance?.toNumber() || 0,
          totalProfitBalance: platformBalances._sum.profitBalance?.toNumber() || 0,
          totalReferralBalance: platformBalances._sum.referralBalance?.toNumber() || 0,
        },
        topInvestors: topInvestorsWithDetails,
        recentActivities: recentActivitiesWithDetails,
        dateRange: {
          startDate: startDate || null,
          endDate: endDate || null,
        },
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Admin dashboard stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard statistics" },
      { status: 500 }
    );
  }
}
