import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { Decimal } from "@prisma/client/runtime/library";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user?.isAdmin) {
      return NextResponse.json(
        { error: "Only admins can seed data" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, count = 12 } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    // Get target user
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "Target user not found" },
        { status: 404 }
      );
    }

    const createdInvoices = [];
    const now = new Date();
    const invoiceStatuses = ["PAID", "PENDING", "OVERDUE"];
    const invoiceDescriptions = [
      "Platform Subscription - Monthly",
      "API Usage - Standard Plan",
      "Trading Robot Fee - Monthly",
      "Premium Analytics Package",
      "Advanced API Access",
      "Custom Trading Strategy Setup",
      "Portfolio Management Fee",
      "Risk Management Module",
    ];

    // Generate realistic dummy invoices
    for (let i = 0; i < Math.min(count, 50); i++) {
      const monthsAgo = Math.floor(i / 3); // ~3 invoices per month
      const invoiceDate = new Date(now);
      invoiceDate.setMonth(invoiceDate.getMonth() - monthsAgo);
      invoiceDate.setDate(1);

      const dueDate = new Date(invoiceDate);
      dueDate.setDate(dueDate.getDate() + 30);

      // Determine status based on date
      let status = "PAID";
      if (dueDate > now) {
        status = Math.random() > 0.8 ? "PENDING" : "PAID"; // 20% pending
      } else {
        status = Math.random() > 0.7 ? "OVERDUE" : "PAID"; // 30% overdue if past due
      }

      // Random amount between $29 and $499
      const amount = new Decimal(
        (Math.floor(Math.random() * (499 - 29 + 1)) + 29).toString()
      );

      const invoice = await prisma.invoice.create({
        data: {
          userId,
          invoiceNumber: `INV-${String(now.getFullYear()).slice(-2)}-${String(monthsAgo).padStart(3, "0")}-${String(i).padStart(2, "0")}`,
          description:
            invoiceDescriptions[
              Math.floor(Math.random() * invoiceDescriptions.length)
            ],
          amount,
          status: status as "PAID" | "PENDING" | "OVERDUE",
          dueDate,
          createdAt: invoiceDate,
          updatedAt: invoiceDate,
        },
      });

      createdInvoices.push({
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        description: invoice.description,
        amount: amount.toNumber(),
        status: invoice.status,
        date: invoiceDate.toISOString().split("T")[0],
        dueDate: dueDate.toISOString().split("T")[0],
      });
    }

    // Calculate stats
    const totalPaid = createdInvoices
      .filter((inv) => inv.status === "PAID")
      .reduce((sum, inv) => sum + inv.amount, 0);

    const totalPending = createdInvoices
      .filter((inv) => inv.status === "PENDING")
      .reduce((sum, inv) => sum + inv.amount, 0);

    const totalOverdue = createdInvoices
      .filter((inv) => inv.status === "OVERDUE")
      .reduce((sum, inv) => sum + inv.amount, 0);

    return NextResponse.json({
      success: true,
      message: `Created ${createdInvoices.length} dummy invoices`,
      data: {
        invoicesCreated: createdInvoices.length,
        stats: {
          totalPaid: totalPaid.toFixed(2),
          totalPending: totalPending.toFixed(2),
          totalOverdue: totalOverdue.toFixed(2),
          paidCount: createdInvoices.filter((inv) => inv.status === "PAID").length,
          pendingCount: createdInvoices.filter((inv) => inv.status === "PENDING")
            .length,
          overdueCount: createdInvoices.filter((inv) => inv.status === "OVERDUE")
            .length,
        },
        sample: createdInvoices.slice(0, 5),
      },
    });
  } catch (error) {
    console.error("Seed invoices error:", error);
    return NextResponse.json(
      {
        error: "Failed to seed invoices",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
