import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { sendEmail } from "@/lib/mailer";

// GET /api/user/tickets/[id]/messages - Get ticket messages
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { id: ticketId } = await params;

    // Check if ticket exists and belongs to user
    const ticket = await prisma.ticket.findUnique({
      where: {
        id: ticketId,
        userId,
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404 }
      );
    }

    // Get ticket messages
    const messages = await prisma.ticketMessage.findMany({
      where: { ticketId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        ticketId: true,
        userId: true,
        message: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error("Get ticket messages error:", error);
    return NextResponse.json(
      { error: "Failed to fetch ticket messages" },
      { status: 500 }
    );
  }
}

// POST /api/user/tickets/[id]/messages - Add message to ticket
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { id: ticketId } = await params;
    const body = await request.json();
    const { message } = body;

    // Validate input
    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Message is too long" },
        { status: 400 }
      );
    }

    // Check if ticket exists and belongs to user
    const ticket = await prisma.ticket.findUnique({
      where: {
        id: ticketId,
        userId,
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404 }
      );
    }

    // Check if ticket is closed
    if (ticket.status === "CLOSED") {
      return NextResponse.json(
        { error: "Cannot add messages to closed tickets" },
        { status: 400 }
      );
    }

    // Add message
    const newMessage = await prisma.ticketMessage.create({
      data: {
        ticketId,
        userId,
        message: message.trim(),
        isAdmin: false,
      },
      select: {
        id: true,
        ticketId: true,
        userId: true,
        message: true,
        isAdmin: true,
        createdAt: true,
      },
    });

    // Update ticket timestamp
    await prisma.ticket.update({
      where: { id: ticketId },
      data: { updatedAt: new Date() },
    });

    // Send email notification to admin about new message
    try {
      const admins = await prisma.user.findMany({
        where: { isAdmin: true },
        select: { email: true },
      });
      for (const admin of admins) {
        await sendEmail({
          to: admin.email,
          subject: `New Reply on Ticket: ${ticket.subject}`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
              <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:16px;">QUANTRA</h1>
              <p style="font-size:14px;line-height:1.6;">A user has replied to a support ticket.</p>
              <p style="font-size:14px;line-height:1.6;"><strong>Ticket:</strong> ${ticket.subject}</p>
              <p style="font-size:14px;line-height:1.6;background:#1A1F2E;padding:12px;border-radius:8px;">${message}</p>
              <p style="font-size:12px;color:#6B7280;">View and reply in the admin dashboard.</p>
            </div>`,
        });
      }
    } catch (emailErr) {
      console.error("Failed to send admin notification email:", emailErr);
    }

    return NextResponse.json({
      success: true,
      message: "Message added successfully",
      newMessage,
    });
  } catch (error) {
    console.error("Add ticket message error:", error);
    return NextResponse.json(
      { error: "Failed to add message" },
      { status: 500 }
    );
  }
}
