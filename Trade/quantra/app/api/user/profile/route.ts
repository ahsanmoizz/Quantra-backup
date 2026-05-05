import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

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

    // Get user profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        phone: true,
        country: true,
        language: true,
        timezone: true,
        currency: true,
        depositBalance: true,
        profitBalance: true,
        referralBalance: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get user profile error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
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
    const { name, phone, country, language, timezone, currency, image } = body;

    // Validate input
    if (name && name.length > 100) {
      return NextResponse.json(
        { error: "Name is too long" },
        { status: 400 }
      );
    }

    if (phone && phone.length > 20) {
      return NextResponse.json(
        { error: "Phone number is too long" },
        { status: 400 }
      );
    }

    if (country && country.length > 100) {
      return NextResponse.json(
        { error: "Country name is too long" },
        { status: 400 }
      );
    }

    if (image && typeof image === "string" && image.length > 2048) {
      return NextResponse.json(
        { error: "Image URL is too long" },
        { status: 400 }
      );
    }

    // Update user profile
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: name || undefined,
        image: image || undefined,
        phone: phone || undefined,
        country: country || undefined,
        language: language || undefined,
        timezone: timezone || undefined,
        currency: currency || undefined,
      },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        phone: true,
        country: true,
        language: true,
        timezone: true,
        currency: true,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: "Profile Updated",
        message: "Your profile information has been updated successfully.",
        type: "SUCCESS",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update user profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
