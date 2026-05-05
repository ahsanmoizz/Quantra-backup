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

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isBanned: true,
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
      user,
    });
  } catch (error) {
    console.error("Error fetching account restrictions:", error);
    return NextResponse.json(
      { error: "Failed to fetch account restrictions" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, action, reason } = body;

    if (!userId || !["SUSPEND", "UNSUSPEND"].includes(action)) {
      return NextResponse.json(
        { error: "Invalid request parameters" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (action === "SUSPEND") {
      if (user.isBanned) {
        return NextResponse.json(
          { error: "User is already suspended" },
          { status: 400 }
        );
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { isBanned: true },
      });

      // Log the action
      const { logUserActivity } = await import("@/lib/audit-log");
      await logUserActivity({
        userId: session.user.id,
        action: "USER_SUSPENDED",
        description: `Suspended user ${user.email}. Reason: ${reason || "No reason provided"}`,
      });

      // Create notification for user
      await prisma.notification.create({
        data: {
          userId,
          title: "Account Suspended",
          message: `Your account has been suspended by our team. Reason: ${reason || "Policy violation"}. Please contact support for more information.`,
          type: "ERROR",
        },
      });

      return NextResponse.json({
        success: true,
        message: "User suspended successfully",
        user: updatedUser,
      });
    } else {
      if (!user.isBanned) {
        return NextResponse.json(
          { error: "User is not suspended" },
          { status: 400 }
        );
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { isBanned: false },
      });

      // Log the action
      const { logUserActivity } = await import("@/lib/audit-log");
      await logUserActivity({
        userId: session.user.id,
        action: "USER_UNSUSPENDED",
        description: `Unsuspended user ${user.email}`,
      });

      // Create notification for user
      await prisma.notification.create({
        data: {
          userId,
          title: "Account Reactivated",
          message: "Your account suspension has been lifted. You can now use the platform again.",
          type: "SUCCESS",
        },
      });

      return NextResponse.json({
        success: true,
        message: "User unsuspended successfully",
        user: updatedUser,
      });
    }
  } catch (error) {
    console.error("Error updating account restrictions:", error);
    return NextResponse.json(
      { error: "Failed to update account restrictions" },
      { status: 500 }
    );
  }
}
