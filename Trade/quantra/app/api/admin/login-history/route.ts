import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const [loginHistory, total, lastLogin] = await Promise.all([
      prisma.loginHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.loginHistory.count({ where: { userId } }),
      prisma.loginHistory.findFirst({
        where: { userId, success: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // Calculate statistics
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const logins24h = await prisma.loginHistory.count({
      where: {
        userId,
        createdAt: { gte: last24Hours },
        success: true,
      },
    });

    const logins7d = await prisma.loginHistory.count({
      where: {
        userId,
        createdAt: { gte: last7Days },
        success: true,
      },
    });

    const logins30d = await prisma.loginHistory.count({
      where: {
        userId,
        createdAt: { gte: last30Days },
        success: true,
      },
    });

    return NextResponse.json({
      success: true,
      user,
      logins: loginHistory,
      stats: {
        totalLogins: total,
        lastLogin: lastLogin?.createdAt,
        lastLoginIp: lastLogin?.ipAddress,
        logins24h,
        logins7d,
        logins30d,
      },
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching login history:", error);
    return NextResponse.json(
      { error: "Failed to fetch login history" },
      { status: 500 }
    );
  }
}
