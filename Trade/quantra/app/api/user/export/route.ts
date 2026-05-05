import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

function convertToCSV(data: Record<string, any>[]): string {
  if (data.length === 0) return "";

  const headers = Object.keys(data[0]);
  const csvHeaders = headers.join(",");

  const csvRows = data.map((row) => {
    return headers
      .map((header) => {
        const value = row[header];
        // Escape quotes and wrap in quotes if contains comma
        if (value === null || value === undefined) return "";
        const stringValue = String(value);
        if (stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n")) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      })
      .join(",");
  });

  return [csvHeaders, ...csvRows].join("\n");
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "trading-records";

    let data: Record<string, any>[] = [];
    let filename = "export.csv";

    if (type === "trading-records") {
      const records = await prisma.tradeRecord.findMany({
        where: { userId: session.user.id },
        include: {
          pair: true,
        },
        orderBy: { createdAt: "desc" },
      });

      data = records.map((record) => ({
        "Trade ID": record.id,
        "Pair": record.pair?.symbol || "Unknown",
        "Entry Price": record.entryPrice.toString(),
        "Exit Price": record.exitPrice?.toString() || "N/A",
        "Quantity": record.quantity.toString(),
        "Profit/Loss": record.profit?.toString() || "Pending",
        "Status": record.status || "Open",
        "Entry Date": new Date(record.createdAt).toISOString(),
        "Exit Date": record.status === "CLOSED" ? new Date(record.updatedAt).toISOString() : "N/A",
      }));
      filename = `trading-records-${Date.now()}.csv`;
    } else if (type === "referral-earnings") {
      const earnings = await prisma.referralEarning.findMany({
        where: { userId: session.user.id },
        include: {
          referredUser: {
            select: { email: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      data = earnings.map((earning) => ({
        "Earning ID": earning.id,
        "Referred User": earning.referredUser?.email || "Unknown",
        "Commission Tier": earning.level,
        "Amount": earning.amount.toString(),
        "Status": "Completed",
        "Date": new Date(earning.createdAt).toISOString(),
      }));
      filename = `referral-earnings-${Date.now()}.csv`;
    } else if (type === "deposits") {
      const deposits = await prisma.deposit.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
      });

      data = deposits.map((deposit) => ({
        "Deposit ID": deposit.id,
        "Amount": deposit.amount.toString(),
        "Network": deposit.network || "N/A",
        "Status": deposit.status || "Pending",
        "TX Hash": deposit.txHash || "N/A",
        "Date": new Date(deposit.createdAt).toISOString(),
      }));
      filename = `deposits-${Date.now()}.csv`;
    } else if (type === "withdrawals") {
      const withdrawals = await prisma.withdrawal.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
      });

      data = withdrawals.map((withdrawal) => ({
        "Withdrawal ID": withdrawal.id,
        "Amount": withdrawal.amount.toString(),
        "Net Amount": withdrawal.netAmount.toString(),
        "Wallet Type": withdrawal.walletType || "N/A",
        "Network": withdrawal.network || "N/A",
        "Status": withdrawal.status || "Pending",
        "Date": new Date(withdrawal.createdAt).toISOString(),
      }));
      filename = `withdrawals-${Date.now()}.csv`;
    } else {
      return NextResponse.json(
        { error: "Invalid export type" },
        { status: 400 }
      );
    }

    const csv = convertToCSV(data);

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error exporting data:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 }
    );
  }
}
