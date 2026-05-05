import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const [loginHistory, total] = await Promise.all([
      prisma.loginHistory.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.loginHistory.count({ where: { userId: session.user.id } }),
    ]);

    return NextResponse.json({
      success: true,
      logins: loginHistory,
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, ipAddress, userAgent, location, success } = body;

    if (!userId || !ipAddress) {
      return NextResponse.json(
        { error: "User ID and IP address are required" },
        { status: 400 }
      );
    }

    const loginRecord = await prisma.loginHistory.create({
      data: {
        userId,
        ipAddress,
        userAgent: userAgent || null,
        location: location || null,
        success: success !== false,
      },
    });

    return NextResponse.json({
      success: true,
      login: loginRecord,
    });
  } catch (error) {
    console.error("Error logging login:", error);
    return NextResponse.json(
      { error: "Failed to log login" },
      { status: 500 }
    );
  }
}
