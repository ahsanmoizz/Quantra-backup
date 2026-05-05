import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

async function checkAdmin(session: any) {
  if (!session?.user?.id) return false;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });
  return user?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: any = {};
    if (type && type !== "ALL") where.type = type;

    const [profitLogs, total] = await Promise.all([
      prisma.profitLog.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true } },
          investment: { select: { id: true, package: { select: { name: true } } } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.profitLog.count({ where }),
    ]);

    // Aggregate stats
    const allLogs = await prisma.profitLog.findMany({
      select: { amount: true, type: true },
    });
    const stats = {
      totalLogs: allLogs.length,
      totalDistributed: allLogs.reduce((sum, l) => sum + Number(l.amount), 0),
      dailyCount: allLogs.filter((l) => l.type === "DAILY").length,
      referralCount: allLogs.filter((l) => l.type === "REFERRAL").length,
      bonusCount: allLogs.filter((l) => l.type === "BONUS").length,
      dailyTotal: allLogs.filter((l) => l.type === "DAILY").reduce((sum, l) => sum + Number(l.amount), 0),
      referralTotal: allLogs.filter((l) => l.type === "REFERRAL").reduce((sum, l) => sum + Number(l.amount), 0),
      bonusTotal: allLogs.filter((l) => l.type === "BONUS").reduce((sum, l) => sum + Number(l.amount), 0),
    };

    const formatted = profitLogs.map((log) => ({
      id: log.id,
      userId: log.userId,
      userEmail: log.user.email,
      userName: log.user.name,
      investmentId: log.investmentId,
      packageName: log.investment?.package?.name || null,
      amount: Number(log.amount),
      rate: Number(log.rate),
      type: log.type,
      createdAt: log.createdAt,
    }));

    return NextResponse.json({
      success: true,
      profitLogs: formatted,
      stats,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin get profits error:", error);
    return NextResponse.json({ error: "Failed to fetch profit distribution" }, { status: 500 });
  }
}

