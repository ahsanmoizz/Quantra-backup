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

    const userId = session.user.id;

    // Get user security settings and recent activity
    const [user, recentLogins, apiKeys] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          twoFactorEnabled: true,
          loginAlerts: true,
          suspiciousActivityAlerts: true,
          sessionTimeout: true,
        },
      }),
      prisma.loginHistory.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          ipAddress: true,
          userAgent: true,
          location: true,
          success: true,
          createdAt: true,
        },
      }),
      prisma.apiKey.findMany({
        where: { userId },
        select: {
          id: true,
          exchange: true,
          apiKey: true,
          createdAt: true,
          lastValidated: true,
        },
      }),
    ]);

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      settings: {
        twoFactorAuth: user.twoFactorEnabled ?? false,
        loginAlerts: user.loginAlerts ?? true,
        deviceManagement: user.suspiciousActivityAlerts ?? true,
        sessionTimeout: user.sessionTimeout ? user.sessionTimeout * 60 : 30, // Convert hours to minutes
      },
      recentLogins,
      apiKeys,
    });
  } catch (error) {
    console.error("Get security settings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch security settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();
    const {
      twoFactorAuth,
      loginAlerts,
      deviceManagement,
      sessionTimeout,
    } = body;

    // Convert session timeout from minutes to hours for database
    const sessionTimeoutHours = sessionTimeout !== undefined ? Math.floor(sessionTimeout / 60) : undefined;

    // Validate session timeout (in hours)
    if (sessionTimeoutHours !== undefined) {
      if (sessionTimeoutHours < 1 || sessionTimeoutHours > 720) {
        return NextResponse.json(
          { error: "Session timeout must be between 1 and 720 hours" },
          { status: 400 }
        );
      }
    }

    // Update security settings with converted field names
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: twoFactorAuth ?? undefined,
        loginAlerts: loginAlerts ?? undefined,
        suspiciousActivityAlerts: deviceManagement ?? undefined,
        sessionTimeout: sessionTimeoutHours ?? undefined,
      },
      select: {
        id: true,
        twoFactorEnabled: true,
        loginAlerts: true,
        suspiciousActivityAlerts: true,
        sessionTimeout: true,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: "Security Settings Updated",
        message: "Your security preferences have been updated successfully.",
        type: "SUCCESS",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Security settings updated successfully",
      settings: {
        twoFactorAuth: updatedUser.twoFactorEnabled ?? false,
        loginAlerts: updatedUser.loginAlerts ?? true,
        deviceManagement: updatedUser.suspiciousActivityAlerts ?? true,
        sessionTimeout: updatedUser.sessionTimeout ? updatedUser.sessionTimeout * 60 : 30, // Convert hours to minutes
      },
    });
  } catch (error) {
    console.error("Update security settings error:", error);
    return NextResponse.json(
      { error: "Failed to update security settings" },
      { status: 500 }
    );
  }
}
