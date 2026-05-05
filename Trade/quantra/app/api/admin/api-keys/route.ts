import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

// Middleware to check if user is admin
async function checkAdmin(session: any) {
  if (!session?.user?.id) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    select: { isAdmin: true },
  });

  return user?.isAdmin === true;
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const exchange = searchParams.get("exchange");
    const isActive = searchParams.get("isActive");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    if (userId) {
      where.userId = userId;
    }
    if (exchange) {
      where.exchange = exchange;
    }
    if (isActive !== null) {
      where.isActive = isActive === "true";
    }

    // Get API keys with user info
    const [apiKeys, total] = await Promise.all([
      prisma.apiKey.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              phone: true,
              isActive: true,
              isBanned: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
      prisma.apiKey.count({ where }),
    ]);

    // Format response (don't include encrypted keys)
    const formattedKeys = apiKeys.map((key) => ({
      id: key.id,
      userId: key.userId,
      userEmail: key.user.email,
      userName: key.user.name,
      userPhone: key.user.phone,
      userStatus: key.user.isActive ? (key.user.isBanned ? "BANNED" : "ACTIVE") : "INACTIVE",
      exchange: key.exchange,
      isActive: key.isActive,
      lastValidated: key.lastValidated,
      permissions: key.permissions,
      balance: key.balance.toNumber(),
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      apiKeys: formattedKeys,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin get API keys error:", error);
    return NextResponse.json(
      { error: "Failed to fetch API keys" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, isActive, permissions } = body;

    // Validate input
    if (!id) {
      return NextResponse.json(
        { error: "API Key ID is required" },
        { status: 400 }
      );
    }

    // Get API key
    const apiKey = await prisma.apiKey.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!apiKey) {
      return NextResponse.json(
        { error: "API key not found" },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: any = {};
    if (isActive !== undefined) {
      updateData.isActive = isActive;
    }
    if (permissions !== undefined) {
      updateData.permissions = permissions;
    }

    // Update API key
    const updatedApiKey = await prisma.apiKey.update({
      where: { id },
      data: updateData,
    });

    // Create notification for user
    if (isActive !== undefined) {
      await prisma.notification.create({
        data: {
          userId: apiKey.userId,
          title: `API Key ${isActive ? "Activated" : "Deactivated"}`,
          message: `Your API key for ${apiKey.exchange} has been ${isActive ? "activated" : "deactivated"} by admin.`,
          type: isActive ? "SUCCESS" : "WARNING",
        },
      });
    }

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "API Key Updated",
        message: `API key #${apiKey.id.substring(0, 8)} for user ${apiKey.user.email} has been updated.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "API key updated successfully",
      apiKey: {
        id: updatedApiKey.id,
        isActive: updatedApiKey.isActive,
        permissions: updatedApiKey.permissions,
        updatedAt: updatedApiKey.updatedAt,
      },
    });
  } catch (error) {
    console.error("Admin update API key error:", error);
    return NextResponse.json(
      { error: "Failed to update API key" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Check authentication and admin status
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json(
        { error: "Unauthorized: Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "API Key ID is required" },
        { status: 400 }
      );
    }

    // Get API key
    const apiKey = await prisma.apiKey.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!apiKey) {
      return NextResponse.json(
        { error: "API key not found" },
        { status: 404 }
      );
    }

    // Delete API key
    await prisma.apiKey.delete({
      where: { id },
    });

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId: apiKey.userId,
        title: "API Key Deleted by Admin",
        message: `Your API key for ${apiKey.exchange} has been deleted by an administrator.`,
        type: "WARNING",
      },
    });

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "API Key Deleted",
        message: `API key #${apiKey.id.substring(0, 8)} for user ${apiKey.user.email} has been deleted.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "API key deleted successfully",
    });
  } catch (error) {
    console.error("Admin delete API key error:", error);
    return NextResponse.json(
      { error: "Failed to delete API key" },
      { status: 500 }
    );
  }
}
