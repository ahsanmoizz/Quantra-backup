import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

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

    // Get ticket
    const ticket = await prisma.ticket.findUnique({
      where: {
        id: ticketId,
        userId, // Ensure user can only access their own tickets
      },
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

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      ticket,
    });
  } catch (error) {
    console.error("Get ticket error:", error);
    return NextResponse.json(
      { error: "Failed to fetch ticket" },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    // Only allow deletion of OPEN tickets
    if (ticket.status !== "OPEN") {
      return NextResponse.json(
        { error: "Only OPEN tickets can be deleted" },
        { status: 400 }
      );
    }

    // Delete ticket
    await prisma.ticket.delete({
      where: {
        id: ticketId,
        userId,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: "Ticket Deleted",
        message: `Your support ticket "${ticket.subject}" has been deleted.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Ticket deleted successfully",
    });
  } catch (error) {
    console.error("Delete ticket error:", error);
    return NextResponse.json(
      { error: "Failed to delete ticket" },
      { status: 500 }
    );
  }
}
