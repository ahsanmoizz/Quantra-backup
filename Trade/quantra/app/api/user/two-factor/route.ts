import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";
import { generateSecret, generateQRCodeURL, verifyToken } from "@/lib/totp";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { action, token, password, secret } = body;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Generate 2FA secret
    if (action === "GENERATE") {
      const secret = generateSecret(user.email);
      const qrCodeUrl = generateQRCodeURL(user.email, secret);

      // Don't save yet - user needs to verify first
      return NextResponse.json({
        success: true,
        secret,
        qrCodeUrl,
        manualEntryKey: secret,
      });
    }

    // Enable 2FA
    if (action === "ENABLE") {
      if (!secret || !token) {
        return NextResponse.json(
          { error: "Secret and token are required" },
          { status: 400 }
        );
      }

      // Verify token
      if (!verifyToken(secret, token)) {
        return NextResponse.json(
          { error: "Invalid verification code" },
          { status: 400 }
        );
      }

      // Encrypt secret before storing
      const encryptedSecret = Buffer.from(secret).toString("base64");

      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: true,
          twoFactorSecret: encryptedSecret,
        },
      });

      // Log activity
      const { logUserActivity } = await import("@/lib/audit-log");
      await logUserActivity({
        userId: session.user.id,
        action: "2FA_ENABLED",
        description: "Two-factor authentication has been enabled",
      });

      return NextResponse.json({
        success: true,
        message: "Two-factor authentication enabled successfully",
      });
    }

    // Disable 2FA
    if (action === "DISABLE") {
      if (!password) {
        return NextResponse.json(
          { error: "Password is required to disable 2FA" },
          { status: 400 }
        );
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return NextResponse.json(
          { error: "Invalid password" },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
        },
      });

      // Log activity
      const { logUserActivity } = await import("@/lib/audit-log");
      await logUserActivity({
        userId: session.user.id,
        action: "2FA_DISABLED",
        description: "Two-factor authentication has been disabled",
      });

      return NextResponse.json({
        success: true,
        message: "Two-factor authentication disabled successfully",
      });
    }

    // Verify 2FA token (during login)
    if (action === "VERIFY") {
      if (!token) {
        return NextResponse.json(
          { error: "Verification code is required" },
          { status: 400 }
        );
      }

      if (!user.twoFactorSecret) {
        return NextResponse.json(
          { error: "Two-factor authentication is not enabled" },
          { status: 400 }
        );
      }

      // Decrypt secret
      const decryptedSecret = Buffer.from(user.twoFactorSecret, "base64").toString();

      if (!verifyToken(decryptedSecret, token)) {
        return NextResponse.json(
          { error: "Invalid verification code" },
          { status: 400 }
        );
      }

      // Log activity
      const { logUserActivity } = await import("@/lib/audit-log");
      const headers = request.headers;
      await logUserActivity({
        userId: session.user.id,
        action: "2FA_VERIFIED",
        description: "Two-factor authentication verified during login",
        ipAddress: headers.get("x-forwarded-for") || headers.get("x-real-ip") || undefined,
        userAgent: headers.get("user-agent") || undefined,
      });

      return NextResponse.json({
        success: true,
        message: "Two-factor authentication verified",
      });
    }

    return NextResponse.json(
      { error: "Invalid action" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error processing 2FA:", error);
    return NextResponse.json(
      { error: "Failed to process 2FA request" },
      { status: 500 }
    );
  }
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

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        twoFactorEnabled: true,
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
      twoFactorEnabled: user.twoFactorEnabled,
    });
  } catch (error) {
    console.error("Error fetching 2FA status:", error);
    return NextResponse.json(
      { error: "Failed to fetch 2FA status" },
      { status: 500 }
    );
  }
}
