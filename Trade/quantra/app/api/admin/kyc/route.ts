import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status") || "PENDING";
    const skip = (page - 1) * limit;

    const where: Record<string, any> = {};
    if (status !== "all") {
      where.status = status;
    }

    const [submissions, total] = await Promise.all([
      prisma.kYCVerification.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.kYCVerification.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      submissions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Error fetching KYC submissions:", error);
    return NextResponse.json(
      { error: "Failed to fetch KYC submissions" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { kycId, action, rejectionReason } = body;

    if (!kycId || !["APPROVE", "REJECT"].includes(action)) {
      return NextResponse.json(
        { error: "Invalid request parameters" },
        { status: 400 }
      );
    }

    if (action === "REJECT" && !rejectionReason) {
      return NextResponse.json(
        { error: "Rejection reason is required" },
        { status: 400 }
      );
    }

    const kyc = await prisma.kYCVerification.findUnique({
      where: { id: kycId },
      include: {
        user: {
          select: { id: true, email: true },
        },
      },
    });

    if (!kyc) {
      return NextResponse.json(
        { error: "KYC submission not found" },
        { status: 404 }
      );
    }

    let updatedKYC;
    let notificationMessage = "";

    if (action === "APPROVE") {
      // Approve KYC
      updatedKYC = await prisma.kYCVerification.update({
        where: { id: kycId },
        data: {
          status: "APPROVED",
          approvedAt: new Date(),
          reviewedAt: new Date(),
          reviewedBy: session.user.id,
          expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Expires in 1 year
        },
      });

      notificationMessage = "Your KYC verification has been approved. You can now use all platform features.";
    } else {
      // Reject KYC
      updatedKYC = await prisma.kYCVerification.update({
        where: { id: kycId },
        data: {
          status: "REJECTED",
          rejectionReason,
          reviewedAt: new Date(),
          reviewedBy: session.user.id,
        },
      });

      notificationMessage = `Your KYC verification has been rejected. Reason: ${rejectionReason}. Please resubmit with correct information.`;
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: kyc.user.id,
        title: action === "APPROVE" ? "KYC Approved" : "KYC Rejected",
        message: notificationMessage,
        type: action === "APPROVE" ? "SUCCESS" : "ERROR",
      },
    });

    return NextResponse.json({
      success: true,
      message: `KYC ${action === "APPROVE" ? "approved" : "rejected"}`,
      kyc: updatedKYC,
    });
  } catch (error) {
    console.error("Error reviewing KYC:", error);
    return NextResponse.json(
      { error: "Failed to review KYC submission" },
      { status: 500 }
    );
  }
}
