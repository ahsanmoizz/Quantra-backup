import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import bcrypt from "bcryptjs";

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

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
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
    const password = typeof body?.password === "string" ? body.password : "";

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({ where: { id }, select: { email: true } });
    if (!target) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    await prisma.notification.create({
      data: {
        userId: id,
        title: "Password Updated",
        message:
          "Your password has been updated by an administrator. If you did not request this change, please contact support immediately.",
        type: "WARNING",
      },
    });

    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "User Password Updated",
        message: `Password updated for user ${target.email}`,
        type: "INFO",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin set password error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to set password" },
      { status: 500 }
    );
  }
}
