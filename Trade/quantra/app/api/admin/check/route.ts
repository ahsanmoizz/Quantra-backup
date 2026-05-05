import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, isAdmin: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true },
    });

    const isAdmin = user?.isAdmin === true;
    const adminSecretVerified = (session.user as any)?.adminSecretVerified === true;

    if (!isAdmin || !adminSecretVerified) {
      return NextResponse.json(
        {
          success: false,
          isAdmin: false,
          error: !isAdmin ? "Admin access required" : "Admin secret verification required",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      isAdmin: true,
      adminSecretVerified: true,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      },
    });
  } catch (error) {
    console.error("Admin check error:", error);
    return NextResponse.json(
      { success: false, isAdmin: false, error: "Failed to check admin status" },
      { status: 500 }
    );
  }
}
