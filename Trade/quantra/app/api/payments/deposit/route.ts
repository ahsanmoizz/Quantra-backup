import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;
const ALLOWED_PROOF_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

function extFromMime(mime: string) {
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return null;
}

async function saveProofFile(userId: string, file: File) {
  if (!ALLOWED_PROOF_MIME.has(file.type)) {
    throw new Error("Only PNG/JPG/WEBP images are allowed");
  }
  if (file.size > MAX_PROOF_BYTES) {
    throw new Error("Proof image must be 5MB or smaller");
  }

  const ext = extFromMime(file.type);
  if (!ext) {
    throw new Error("Unsupported image type");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadsDir = path.join(process.cwd(), "public", "uploads", "deposits");
  await fs.mkdir(uploadsDir, { recursive: true });

  const filename = `${userId}-${Date.now()}.${ext}`;
  const absolutePath = path.join(uploadsDir, filename);
  await fs.writeFile(absolutePath, buffer);
  return `/uploads/deposits/${filename}`;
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

    const contentType = request.headers.get("content-type") || "";

    let amount: number | null = null;
    let network: string | null = null;
    let txHash: string | null = null;
    let proofImage: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const amountRaw = form.get("amount");
      const networkRaw = form.get("network");
      const txHashRaw = form.get("txHash");
      const proofFile = form.get("proof");

      amount = typeof amountRaw === "string" ? parseFloat(amountRaw) : null;
      network = typeof networkRaw === "string" ? networkRaw : null;
      txHash = typeof txHashRaw === "string" ? txHashRaw : null;

      if (proofFile instanceof File && proofFile.size > 0) {
        proofImage = await saveProofFile(session.user.id, proofFile);
      }
    } else {
      const body = await request.json();
      amount = typeof body.amount === "number" ? body.amount : parseFloat(body.amount);
      network = body.network;
      txHash = body.txHash;
      proofImage = body.proofImage || null;
    }

    // Validate input
    if (!amount || Number.isNaN(amount) || amount < 10) {
      return NextResponse.json(
        { error: "Minimum deposit amount is 10 USDT" },
        { status: 400 }
      );
    }

    if (!network || !["TRC20", "ERC20", "BEP20"].includes(network)) {
      return NextResponse.json(
        { error: "Valid network is required (TRC20, ERC20, or BEP20)" },
        { status: 400 }
      );
    }

    if (!txHash || txHash.trim().length < 10) {
      return NextResponse.json(
        { error: "Valid transaction hash is required" },
        { status: 400 }
      );
    }

    // Check if user exists and is not banned
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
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

    // Check for duplicate transaction hash
    const existingDeposit = await prisma.deposit.findFirst({
      where: {
        txHash: txHash.trim(),
        status: {
          in: ["PENDING", "APPROVED"],
        },
      },
    });

    if (existingDeposit) {
      return NextResponse.json(
        { error: "This transaction has already been submitted" },
        { status: 400 }
      );
    }

    // Create deposit record
    const deposit = await prisma.deposit.create({
      data: {
        userId: user.id,
        amount,
        network,
        txHash: txHash.trim(),
        proofImage: proofImage || null,
        status: "PENDING",
      },
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Deposit Submitted",
        message: `Your deposit of $${amount.toFixed(2)} is under review. It will be processed within 1-6 hours.`,
        type: "INFO",
      },
    });

    // If this is user's first deposit and account is inactive, mark as active
    if (!user.isActive) {
      await prisma.user.update({
        where: { id: user.id },
        data: { isActive: true },
      });

      // Send activation notification
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: "Account Activated",
          message: "Your account has been activated after your first deposit submission!",
          type: "SUCCESS",
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Deposit submitted successfully. It is now under review.",
      depositId: deposit.id,
      status: deposit.status,
    });
  } catch (error) {
    console.error("Deposit submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit deposit" },
      { status: 500 }
    );
  }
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

    // Get user's deposit history
    const deposits = await prisma.deposit.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50, // Limit to last 50 deposits
    });

    // Format response
    const formattedDeposits = deposits.map((deposit) => ({
      id: deposit.id,
      amount: deposit.amount.toNumber(),
      network: deposit.network,
      txHash: deposit.txHash,
      proofImage: deposit.proofImage,
      status: deposit.status,
      adminNote: deposit.adminNote,
      createdAt: deposit.createdAt,
      updatedAt: deposit.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      deposits: formattedDeposits,
      count: deposits.length,
    });
  } catch (error) {
    console.error("Get deposits error:", error);
    return NextResponse.json(
      { error: "Failed to fetch deposit history" },
      { status: 500 }
    );
  }
}
