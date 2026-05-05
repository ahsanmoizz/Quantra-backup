import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import crypto from "crypto";

// Encryption key - hash to exactly 32 bytes for AES-256
const getEncryptionKey = (): Buffer => {
  const keySource = process.env.API_KEY_ENCRYPTION_KEY || "default-encryption-key-change-in-production";
  // Hash the key to ensure it's exactly 32 bytes (256 bits) for AES-256
  return crypto.createHash("sha256").update(keySource).digest();
};

const IV_LENGTH = 16;

function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-cbc", getEncryptionKey(), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString("hex") + ":" + encrypted.toString("hex");
}

function decrypt(text: string): string {
  const textParts = text.split(":");
  const iv = Buffer.from(textParts.shift()!, "hex");
  const encryptedText = Buffer.from(textParts.join(":"), "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", getEncryptionKey(), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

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

    // Get user's API keys
    const apiKeys = await prisma.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    // Format response (don't return decrypted keys)
    const formattedKeys = apiKeys.map(key => ({
      id: key.id,
      exchange: key.exchange,
      isActive: key.isActive,
      lastValidated: key.lastValidated,
      permissions: key.permissions,
      createdAt: key.createdAt,
      updatedAt: key.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      apiKeys: formattedKeys,
    });
  } catch (error) {
    console.error("Get API keys error:", error);
    return NextResponse.json(
      { error: "Failed to fetch API keys" },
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
    const { exchange, apiKey, apiSecret, passphrase } = body;

    // Validate input
    if (!exchange) {
      return NextResponse.json(
        { error: "Exchange is required" },
        { status: 400 }
      );
    }

    if (!apiKey?.trim()) {
      return NextResponse.json(
        { error: "API Key is required" },
        { status: 400 }
      );
    }

    if (!apiSecret?.trim()) {
      return NextResponse.json(
        { error: "API Secret is required" },
        { status: 400 }
      );
    }

    // For OKX, passphrase is required
    if (exchange === "OKX" && !passphrase?.trim()) {
      return NextResponse.json(
        { error: "Passphrase is required for OKX" },
        { status: 400 }
      );
    }

    // Check if user exists and is not banned
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (user.isBanned) {
      return NextResponse.json(
        { error: "Your account has been suspended" },
        { status: 403 }
      );
    }

    // Encrypt API keys
    const encryptedApiKey = encrypt(apiKey.trim());
    const encryptedApiSecret = encrypt(apiSecret.trim());
    const encryptedPassphrase = passphrase ? encrypt(passphrase.trim()) : null;

    // Deactivate any existing API keys for this exchange
    await prisma.apiKey.updateMany({
      where: {
        userId,
        exchange,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    // Create new API key record
    const newApiKey = await prisma.apiKey.create({
      data: {
        userId,
        exchange,
        apiKey: encryptedApiKey,
        apiSecret: encryptedApiSecret,
        passphrase: encryptedPassphrase,
        isActive: true,
        permissions: ["READ", "TRADE"], // Default permissions
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: "API Key Added",
        message: `API key for ${exchange} has been successfully added and encrypted.`,
        type: "SUCCESS",
      },
    });

    return NextResponse.json({
      success: true,
      message: "API keys saved and encrypted successfully",
      apiKey: {
        id: newApiKey.id,
        exchange: newApiKey.exchange,
        isActive: newApiKey.isActive,
        createdAt: newApiKey.createdAt,
      },
    });
  } catch (error) {
    console.error("Save API keys error:", error);
    return NextResponse.json(
      { error: "Failed to save API keys" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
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

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      // Delete specific API key
      const apiKey = await prisma.apiKey.findFirst({
        where: {
          id,
          userId,
        },
      });

      if (!apiKey) {
        return NextResponse.json(
          { error: "API key not found" },
          { status: 404 }
        );
      }

      await prisma.apiKey.delete({
        where: { id },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId,
          title: "API Key Deleted",
          message: `API key for ${apiKey.exchange} has been deleted.`,
          type: "WARNING",
        },
      });

      return NextResponse.json({
        success: true,
        message: "API key deleted successfully",
      });
    } else {
      // Delete all API keys for user
      await prisma.apiKey.deleteMany({
        where: { userId },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId,
          title: "All API Keys Deleted",
          message: "All your API keys have been deleted.",
          type: "WARNING",
        },
      });

      return NextResponse.json({
        success: true,
        message: "All API keys deleted successfully",
      });
    }
  } catch (error) {
    console.error("Delete API keys error:", error);
    return NextResponse.json(
      { error: "Failed to delete API keys" },
      { status: 500 }
    );
  }
}
