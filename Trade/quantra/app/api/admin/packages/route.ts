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

export async function GET() {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const packages = await prisma.investmentPackage.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { investments: true } } },
    });

    const formatted = packages.map((p) => ({
      id: p.id,
      name: p.name,
      minAmount: Number(p.minAmount),
      maxAmount: Number(p.maxAmount),
      dailyRate: Number(p.dailyRate),
      durationDays: p.durationDays,
      robotFee: Number(p.robotFee),
      isActive: p.isActive,
      investmentCount: p._count.investments,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    return NextResponse.json({ success: true, packages: formatted });
  } catch (error) {
    console.error("Admin get packages error:", error);
    return NextResponse.json({ error: "Failed to fetch packages" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { name, minAmount, maxAmount, dailyRate, durationDays, robotFee, isActive } = body;

    if (!name || !minAmount || !maxAmount || !dailyRate || !durationDays) {
      return NextResponse.json({ error: "Name, min/max amount, daily rate, and duration are required" }, { status: 400 });
    }

    const pkg = await prisma.investmentPackage.create({
      data: {
        name,
        minAmount: parseFloat(minAmount),
        maxAmount: parseFloat(maxAmount),
        dailyRate: parseFloat(dailyRate),
        durationDays: parseInt(durationDays),
        robotFee: robotFee ? parseFloat(robotFee) : 10,
        isActive: isActive !== false,
      },
    });

    return NextResponse.json({ success: true, message: "Package created successfully", package: pkg }, { status: 201 });
  } catch (error) {
    console.error("Admin create package error:", error);
    return NextResponse.json({ error: "Failed to create package" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const { id, name, minAmount, maxAmount, dailyRate, durationDays, robotFee, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "Package ID is required" }, { status: 400 });
    }

    const pkg = await prisma.investmentPackage.findUnique({ where: { id } });
    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }

    const updated = await prisma.investmentPackage.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(minAmount !== undefined && { minAmount: parseFloat(minAmount) }),
        ...(maxAmount !== undefined && { maxAmount: parseFloat(maxAmount) }),
        ...(dailyRate !== undefined && { dailyRate: parseFloat(dailyRate) }),
        ...(durationDays !== undefined && { durationDays: parseInt(durationDays) }),
        ...(robotFee !== undefined && { robotFee: parseFloat(robotFee) }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json({ success: true, message: "Package updated successfully", package: updated });
  } catch (error) {
    console.error("Admin update package error:", error);
    return NextResponse.json({ error: "Failed to update package" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Package ID is required" }, { status: 400 });
    }

    const investmentCount = await prisma.investment.count({ where: { packageId: id } });
    if (investmentCount > 0) {
      return NextResponse.json({
        error: `Cannot delete package with ${investmentCount} active investments. Deactivate it instead.`,
      }, { status: 400 });
    }

    await prisma.investmentPackage.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Package deleted successfully" });
  } catch (error) {
    console.error("Admin delete package error:", error);
    return NextResponse.json({ error: "Failed to delete package" }, { status: 500 });
  }
}

