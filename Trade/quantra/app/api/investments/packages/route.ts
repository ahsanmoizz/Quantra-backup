import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    // Get active investment packages
    const packages = await prisma.investmentPackage.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        minAmount: "asc",
      },
    });

    // Format response
    const formattedPackages = packages.map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      minAmount: pkg.minAmount.toNumber(),
      maxAmount: pkg.maxAmount.toNumber(),
      dailyRate: pkg.dailyRate.toNumber(),
      durationDays: pkg.durationDays,
      robotFee: pkg.robotFee.toNumber(),
      createdAt: pkg.createdAt,
    }));

    return NextResponse.json({
      success: true,
      packages: formattedPackages,
      count: packages.length,
    });
  } catch (error) {
    console.error("Get investment packages error:", error);
    return NextResponse.json(
      { error: "Failed to fetch investment packages" },
      { status: 500 }
    );
  }
}
