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

    // Get user with all settings
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        // Notification settings
        emailNotifications: true,
        pushNotifications: true,
        tradingAlerts: true,
        depositAlerts: true,
        withdrawalAlerts: true,
        referralAlerts: true,
        newsUpdates: true,
        // Security settings
        twoFactorEnabled: true,
        loginAlerts: true,
        suspiciousActivityAlerts: true,
        sessionTimeout: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Format response to match frontend expectations
    const response = {
      success: true,
      notificationSettings: {
        emailNotifications: user.emailNotifications ?? true,
        pushNotifications: user.pushNotifications ?? true,
        tradingAlerts: user.tradingAlerts ?? true,
        depositAlerts: user.depositAlerts ?? true,
        withdrawalAlerts: user.withdrawalAlerts ?? true,
        referralAlerts: user.referralAlerts ?? true,
        newsUpdates: user.newsUpdates ?? true,
      },
      securitySettings: {
        twoFactorAuth: user.twoFactorEnabled ?? false,
        loginAlerts: user.loginAlerts ?? true,
        deviceManagement: user.suspiciousActivityAlerts ?? true,
        sessionTimeout: user.sessionTimeout ? user.sessionTimeout * 60 : 30, // Convert hours to minutes
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Get user settings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user settings" },
      { status: 500 }
    );
  }
}
