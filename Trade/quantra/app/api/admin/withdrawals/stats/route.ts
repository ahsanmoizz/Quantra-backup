import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

// Middleware to check if user is admin
async function checkAdmin(session: any) {
  if (!session?.user?.id) {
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

    // Get withdrawal statistics
    const [
      totalWithdrawals,
      pendingWithdrawals,
      approvedWithdrawals,
      rejectedWithdrawals,
      totalAmount,
      pendingAmount,
      approvedAmount,
      rejectedAmount,
      recentWithdrawals,
      topUsers,
    ] = await Promise.all([
      // Counts
      prisma.withdrawal.count({ where }),
      prisma.withdrawal.count({ where: { ...where, status: "PENDING" } }),
      prisma.withdrawal.count({ where: { ...where, status: "APPROVED" } }),
      prisma.withdrawal.count({ where: { ...where, status: "REJECTED" } }),

      // Amounts
      prisma.withdrawal.aggregate({
        where,
        _sum: { amount: true },
      }),
      prisma.withdrawal.aggregate({
        where: { ...where, status: "PENDING" },
        _sum: { amount: true },
      }),
      prisma.withdrawal.aggregate({
        where: { ...where, status: "APPROVED" },
        _sum: { amount: true },
      }),
      prisma.withdrawal.aggregate({
        where: { ...where, status: "REJECTED" },
        _sum: { amount: true },
      }),

      // Recent withdrawals (last 10)
      prisma.withdrawal.findMany({
        where,
        include: {
          user: {
            select: {
              email: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      }),

      // Top users by withdrawal amount
      prisma.withdrawal.groupBy({
        where,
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
    ]);

    // Get user details for top users
    const topUsersWithDetails = await Promise.all(
      topUsers.map(async (user) => {
        const userDetails = await prisma.user.findUnique({
          where: { id: user.userId },
          select: {
            email: true,
            name: true,
            phone: true,
            country: true,
          },
        });

        return {
          userId: user.userId,
          email: userDetails?.email || "Unknown",
          name: userDetails?.name || "Unknown",
          phone: userDetails?.phone || "Unknown",
          country: userDetails?.country || "Unknown",
          totalWithdrawn: user._sum.amount?.toNumber() || 0,
        };
      })
    );

    // Format recent withdrawals
    const formattedRecentWithdrawals = recentWithdrawals.map((withdrawal) => ({
      id: withdrawal.id,
      userId: withdrawal.userId,
      userEmail: withdrawal.user.email,
      userName: withdrawal.user.name,
      walletType: withdrawal.walletType,
      amount: withdrawal.amount.toNumber(),
      netAmount: withdrawal.netAmount.toNumber(),
      status: withdrawal.status,
      network: withdrawal.network,
      createdAt: withdrawal.createdAt,
    }));

    // Calculate percentages
    const pendingPercent = totalWithdrawals > 0 ? (pendingWithdrawals / totalWithdrawals) * 100 : 0;
    const approvedPercent = totalWithdrawals > 0 ? (approvedWithdrawals / totalWithdrawals) * 100 : 0;
    const rejectedPercent = totalWithdrawals > 0 ? (rejectedWithdrawals / totalWithdrawals) * 100 : 0;

    return NextResponse.json({
      success: true,
      stats: {
        counts: {
          total: totalWithdrawals,
          pending: pendingWithdrawals,
          approved: approvedWithdrawals,
          rejected: rejectedWithdrawals,
          percentages: {
            pending: pendingPercent.toFixed(1),
            approved: approvedPercent.toFixed(1),
            rejected: rejectedPercent.toFixed(1),
          },
        },
        amounts: {
          total: totalAmount._sum.amount?.toNumber() || 0,
          pending: pendingAmount._sum.amount?.toNumber() || 0,
          approved: approvedAmount._sum.amount?.toNumber() || 0,
          rejected: rejectedAmount._sum.amount?.toNumber() || 0,
        },
        recentWithdrawals: formattedRecentWithdrawals,
        topUsers: topUsersWithDetails,
        dateRange: {
          startDate: startDate || null,
          endDate: endDate || null,
        },
      },
    });
  } catch (error) {
    console.error("Admin withdrawal stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch withdrawal statistics" },
      { status: 500 }
    );
  }
}
