import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const investmentId = searchParams.get("investmentId");
    const type = searchParams.get("type"); // DAILY, REFERRAL, BONUS
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 200);
    const page = parseInt(searchParams.get("page") || "1");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { userId: session.user.id };
    if (investmentId) where.investmentId = investmentId;
    if (type) where.type = type;

    const [profitLogs, total] = await Promise.all([
      prisma.profitLog.findMany({
        where,
        include: {
          investment: {
            select: { package: { select: { name: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.profitLog.count({ where }),
    ]);

    // Transform logs to include packageName at top level for convenience
    const logs = profitLogs.map((log) => ({
      id: log.id,
      userId: log.userId,
      investmentId: log.investmentId,
      amount: Number(log.amount),
      rate: Number(log.rate),
      type: log.type,
      createdAt: log.createdAt,
      packageName: log.investment?.package?.name ?? null,
    }));

    const totalAmount = await prisma.profitLog.aggregate({
      where,
      _sum: { amount: true },
    });

    return NextResponse.json({
      success: true,
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      totals: {
        amount: Number(totalAmount._sum.amount || 0),
      },
    });
  } catch (error) {
    console.error("Error fetching profit logs:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch profit logs" },
      { status: 500 }
    );
  }
}

