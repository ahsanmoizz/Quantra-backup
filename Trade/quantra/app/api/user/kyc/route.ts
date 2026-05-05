import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const kyc = await prisma.kYCVerification.findUnique({
      where: { userId: session.user.id },
      select: {
        id: true,
        status: true,
        documentType: true,
        firstName: true,
        lastName: true,
        nationality: true,
        rejectionReason: true,
        approvedAt: true,
        reviewedAt: true,
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      kyc,
    });
  } catch (error) {
    console.error("Error fetching KYC status:", error);
    return NextResponse.json(
      { error: "Failed to fetch KYC status" },
      { status: 500 }
    );
  }
}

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
    const {
      documentType,
      documentNumber,
      documentUrl,
      documentImageUrl,
      firstName,
      lastName,
      dateOfBirth,
      nationality,
      country,
      address,
      city,
      postalCode,
      phoneNumber,
    } = body;

    // Validate required fields
    if (
      !documentType ||
      !documentNumber ||
      !documentUrl ||
      !firstName ||
      !lastName ||
      !dateOfBirth ||
      !nationality ||
      !country ||
      !address ||
      !city ||
      !postalCode
    ) {
      return NextResponse.json(
        { error: "All required fields must be provided" },
        { status: 400 }
      );
    }

    // Validate document type
    if (!["PASSPORT", "DRIVER_LICENSE", "NATIONAL_ID"].includes(documentType)) {
      return NextResponse.json(
        { error: "Invalid document type" },
        { status: 400 }
      );
    }

    // Check if KYC already exists
    const existingKYC = await prisma.kYCVerification.findUnique({
      where: { userId: session.user.id },
    });

    if (existingKYC && existingKYC.status === "APPROVED") {
      return NextResponse.json(
        { error: "KYC is already approved" },
        { status: 400 }
      );
    }

    let kyc;
    if (existingKYC) {
      // Update existing KYC submission
      kyc = await prisma.kYCVerification.update({
        where: { id: existingKYC.id },
        data: {
          documentType,
          documentNumber,
          documentUrl,
          documentImageUrl,
          firstName,
          lastName,
          dateOfBirth: new Date(dateOfBirth),
          nationality,
          country,
          address,
          city,
          postalCode,
          phoneNumber,
          status: "PENDING",
          rejectionReason: null,
        },
      });
    } else {
      // Create new KYC submission
      kyc = await prisma.kYCVerification.create({
        data: {
          userId: session.user.id,
          documentType,
          documentNumber,
          documentUrl,
          documentImageUrl,
          firstName,
          lastName,
          dateOfBirth: new Date(dateOfBirth),
          nationality,
          country,
          address,
          city,
          postalCode,
          phoneNumber,
        },
      });
    }

    // Create notification for user
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        title: "KYC Verification Submitted",
        message: "Your KYC verification has been submitted. Our team will review it shortly.",
        type: "INFO",
      },
    });

    return NextResponse.json({
      success: true,
      message: "KYC verification submitted for review",
      kyc: {
        id: kyc.id,
        status: kyc.status,
        firstName: kyc.firstName,
        lastName: kyc.lastName,
      },
    });
  } catch (error) {
    console.error("Error submitting KYC:", error);
    return NextResponse.json(
      { error: "Failed to submit KYC verification" },
      { status: 500 }
    );
  }
}
