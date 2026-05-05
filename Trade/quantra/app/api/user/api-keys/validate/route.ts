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

function decrypt(text: string): string {
  const textParts = text.split(":");
  const iv = Buffer.from(textParts.shift()!, "hex");
  const encryptedText = Buffer.from(textParts.join(":"), "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", getEncryptionKey(), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

// Mock exchange API validation (in production, this would call actual exchange APIs)
async function validateExchangeApi(
  exchange: string,
  apiKey: string,
  apiSecret: string,
  passphrase?: string
): Promise<{
  isValid: boolean;
  permissions: string[];
  balance: number;
  error?: string;
}> {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Mock validation logic
  switch (exchange) {
    case "BINANCE":
    case "BINANCE_FUTURES":
      // Mock Binance validation
      if (apiKey.length < 10 || apiSecret.length < 10) {
        return {
          isValid: false,
          permissions: [],
          balance: 0,
          error: "Invalid API credentials",
        };
      }
      return {
        isValid: true,
        permissions: ["READ", "TRADE", "FUTURES"],
        balance: 1250.75, // Mock balance
      };

    case "OKX":
      // Mock OKX validation
      if (!passphrase || apiKey.length < 10 || apiSecret.length < 10) {
        return {
          isValid: false,
          permissions: [],
          balance: 0,
          error: "Invalid API credentials or missing passphrase",
        };
      }
      return {
        isValid: true,
        permissions: ["READ", "TRADE", "WITHDRAW"],
        balance: 890.25, // Mock balance
      };

    case "BYBIT":
      // Mock Bybit validation
      if (apiKey.length < 10 || apiSecret.length < 10) {
        return {
          isValid: false,
          permissions: [],
          balance: 0,
          error: "Invalid API credentials",
        };
      }
      return {
        isValid: true,
        permissions: ["READ", "TRADE"],
        balance: 2100.50, // Mock balance
      };

    default:
      return {
        isValid: false,
        permissions: [],
        balance: 0,
        error: "Unsupported exchange",
      };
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

    // Get user's active API key
    const activeApiKey = await prisma.apiKey.findFirst({
      where: {
        userId,
        isActive: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    if (!activeApiKey) {
      return NextResponse.json(
        { error: "No active API key found" },
        { status: 404 }
      );
    }

    // Decrypt API keys for validation
    let decryptedApiKey: string;
    let decryptedApiSecret: string;
    let decryptedPassphrase: string | undefined;

    try {
      decryptedApiKey = decrypt(activeApiKey.apiKey);
      decryptedApiSecret = decrypt(activeApiKey.apiSecret);
      if (activeApiKey.passphrase) {
        decryptedPassphrase = decrypt(activeApiKey.passphrase);
      }
    } catch (error) {
      console.error("Decryption error:", error);
      return NextResponse.json(
        { error: "Failed to decrypt API keys" },
        { status: 500 }
      );
    }

    // Validate with exchange API
    const validationResult = await validateExchangeApi(
      activeApiKey.exchange,
      decryptedApiKey,
      decryptedApiSecret,
      decryptedPassphrase
    );

    if (!validationResult.isValid) {
      // Update API key status
      await prisma.apiKey.update({
        where: { id: activeApiKey.id },
        data: {
          isActive: false,
          lastValidated: new Date(),
        },
      });

      // Create notification
      await prisma.notification.create({
        data: {
          userId,
          title: "API Validation Failed",
          message: `API validation for ${activeApiKey.exchange} failed: ${validationResult.error}`,
          type: "ERROR",
        },
      });

      return NextResponse.json({
        success: false,
        error: validationResult.error || "API validation failed",
      }, { status: 400 });
    }

    // Update API key with validation results
    const updatedApiKey = await prisma.apiKey.update({
      where: { id: activeApiKey.id },
      data: {
        lastValidated: new Date(),
        permissions: validationResult.permissions,
        balance: validationResult.balance,
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: "API Validation Successful",
        message: `API for ${activeApiKey.exchange} validated successfully. Balance: $${validationResult.balance.toFixed(2)}`,
        type: "SUCCESS",
      },
    });

    return NextResponse.json({
      success: true,
      message: "API keys validated successfully",
      validation: {
        exchange: updatedApiKey.exchange,
        isValid: true,
        permissions: validationResult.permissions,
        balance: validationResult.balance,
        lastValidated: updatedApiKey.lastValidated,
      },
    });
  } catch (error) {
    console.error("Validate API keys error:", error);
    return NextResponse.json(
      { error: "Failed to validate API keys" },
      { status: 500 }
    );
  }
}
