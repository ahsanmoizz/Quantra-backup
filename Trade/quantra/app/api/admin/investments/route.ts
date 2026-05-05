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
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status && status !== "ALL") where.status = status;
    if (search) {
      where.OR = [
        { user: { email: { contains: search, mode: "insensitive" } } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { package: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [investments, total] = await Promise.all([
      prisma.investment.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true } },
          package: { select: { id: true, name: true, dailyRate: true, durationDays: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.investment.count({ where }),
    ]);

    // Stats
    const allInvestments = await prisma.investment.findMany({
      select: { amount: true, profitEarned: true, status: true },
    });
    const stats = {
      total: allInvestments.length,
      active: allInvestments.filter((i) => i.status === "ACTIVE").length,
      completed: allInvestments.filter((i) => i.status === "COMPLETED").length,
      cancelled: allInvestments.filter((i) => i.status === "CANCELLED").length,
      totalInvested: allInvestments.reduce((sum, i) => sum + Number(i.amount), 0),
      totalProfit: allInvestments.reduce((sum, i) => sum + Number(i.profitEarned), 0),
    };

    const formatted = investments.map((i) => ({
      id: i.id,
      userId: i.userId,
      userEmail: i.user.email,
      userName: i.user.name,
      packageId: i.packageId,
      packageName: i.package.name,
      packageDailyRate: Number(i.package.dailyRate),
      packageDuration: i.package.durationDays,
      amount: Number(i.amount),
      profitEarned: Number(i.profitEarned),
      startDate: i.startDate,
      endDate: i.endDate,
      status: i.status,
      createdAt: i.createdAt,
      updatedAt: i.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      investments: formatted,
      stats,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin get investments error:", error);
    return NextResponse.json({ error: "Failed to fetch investments" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { id, status } = body;

    if (!id || !status || !["ACTIVE", "COMPLETED", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Valid ID and status required" }, { status: 400 });
    }

    const investment = await prisma.investment.findUnique({
      where: { id },
      include: { user: { select: { id: true, email: true, name: true } }, package: true },
    });

    if (!investment) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    // If cancelling, return principal to deposit balance
    if (status === "CANCELLED" && investment.status === "ACTIVE") {
      await prisma.user.update({
        where: { id: investment.userId },
        data: { depositBalance: { increment: investment.amount } },
      });
    }

    const updated = await prisma.investment.update({
      where: { id },
      data: { status },
    });

    const title = `Investment ${status === "COMPLETED" ? "Completed" : status === "CANCELLED" ? "Cancelled" : "Updated"}`;
    const message = status === "CANCELLED"
      ? `Your ${investment.package.name} investment has been cancelled. Principal of $${Number(investment.amount).toFixed(2)} returned.`
      : `Your ${investment.package.name} investment status has been updated to ${status}.`;

    await prisma.notification.create({ data: { userId: investment.userId, title, message, type: "INFO" as any } });
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "Investment Updated",
        message: `Investment #${investment.id.substring(0, 8)} for ${investment.user.email} set to ${status}.`,
        type: "INFO",
      },
    });

    return NextResponse.json({ success: true, message: `Investment updated to ${status}`, investment: updated });
  } catch (error) {
    console.error("Admin update investment error:", error);
    return NextResponse.json({ error: "Failed to update investment" }, { status: 500 });
  }
}

