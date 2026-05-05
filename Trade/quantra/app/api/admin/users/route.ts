import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import bcrypt from "bcryptjs";

// Middleware to check if user is admin
async function checkAdmin(session: any) {
  if (!session?.user?.id) {
    return false;
  }

  const configuredAdminSecret = process.env.ADMIN_PANEL_SECRET_CODE;
  if (configuredAdminSecret && (session.user as any)?.adminSecretVerified !== true) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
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
    const status = searchParams.get("status"); // ACTIVE, INACTIVE, BANNED
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (status === "ACTIVE") {
      where.isActive = true;
      where.isBanned = false;
    } else if (status === "INACTIVE") {
      where.isActive = false;
      where.isBanned = false;
    } else if (status === "BANNED") {
      where.isBanned = true;
    }

    if (search) {
      where.OR = [
        {
          email: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          phone: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          referralCode: {
            contains: search,
            mode: "insensitive",
          },
        },
      ];
    }

    // Get users with pagination
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          country: true,
          referralCode: true,
          referredBy: true,
          isActive: true,
          isBanned: true,
          isAdmin: true,
          hasPaidRobotFee: true,
          depositBalance: true,
          profitBalance: true,
          referralBalance: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              investments: true,
              withdrawals: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    // Format response
    const formattedUsers = users.map((user) => ({
      ...user,
      depositBalance: user.depositBalance.toNumber(),
      profitBalance: user.profitBalance.toNumber(),
      referralBalance: user.referralBalance.toNumber(),
    }));

    return NextResponse.json({
      success: true,
      users: formattedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin get users error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users" },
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
    const { id, isActive, isBanned, isAdmin, name, phone, country } = body;

    // Validate input
    if (!id) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Prevent admin from modifying their own admin status
    if (id === session!.user.id && isAdmin !== undefined && isAdmin !== user.isAdmin) {
      return NextResponse.json(
        { error: "Cannot modify your own admin status" },
        { status: 400 }
      );
    }

    // Build update data
    const updateData: any = {};
    if (isActive !== undefined) updateData.isActive = isActive;
    if (isBanned !== undefined) updateData.isBanned = isBanned;
    if (isAdmin !== undefined) updateData.isAdmin = isAdmin;
    if (name !== undefined) updateData.name = name.trim();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (country !== undefined) updateData.country = country.trim();

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    // Create notification for user if status changed
    if (isBanned !== undefined && isBanned !== user.isBanned) {
      await prisma.notification.create({
        data: {
          userId: id,
          title: isBanned ? "Account Banned" : "Account Unbanned",
          message: isBanned
            ? "Your account has been banned by an administrator. Please contact support for more information."
            : "Your account has been unbanned by an administrator.",
          type: isBanned ? "ERROR" : "SUCCESS",
        },
      });
    }

    if (isActive !== undefined && isActive !== user.isActive) {
      await prisma.notification.create({
        data: {
          userId: id,
          title: isActive ? "Account Activated" : "Account Deactivated",
          message: isActive
            ? "Your account has been activated by an administrator."
            : "Your account has been deactivated by an administrator.",
          type: isActive ? "SUCCESS" : "WARNING",
        },
      });
    }

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "User Updated",
        message: `User ${user.email} has been updated by admin.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "User updated successfully",
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        phone: updatedUser.phone,
        country: updatedUser.country,
        isActive: updatedUser.isActive,
        isBanned: updatedUser.isBanned,
        isAdmin: updatedUser.isAdmin,
        updatedAt: updatedUser.updatedAt,
      },
    });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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
    const { email, password, name, phone, country, isAdmin = false, referredBy } = body;

    // Validate input
    if (!email?.trim()) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    if (!password?.trim() || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    if (!name?.trim()) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      );
    }

    // Validate referral code if provided
    let referrerId = null;
    if (referredBy) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: referredBy },
      });

      if (!referrer) {
        return NextResponse.json(
          { error: "Invalid referral code" },
          { status: 400 }
        );
      }

      referrerId = referrer.id;
    }

    // Generate unique referral code
    const referralCode = generateReferralCode();

    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: email.trim().toLowerCase(),
        password: hashedPassword,
        name: name.trim(),
        phone: phone?.trim() || null,
        country: country?.trim() || null,
        referralCode,
        referredBy: referrerId ? referredBy : null,
        isAdmin,
        isActive: true,
        isBanned: false,
        emailVerified: new Date(), // Admin-created users are automatically verified
      },
    });

    // Create admin notification
    await prisma.notification.create({
      data: {
        userId: session!.user.id,
        title: "User Created",
        message: `New user ${user.email} has been created by admin.`,
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "User created successfully",
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        country: user.country,
        referralCode: user.referralCode,
        isAdmin: user.isAdmin,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Admin create user error:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}

// Helper function to generate referral code
function generateReferralCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
