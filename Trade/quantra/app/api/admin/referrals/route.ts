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

// GET — Admin views all referral earnings, per-level breakdown
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const level = searchParams.get("level");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "30");
    const skip = (page - 1) * limit;

    // Build filter conditions
    const where: any = {};
    if (level && level !== "ALL") where.level = parseInt(level);
    if (search) {
      where.OR = [
        { user: { email: { contains: search, mode: "insensitive" } } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { referredUser: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    // Get referral earnings with user details
    const [earnings, total] = await Promise.all([
      prisma.referralEarning.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true, referralCode: true, referralBalance: true } },
          referredUser: { select: { id: true, email: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.referralEarning.count({ where }),
    ]);

    // Aggregate stats
    const allEarnings = await prisma.referralEarning.findMany({
      select: { amount: true, level: true },
    });

    const stats = {
      totalEarnings: allEarnings.reduce((sum, e) => sum + Number(e.amount), 0),
      totalRecords: allEarnings.length,
      level1Total: allEarnings.filter((e) => e.level === 1).reduce((sum, e) => sum + Number(e.amount), 0),
      level1Count: allEarnings.filter((e) => e.level === 1).length,
      level2Total: allEarnings.filter((e) => e.level === 2).reduce((sum, e) => sum + Number(e.amount), 0),
      level2Count: allEarnings.filter((e) => e.level === 2).length,
      level3Total: allEarnings.filter((e) => e.level === 3).reduce((sum, e) => sum + Number(e.amount), 0),
      level3Count: allEarnings.filter((e) => e.level === 3).length,
    };

    // Get top earners
    const usersWithBalance = await prisma.user.findMany({
      where: { referralBalance: { gt: 0 } },
      select: { id: true, email: true, name: true, referralBalance: true },
      orderBy: { referralBalance: "desc" },
      take: 10,
    });

    const topEarners = usersWithBalance.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      pendingBalance: Number(u.referralBalance),
    }));

    const formatted = earnings.map((e) => ({
      id: e.id,
      userId: e.userId,
      userEmail: e.user.email,
      userName: e.user.name,
      userReferralCode: e.user.referralCode,
      userPendingBalance: Number(e.user.referralBalance),
      referredUserId: e.referredUserId,
      referredUserEmail: e.referredUser.email,
      referredUserName: e.referredUser.name,
      level: e.level,
      amount: Number(e.amount),
      source: e.source,
      sourceId: e.sourceId,
      createdAt: e.createdAt,
    }));

    return NextResponse.json({
      success: true,
      earnings: formatted,
      stats,
      topEarners,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin get referral earnings error:", error);
    return NextResponse.json({ error: "Failed to fetch referral earnings" }, { status: 500 });
  }
}

// POST — Admin releases referral balance to deposit balance for a user
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { userId, amount } = body;

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, referralBalance: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const releaseAmount = amount && amount > 0 ? Math.min(amount, Number(user.referralBalance)) : Number(user.referralBalance);

    if (releaseAmount <= 0) {
      return NextResponse.json({ error: "No referral balance to release" }, { status: 400 });
    }

    // Atomic: move from referralBalance → depositBalance
    const result = await prisma.$transaction(async (tx) => {
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          referralBalance: { decrement: releaseAmount },
          depositBalance: { increment: releaseAmount },
        },
      });

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: userId,
          type: "REFERRAL_RELEASE",
          amount: releaseAmount,
          description: `Referral commission released: $${releaseAmount.toFixed(2)} moved from referral wallet to deposit wallet`,
          status: "COMPLETED",
        },
      });

      // Notify user
      await tx.notification.create({
        data: {
          userId: userId,
          title: "Referral Commission Released",
          message: `$${releaseAmount.toFixed(2)} referral commission has been released to your deposit wallet.`,
          type: "SUCCESS",
        },
      });

      // Notify admin
      await tx.notification.create({
        data: {
          userId: session!.user.id,
          title: "Referral Release Processed",
          message: `$${releaseAmount.toFixed(2)} released to ${user.email}'s deposit wallet.`,
          type: "INFO",
        },
      });

      return updatedUser;
    });

    return NextResponse.json({
      success: true,
      message: `$${releaseAmount.toFixed(2)} released to ${user.email}'s deposit wallet`,
      updatedBalance: {
        referralBalance: Number(result.referralBalance),
        depositBalance: Number(result.depositBalance),
      },
    });
  } catch (error) {
    console.error("Admin release referral error:", error);
    return NextResponse.json({ error: "Failed to release referral balance" }, { status: 500 });
  }
}
