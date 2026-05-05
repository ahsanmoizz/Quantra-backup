import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

async function requireAdmin(session: any) {
  if (!session?.user?.id) return false;

  const configuredAdminSecret = process.env.ADMIN_PANEL_SECRET_CODE;
  if (configuredAdminSecret && (session.user as any)?.adminSecretVerified !== true) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });
  return user?.isAdmin === true;
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!(await requireAdmin(session))) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        phone: true,
        country: true,
        referralCode: true,
        referredBy: true,
        isActive: true,
        isBanned: true,
        isAdmin: true,
        hasPaidRobotFee: true,
        depositBalance: true,
        profitBalance: true,
        referralBalance: true,
        createdAt: true,
        updatedAt: true,
        password: true,
        _count: {
          select: {
            investments: true,
            withdrawals: true,
            deposits: true,
            tickets: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        ...user,
        depositBalance: user.depositBalance.toNumber(),
        profitBalance: user.profitBalance.toNumber(),
        referralBalance: user.referralBalance.toNumber(),
        hasPassword: Boolean(user.password),
        password: undefined,
      },
    });
  } catch (error) {
    console.error("Admin get user error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch user" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!(await requireAdmin(session))) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const { isActive, isBanned, isAdmin, name, phone, country } = body;

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (
      id === session!.user.id &&
      isAdmin !== undefined &&
      isAdmin !== existing.isAdmin
    ) {
      return NextResponse.json(
        { success: false, error: "Cannot modify your own admin status" },
        { status: 400 }
      );
    }

    const updateData: any = {};
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (isBanned !== undefined) updateData.isBanned = Boolean(isBanned);
    if (isAdmin !== undefined) updateData.isAdmin = Boolean(isAdmin);
    if (name !== undefined) updateData.name = String(name).trim();
    if (phone !== undefined) updateData.phone = String(phone).trim();
    if (country !== undefined) updateData.country = String(country).trim();

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        phone: true,
        country: true,
        referralCode: true,
        referredBy: true,
        isActive: true,
        isBanned: true,
        isAdmin: true,
        hasPaidRobotFee: true,
        depositBalance: true,
        profitBalance: true,
        referralBalance: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (isBanned !== undefined && isBanned !== existing.isBanned) {
      await prisma.notification.create({
        data: {
          userId: id,
          title: isBanned ? "Account Banned" : "Account Unbanned",
          message: isBanned
            ? "Your account has been banned by an administrator. Please contact support for more information."
            : "Your account has been unbanned by an administrator.",
          type: isBanned ? "ERROR" : "SUCCESS",
        },
      });
    }

    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "User Updated",
        message: `User ${existing.email} has been updated by admin.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        ...updated,
        depositBalance: updated.depositBalance.toNumber(),
        profitBalance: updated.profitBalance.toNumber(),
        referralBalance: updated.referralBalance.toNumber(),
      },
    });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update user" },
      { status: 500 }
    );
  }
}
