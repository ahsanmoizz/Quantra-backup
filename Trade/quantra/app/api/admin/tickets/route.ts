import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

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
    const status = searchParams.get("status");
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};
    if (status && status !== "all") {
      where.status = status;
    }

    const [tickets, total] = await Promise.all([
      prisma.ticket.findMany({
        where,
        include: {
          user: {
            select: { id: true, email: true, name: true },
          },
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.ticket.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      tickets,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching tickets:", error);
    return NextResponse.json(
      { error: "Failed to fetch tickets" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { ticketId, status, reply } = body;

    if (!ticketId) {
      return NextResponse.json(
        { error: "Ticket ID is required" },
        { status: 400 }
      );
    }

    if (!["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404 }
      );
    }

    // Update ticket in transaction
    const updatedTicket = await prisma.$transaction(async (tx) => {
      // Update status
      const t = await tx.ticket.update({
        where: { id: ticketId },
        data: {
          status,
          adminReply: reply || null,
        },
      });

      // Add admin message if reply provided
      if (reply && reply.trim()) {
        await tx.ticketMessage.create({
          data: {
            ticketId,
            userId: session.user.id,
            message: reply,
            isAdmin: true,
          },
        });
      }

      return t;
    });

    // Send email to user
    try {
      const statusMessages = {
        "OPEN": "Your support ticket has been received and is awaiting review.",
        "IN_PROGRESS": "Your support ticket is now being reviewed by our team.",
        "RESOLVED": "Your support ticket has been resolved. Please review our response.",
        "CLOSED": "Your support ticket has been closed. If you need further assistance, please create a new ticket.",
      };

      await sendEmail({
        to: ticket.user.email,
        subject: `Ticket Status Update: ${ticket.subject}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
            <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:16px;">QUANTRA</h1>
            <p style="font-size:14px;line-height:1.6;"><strong>Ticket:</strong> ${ticket.subject}</p>
            <p style="font-size:14px;line-height:1.6;"><strong>Status:</strong> <span style="color:#F4B942;font-weight:bold;">${status}</span></p>
            <p style="font-size:14px;line-height:1.6;">${statusMessages[status as keyof typeof statusMessages]}</p>
            ${reply ? `<p style="font-size:14px;line-height:1.6;background:#1A1F2E;padding:12px;border-radius:8px;"><strong>Reply:</strong> ${reply}</p>` : ""}
            <p style="font-size:12px;color:#6B7280;margin-top:20px;">You can reply to this ticket in your dashboard.</p>
          </div>`,
      });
    } catch (emailErr) {
      console.error("Failed to send status update email:", emailErr);
    }

    // Create user notification
    await prisma.notification.create({
      data: {
        userId: ticket.user.id,
        title: `Ticket Status: ${status}`,
        message: `Your support ticket "${ticket.subject}" status has been updated to ${status}.`,
        type: status === "RESOLVED" ? "SUCCESS" : "INFO",
      },
    });

    // Log activity
    const { logUserActivity } = await import("@/lib/audit-log");
    await logUserActivity({
      userId: session.user.id,
      action: "TICKET_UPDATED",
      description: `Updated ticket #${ticketId} status to ${status}`,
    });

    return NextResponse.json({
      success: true,
      message: "Ticket updated successfully",
      ticket: updatedTicket,
    });
  } catch (error) {
    console.error("Error updating ticket:", error);
    return NextResponse.json(
      { error: "Failed to update ticket" },
      { status: 500 }
    );
  }
}
