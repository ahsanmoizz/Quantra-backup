import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email || !email.trim()) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    const emailLower = email.toLowerCase().trim();

    // Check if already subscribed
    let existing = null;
    try {
      existing = await prisma.newsletterSubscriber.findUnique({
        where: { email: emailLower },
      });
    } catch (dbErr: any) {
      console.error("Database error checking subscriber:", dbErr);
      // If table doesn't exist, return helpful error
      if (dbErr.message.includes("ENOENT") || dbErr.message.includes("does not exist") || dbErr.code === "P1017") {
        return NextResponse.json(
          { error: "Newsletter system not yet initialized. Please run: npx prisma migrate dev" },
          { status: 500 }
        );
      }
      throw dbErr;
    }

    if (existing) {
      if (existing.status === "ACTIVE") {
        return NextResponse.json(
          { error: "You are already subscribed to our newsletter" },
          { status: 400 }
        );
      } else {
        // Reactivate subscription
        await prisma.newsletterSubscriber.update({
          where: { id: existing.id },
          data: { status: "ACTIVE" },
        });
      }
    } else {
      // Create new subscriber
      await prisma.newsletterSubscriber.create({
        data: {
          email: emailLower,
          status: "ACTIVE",
        },
      });
    }

    // Send welcome email
    try {
      await sendEmail({
        to: email.trim(),
        subject: "Welcome to QUANTRA Newsletter",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
            <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:16px;">QUANTRA</h1>

            <h2 style="font-size:18px;margin-bottom:16px;">Welcome to Our Newsletter!</h2>

            <p style="font-size:14px;line-height:1.6;margin-bottom:12px;">
              Thank you for subscribing to QUANTRA's newsletter. You'll now receive:
            </p>

            <ul style="font-size:14px;line-height:1.8;margin-bottom:16px;padding-left:20px;">
              <li>🚀 Exciting new features and platform updates</li>
              <li>⚠️ Important security alerts and maintenance notices</li>
              <li>💰 Exclusive promotions and special offers</li>
              <li>📈 Market insights and trading tips</li>
            </ul>

            <p style="font-size:14px;line-height:1.6;margin-bottom:16px;">
              Check your inbox for the latest announcements. To manage your preferences or unsubscribe, visit your account settings.
            </p>

            <div style="background:#1A1F2E;padding:16px;border-radius:8px;margin-bottom:16px;">
              <p style="font-size:12px;color:#9CA3AF;margin:0;">
                You're receiving this email because you subscribed to QUANTRA's newsletter.
                If you didn't sign up, please disregard this email.
              </p>
            </div>

            <p style="font-size:12px;color:#6B7280;">
              Best regards,<br/>
              The QUANTRA Team
            </p>
          </div>`,
      });
    } catch (emailErr) {
      console.error("Failed to send welcome email:", emailErr);
      // Continue anyway - subscription was successful
    }

    return NextResponse.json({
      success: true,
      message: "Successfully subscribed to newsletter. Check your email for confirmation!",
    });
  } catch (error: any) {
    console.error("Error subscribing to newsletter:", error);
    return NextResponse.json(
      { error: error.message || "Failed to subscribe to newsletter" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    const subscriber = await prisma.newsletterSubscriber.findUnique({
      where: { email: email.toLowerCase().trim() },
      select: {
        id: true,
        email: true,
        status: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      subscriber: subscriber || null,
    });
  } catch (error) {
    console.error("Error checking subscription:", error);
    return NextResponse.json(
      { error: "Failed to check subscription" },
      { status: 500 }
    );
  }
}

