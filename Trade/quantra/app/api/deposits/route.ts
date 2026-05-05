import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Get user's deposits
    const deposits = await prisma.deposit.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    // Calculate stats
    const totalDeposited = deposits
      .filter((d) => d.status === "APPROVED")
      .reduce((sum, d) => {
        const amount =
          typeof d.amount === "number"
            ? d.amount
            : parseFloat(d.amount.toString());
        return sum + amount;
      }, 0);

    const pendingCount = deposits.filter((d) => d.status === "PENDING").length;
    const approvedCount = deposits.filter((d) => d.status === "APPROVED").length;
    const rejectedCount = deposits.filter((d) => d.status === "REJECTED").length;

    // Format response
    const formattedDeposits = deposits.map((deposit) => {
      const amount =
        typeof deposit.amount === "number"
          ? deposit.amount
          : parseFloat(deposit.amount.toString());

      return {
        id: deposit.id,
        amount,
        network: deposit.network,
        txHash: deposit.txHash,
        proofImage: deposit.proofImage,
        status: deposit.status,
        adminNote: deposit.adminNote,
        createdAt: deposit.createdAt.toISOString(),
        updatedAt: deposit.updatedAt.toISOString(),
      };
    });

    return NextResponse.json({
      success: true,
      deposits: formattedDeposits,
      stats: {
        totalDeposited: parseFloat(totalDeposited.toFixed(2)),
        pendingCount,
        approvedCount,
        rejectedCount,
        totalDeposits: deposits.length,
      },
    });
  } catch (error) {
    console.error("Error fetching deposits:", error);
    return NextResponse.json(
      { error: "Failed to fetch deposits" },
      { status: 500 }
    );
  }
}
