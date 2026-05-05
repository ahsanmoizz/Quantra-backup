import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

// Middleware to check if user is admin
async function checkAdmin(session: any) {
  if (!session?.user?.id) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });

  return user?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    if (status && status !== "ALL") {
      where.status = status;
    }

    // Get withdrawals with user info
    const [withdrawals, total] = await Promise.all([
      prisma.withdrawal.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              phone: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
      prisma.withdrawal.count({ where }),
    ]);

    // Format response
    const formattedWithdrawals = withdrawals.map((withdrawal) => ({
      id: withdrawal.id,
      userId: withdrawal.userId,
      userEmail: withdrawal.user.email,
      userName: withdrawal.user.name,
      userPhone: withdrawal.user.phone,
      walletType: withdrawal.walletType,
      amount: withdrawal.amount.toNumber(),
      netAmount: withdrawal.netAmount.toNumber(),
      walletAddress: withdrawal.walletAddress,
      network: withdrawal.network,
      txHash: withdrawal.txHash,
      status: withdrawal.status,
      adminNote: withdrawal.adminNote,
      createdAt: withdrawal.createdAt,
      updatedAt: withdrawal.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      withdrawals: formattedWithdrawals,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin get withdrawals error:", error);
    return NextResponse.json(
      { error: "Failed to fetch withdrawals" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, status, txHash, adminNote } = body;

    // Validate input
    if (!id) {
      return NextResponse.json(
        { error: "Withdrawal ID is required" },
        { status: 400 }
      );
    }

    if (!status || !["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json(
        { error: "Valid status is required (PENDING, APPROVED, or REJECTED)" },
        { status: 400 }
      );
    }

    // Get withdrawal
    const withdrawal = await prisma.withdrawal.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    if (!withdrawal) {
      return NextResponse.json(
        { error: "Withdrawal not found" },
        { status: 404 }
      );
    }

    // If status is changing from PENDING to REJECTED, refund the amount
    if (withdrawal.status === "PENDING" && status === "REJECTED") {
      const balanceField = withdrawal.walletType === "DEPOSIT" ? "depositBalance" : withdrawal.walletType === "PROFIT" ? "profitBalance" : "referralBalance";

      await prisma.user.update({
        where: { id: withdrawal.userId },
        data: {
          [balanceField]: {
            increment: withdrawal.amount,
          },
        },
      });
    }

    // Update withdrawal
    const updatedWithdrawal = await prisma.withdrawal.update({
      where: { id },
      data: {
        status,
        txHash: txHash || null,
        adminNote: adminNote || null,
      },
    });

    // Notify user (in-app + email if enabled)
    try {
      const { notifyUser } = await import("@/lib/notify");
      let notificationTitle = "";
      let notificationMessage = "";
      let notificationType: "INFO" | "SUCCESS" | "WARNING" | "ERROR" = "INFO";

      if (status === "APPROVED") {
        notificationTitle = "Withdrawal Approved";
        notificationMessage = `Your withdrawal of $${withdrawal.amount.toNumber().toFixed(2)} has been approved and processed.`;
        notificationType = "SUCCESS";
      } else if (status === "REJECTED") {
        notificationTitle = "Withdrawal Rejected";
        notificationMessage = `Your withdrawal of $${withdrawal.amount.toNumber().toFixed(2)} has been rejected.${adminNote ? ` Reason: ${adminNote}` : ""}`;
        notificationType = "ERROR";
      } else {
        notificationTitle = "Withdrawal Status Updated";
        notificationMessage = `Your withdrawal status has been updated to ${status}.`;
      }

      await notifyUser({
        userId: withdrawal.userId,
        title: notificationTitle,
        message: notificationMessage,
        type: notificationType,
        category: "withdrawal",
      });
    } catch (notifErr) {
      console.error("Notification error:", notifErr);
    }

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: `Withdrawal ${status.toLowerCase()}`,
        message: `Withdrawal #${withdrawal.id.substring(0, 8)} for user ${withdrawal.user.email} has been ${status.toLowerCase()}.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: `Withdrawal ${status.toLowerCase()} successfully`,
      withdrawal: {
        id: updatedWithdrawal.id,
        status: updatedWithdrawal.status,
        txHash: updatedWithdrawal.txHash,
        adminNote: updatedWithdrawal.adminNote,
        updatedAt: updatedWithdrawal.updatedAt,
      },
    });
  } catch (error) {
    console.error("Admin update withdrawal error:", error);
    return NextResponse.json(
      { error: "Failed to update withdrawal" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, walletType, amount, walletAddress, network, status = "APPROVED", txHash, adminNote } = body;

    // Validate input
    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    if (!walletType || !["DEPOSIT", "PROFIT", "REFERRAL"].includes(walletType)) {
      return NextResponse.json(
        { error: "Valid wallet type is required (DEPOSIT, PROFIT or REFERRAL)" },
        { status: 400 }
      );
    }

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: "Valid amount is required" },
        { status: 400 }
      );
    }

    if (!walletAddress || walletAddress.trim().length < 10) {
      return NextResponse.json(
        { error: "Valid wallet address is required" },
        { status: 400 }
      );
    }

    if (!network || !["TRC20", "ERC20", "BEP20"].includes(network)) {
      return NextResponse.json(
        { error: "Valid network is required (TRC20, ERC20, or BEP20)" },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Get platform settings for fee calculation
    const platformSettings = await prisma.platformSetting.findMany({
      where: {
        key: {
          in: ["withdrawal_fee_percent", "min_withdrawal", "max_withdrawal"],
        },
      },
    });

    const settingsMap = platformSettings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    const withdrawalFeePercent = parseFloat(settingsMap.withdrawal_fee_percent || "2");
    const minWithdrawal = parseFloat(settingsMap.min_withdrawal || "10");
    const maxWithdrawal = parseFloat(settingsMap.max_withdrawal || "10000");

    // Validate amount against platform limits
    if (amount < minWithdrawal) {
      return NextResponse.json(
        { error: `Minimum withdrawal amount is $${minWithdrawal} USDT` },
        { status: 400 }
      );
    }

    if (amount > maxWithdrawal) {
      return NextResponse.json(
        { error: `Maximum withdrawal amount is $${maxWithdrawal} USDT` },
        { status: 400 }
      );
    }

    // Calculate fee and net amount
    const fee = (amount * withdrawalFeePercent) / 100;
    const netAmount = amount - fee;

    // Create withdrawal record
    const withdrawal = await prisma.withdrawal.create({
      data: {
        userId,
        walletType,
        amount,
        netAmount,
        walletAddress: walletAddress.trim(),
        network,
        status,
        txHash: txHash || null,
        adminNote: adminNote || null,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        title: "Admin Withdrawal Created",
        message: `An admin has created a withdrawal of $${amount.toFixed(2)} on your behalf. Status: ${status}.`,
        type: status === "APPROVED" ? "SUCCESS" : "INFO",
      },
    });

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "Withdrawal Created",
        message: `Withdrawal #${withdrawal.id.substring(0, 8)} created for user ${user.email}.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Withdrawal created successfully",
      withdrawal: {
        id: withdrawal.id,
        userId: withdrawal.userId,
        walletType: withdrawal.walletType,
        amount: withdrawal.amount.toNumber(),
        netAmount: withdrawal.netAmount.toNumber(),
        walletAddress: withdrawal.walletAddress,
        network: withdrawal.network,
        status: withdrawal.status,
        createdAt: withdrawal.createdAt,
      },
    });
  } catch (error) {
    console.error("Admin create withdrawal error:", error);
    return NextResponse.json(
      { error: "Failed to create withdrawal" },
      { status: 500 }
    );
  }
}
