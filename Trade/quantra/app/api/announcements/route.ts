import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/announcements - Get all announcements (public endpoint)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const isActive = searchParams.get("isActive");
    const isPinned = searchParams.get("isPinned");
    const limit = searchParams.get("limit");

    // Build filter conditions
    const where: any = {};

    if (isActive !== null) {
      where.isActive = isActive === "true";
    }

    if (isPinned !== null) {
      where.isPinned = isPinned === "true";
    }

    // Get announcements
    const announcements = await prisma.announcement.findMany({
      where,
      orderBy: [
        { isPinned: "desc" }, // Pinned announcements first
        { createdAt: "desc" }, // Newest first
      ],
      take: limit ? parseInt(limit) : undefined,
      select: {
        id: true,
        title: true,
        content: true,
        isActive: true,
        isPinned: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      announcements,
    });
  } catch (error) {
    console.error("Get announcements error:", error);
    return NextResponse.json(
      { error: "Failed to fetch announcements" },
      { status: 500 }
    );
  }
}

// POST /api/announcements - Create new announcement (admin only, use /api/admin/announcements)
