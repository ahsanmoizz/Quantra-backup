import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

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

    // Get user's active investments
    const investments = await prisma.investment.findMany({
      where: {
        userId: session.user.id,
        status: "ACTIVE",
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
      orderBy: {
        createdAt: "desc",
      },
    });

    // Calculate days remaining and profit earned
    const investmentsWithDetails = investments.map((investment) => {
      const now = new Date();
      const endDate = new Date(investment.endDate);
      const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      const pkg = investment.package;
      // Calculate daily profit
      const dailyProfit = pkg ? (investment.amount.toNumber() * Number(pkg.dailyRate)) / 100 : 0;

      // Calculate days passed
      const startDate = new Date(investment.startDate);
      const daysPassed = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const profitEarned = dailyProfit * Math.min(daysPassed, pkg?.durationDays ?? 0);

      return {
        id: investment.id,
        packageName: pkg?.name ?? 'Unknown',
        amount: investment.amount.toNumber(),
        dailyRate: pkg ? Number(pkg.dailyRate) : 0,
        durationDays: pkg?.durationDays ?? 0,
        daysRemaining,
        profitEarned: investment.profitEarned.toNumber() + profitEarned,
        startDate: investment.startDate,
        endDate: investment.endDate,
        status: investment.status,
      };
    });

    return NextResponse.json({
      success: true,
      investments: investmentsWithDetails,
      count: investments.length,
    });
  } catch (error) {
    console.error("Get active investments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch investments" },
      { status: 500 }
    );
  }
}
