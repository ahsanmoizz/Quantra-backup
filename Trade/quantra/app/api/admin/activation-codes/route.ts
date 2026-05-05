import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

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
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;
    const showUsed = searchParams.get("showUsed") === "true";

    const where: Record<string, any> = {};
    if (!showUsed) {
      where.isUsed = false;
    }

    const [codes, total] = await Promise.all([
      prisma.activationCode.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.activationCode.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      codes,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching activation codes:", error);
    return NextResponse.json(
      { error: "Failed to fetch activation codes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { quantity, validDays } = body;

    if (!quantity || quantity < 1 || quantity > 1000) {
      return NextResponse.json(
        { error: "Quantity must be between 1 and 1000" },
        { status: 400 }
      );
    }

    const days = validDays || 30;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    const codes = [];
    for (let i = 0; i < quantity; i++) {
      const code = `ACT-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      codes.push({
        code,
        expiresAt,
      });
    }

    const createdCodes = await prisma.activationCode.createMany({
      data: codes,
    });

    return NextResponse.json({
      success: true,
      message: `Generated ${quantity} activation codes`,
      quantity: createdCodes.count,
      expiresAt,
    });
  } catch (error) {
    console.error("Error generating activation codes:", error);
    return NextResponse.json(
      { error: "Failed to generate activation codes" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { codeId } = body;

    if (!codeId) {
      return NextResponse.json(
        { error: "Code ID is required" },
        { status: 400 }
      );
    }

    const code = await prisma.activationCode.findUnique({
      where: { id: codeId },
    });

    if (!code) {
      return NextResponse.json(
        { error: "Activation code not found" },
        { status: 404 }
      );
    }

    if (code.isUsed) {
      return NextResponse.json(
        { error: "Cannot delete used activation codes" },
        { status: 400 }
      );
    }

    await prisma.activationCode.delete({
      where: { id: codeId },
    });

    return NextResponse.json({
      success: true,
      message: "Activation code deleted",
    });
  } catch (error) {
    console.error("Error deleting activation code:", error);
    return NextResponse.json(
      { error: "Failed to delete activation code" },
      { status: 500 }
    );
  }
}
