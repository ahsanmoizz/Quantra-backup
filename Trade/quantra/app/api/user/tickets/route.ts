import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import { sendEmail } from "@/lib/mailer";

export async function GET(request: NextRequest) {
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

    // Get user tickets
    const tickets = await prisma.ticket.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        subject: true,
        message: true,
        status: true,
        adminReply: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      tickets,
    });
  } catch (error) {
    console.error("Get tickets error:", error);
    return NextResponse.json(
      { error: "Failed to fetch tickets" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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
    const body = await request.json();
    const { subject, message } = body;

    // Validate input
    if (!subject || !subject.trim()) {
      return NextResponse.json(
        { error: "Subject is required" },
        { status: 400 }
      );
    }

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    if (subject.length > 100) {
      return NextResponse.json(
        { error: "Subject is too long" },
        { status: 400 }
      );
    }

    if (message.length > 5000) {
      return NextResponse.json(
        { error: "Message is too long" },
        { status: 400 }
      );
    }

    // Create ticket
    const ticket = await prisma.ticket.create({
      data: {
        userId,
        subject: subject.trim(),
        message: message.trim(),
        status: "OPEN",
      },
      select: {
        id: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId,
        title: "Ticket Created",
        message: `Your support ticket "${subject}" has been created successfully.`,
        type: "SUCCESS",
      },
    });

    // Send email notification to admin
    try {
      const admins = await prisma.user.findMany({
        where: { isAdmin: true },
        select: { email: true },
      });
      const user_ = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });
      for (const admin of admins) {
        await sendEmail({
          to: admin.email,
          subject: `New Support Ticket: ${subject}`,
          html: `
            <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
              <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:16px;">QUANTRA</h1>
              <p style="font-size:14px;line-height:1.6;">A new support ticket has been submitted.</p>
              <p style="font-size:14px;line-height:1.6;"><strong>From:</strong> ${user_?.name || user_?.email}</p>
              <p style="font-size:14px;line-height:1.6;"><strong>Subject:</strong> ${subject}</p>
              <p style="font-size:14px;line-height:1.6;background:#1A1F2E;padding:12px;border-radius:8px;">${message}</p>
              <p style="font-size:12px;color:#6B7280;">Review this ticket in the admin dashboard.</p>
            </div>`,
        });
      }
    } catch (emailErr) {
      console.error("Failed to send admin notification email:", emailErr);
    }

    return NextResponse.json({
      success: true,
      message: "Ticket created successfully",
      ticket,
    });
  } catch (error) {
    console.error("Create ticket error:", error);
    return NextResponse.json(
      { error: "Failed to create ticket" },
      { status: 500 }
    );
  }
}
