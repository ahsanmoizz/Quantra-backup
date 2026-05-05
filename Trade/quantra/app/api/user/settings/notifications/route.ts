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

    // Get user notification settings
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        emailNotifications: true,
        pushNotifications: true,
        tradingAlerts: true,
        depositAlerts: true,
        withdrawalAlerts: true,
        referralAlerts: true,
        newsUpdates: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      settings: {
        emailNotifications: user.emailNotifications ?? true,
        pushNotifications: user.pushNotifications ?? true,
        tradingAlerts: user.tradingAlerts ?? true,
        depositAlerts: user.depositAlerts ?? true,
        withdrawalAlerts: user.withdrawalAlerts ?? true,
        referralAlerts: user.referralAlerts ?? true,
        newsUpdates: user.newsUpdates ?? true,
      },
    });
  } catch (error) {
    console.error("Get notification settings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch notification settings" },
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
      emailNotifications,
      pushNotifications,
      tradingAlerts,
      depositAlerts,
      withdrawalAlerts,
      referralAlerts,
      newsUpdates,
    } = body;

    // Update notification settings
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        emailNotifications: emailNotifications ?? undefined,
        pushNotifications: pushNotifications ?? undefined,
        tradingAlerts: tradingAlerts ?? undefined,
        depositAlerts: depositAlerts ?? undefined,
        withdrawalAlerts: withdrawalAlerts ?? undefined,
        referralAlerts: referralAlerts ?? undefined,
        newsUpdates: newsUpdates ?? undefined,
      },
      select: {
        id: true,
        emailNotifications: true,
        pushNotifications: true,
        tradingAlerts: true,
        depositAlerts: true,
        withdrawalAlerts: true,
        referralAlerts: true,
        newsUpdates: true,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: "Notification Settings Updated",
        message: "Your notification preferences have been updated successfully.",
        type: "SUCCESS",
      },
    });

    // Send confirmation email if email notifications are enabled
    if (updatedUser.emailNotifications) {
      try {
        const { sendEmail } = await import("@/lib/mailer");
        const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
        if (user) {
          await sendEmail({
            to: user.email,
            subject: "QUANTRA — Notification Preferences Updated",
            html: `
              <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
                <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:22px;margin-bottom:20px;">QUANTRA</h1>
                <div style="padding:16px;background:#1A1F2E;border-left:4px solid #22C55E;border-radius:8px;">
                  <h2 style="font-size:16px;margin:0 0 8px 0;">Notification Settings Updated</h2>
                  <p style="font-size:14px;color:#CBD5E1;margin:0;">Your notification preferences have been saved. You will receive email alerts based on your selected categories.</p>
                </div>
                <p style="font-size:12px;color:#6B7280;margin-top:16px;">Manage your preferences in Settings → Notifications.</p>
              </div>
            `,
          });
        }
      } catch (emailErr) {
        console.error("Failed to send notification settings email:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Notification settings updated successfully",
      settings: updatedUser,
    });
  } catch (error) {
    console.error("Update notification settings error:", error);
    return NextResponse.json(
      { error: "Failed to update notification settings" },
      { status: 500 }
    );
  }
}
