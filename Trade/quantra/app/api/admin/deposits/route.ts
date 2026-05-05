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
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status && status !== "ALL") where.status = status;
    if (search) {
      where.OR = [
        { user: { email: { contains: search, mode: "insensitive" } } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        { txHash: { contains: search, mode: "insensitive" } },
      ];
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate + "T23:59:59.999Z");
    }

    const [deposits, total] = await Promise.all([
      prisma.deposit.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.deposit.count({ where }),
    ]);

    // Aggregate stats
    const allDeposits = await prisma.deposit.findMany({
      select: { amount: true, status: true },
    });
    const stats = {
      total: allDeposits.length,
      pending: allDeposits.filter((d) => d.status === "PENDING").length,
      approved: allDeposits.filter((d) => d.status === "APPROVED").length,
      rejected: allDeposits.filter((d) => d.status === "REJECTED").length,
      totalAmount: allDeposits.reduce((sum, d) => sum + Number(d.amount), 0),
    };

    const formatted = deposits.map((d) => ({
      id: d.id,
      userId: d.userId,
      userEmail: d.user.email,
      userName: d.user.name,
      amount: Number(d.amount),
      network: d.network,
      txHash: d.txHash,
      proofImage: d.proofImage,
      status: d.status,
      adminNote: d.adminNote,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      deposits: formatted,
      stats,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin get deposits error:", error);
    return NextResponse.json({ error: "Failed to fetch deposits" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { id, status, adminNote } = body;

    if (!id || !status || !["APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Valid ID and status required (APPROVED or REJECTED)" }, { status: 400 });
    }

    const deposit = await prisma.deposit.findUnique({
      where: { id },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    if (!deposit) {
      return NextResponse.json({ error: "Deposit not found" }, { status: 404 });
    }

    if (deposit.status !== "PENDING") {
      return NextResponse.json({ error: "Can only update pending deposits" }, { status: 400 });
    }

    // If approved, credit the user's deposit balance
    if (status === "APPROVED") {
      await prisma.user.update({
        where: { id: deposit.userId },
        data: { depositBalance: { increment: deposit.amount } },
      });
    }

    const updated = await prisma.deposit.update({
      where: { id },
      data: { status, adminNote: adminNote || null },
    });

    // Notify user (in-app + email if enabled)
    try {
      const { notifyUser } = await import("@/lib/notify");
      const title = status === "APPROVED" ? "Deposit Approved" : "Deposit Rejected";
      const message = status === "APPROVED"
        ? `Your deposit of $${Number(deposit.amount).toFixed(2)} has been approved and credited to your account.`
        : `Your deposit of $${Number(deposit.amount).toFixed(2)} has been rejected.${adminNote ? ` Reason: ${adminNote}` : ""}`;
      const notifType = status === "APPROVED" ? "SUCCESS" : "ERROR";

      await notifyUser({
        userId: deposit.userId,
        title,
        message,
        type: notifType,
        category: "deposit",
      });
    } catch (notifErr) {
      console.error("Notification error:", notifErr);
    }

    // Admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: `Deposit ${status.toLowerCase()}`,
        message: `Deposit #${deposit.id.substring(0, 8)} for ${deposit.user.email} has been ${status.toLowerCase()}.`,
        type: "INFO",
      },
    });

    return NextResponse.json({ success: true, message: `Deposit ${status.toLowerCase()} successfully`, deposit: updated });
  } catch (error) {
    console.error("Admin update deposit error:", error);
    return NextResponse.json({ error: "Failed to update deposit" }, { status: 500 });
  }
}

