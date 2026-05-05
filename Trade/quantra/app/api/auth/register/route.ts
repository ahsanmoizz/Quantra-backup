import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import nodemailer from "nodemailer";

const prisma = new PrismaClient();

function generateReferralCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 7; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function sendVerificationEmail(email: string, token: string) {
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_SERVER_HOST,
    port: parseInt(process.env.EMAIL_SERVER_PORT || "587"),
    secure: false,
    auth: {
      user: process.env.EMAIL_SERVER_USER,
      pass: process.env.EMAIL_SERVER_PASSWORD,
    },
  });

  const verificationUrl = `${process.env.NEXTAUTH_URL}/api/auth/verify?token=${token}`;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject: "Verify your QUANTRA account",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #0084ff 0%, #00d4ff 100%); padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">QUANTRA</h1>
          <p style="color: white; margin: 5px 0 0 0;">Intelligent Trading</p>
        </div>
        <div style="padding: 30px; background: #f8fafc;">
          <h2 style="color: #0f172a;">Verify Your Email Address</h2>
          <p style="color: #475569;">Thank you for registering with QUANTRA. Please verify your email address to activate your account.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" style="background: #0084ff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
              Verify Email
            </a>
          </div>
          <p style="color: #64748b; font-size: 14px;">
            If the button doesn't work, copy and paste this link into your browser:<br/>
            <a href="${verificationUrl}" style="color: #0084ff;">${verificationUrl}</a>
          </p>
          <p style="color: #64748b; font-size: 14px;">
            This link will expire in 24 hours.
          </p>
        </div>
        <div style="background: #0f172a; color: #94a3b8; padding: 20px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">© 2024 QUANTRA — Intelligent Trading Platform. All rights reserved.</p>
          <p style="margin: 5px 0 0 0;">Precision. Profit. Power.</p>
        </div>
      </div>
    `,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, referralCode } = body;

    // Validate required fields
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      );
    }

    // Validate referral code only if provided
    let validReferralCode: string | null = null;
    if (referralCode && referralCode.trim()) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.trim() },
      });

      if (!referrer) {
        return NextResponse.json(
          { error: "Invalid referral code. Please check and try again, or skip this field." },
          { status: 400 }
        );
      }
      validReferralCode = referralCode.trim();
    }

    // Generate unique referral code for new user
    let newReferralCode = generateReferralCode();
    let codeExists = true;

    // Ensure referral code is unique
    while (codeExists) {
      const existing = await prisma.user.findUnique({
        where: { referralCode: newReferralCode },
      });
      if (!existing) {
        codeExists = false;
      } else {
        newReferralCode = generateReferralCode();
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = randomBytes(32).toString("hex");

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        referralCode: newReferralCode,
        referredBy: validReferralCode,
        isActive: false, // Will be activated after first deposit
        depositBalance: 0,
        profitBalance: 0,
        referralBalance: 0,
        hasPaidRobotFee: false,
      },
    });

    // Create verification token in database
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token: verificationToken,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      },
    });

    // Send verification email
    try {
      await sendVerificationEmail(email, verificationToken);
    } catch (emailError) {
      console.error("Failed to send verification email:", emailError);
      // Continue even if email fails - user can request resend
    }

    return NextResponse.json({
      success: true,
      message: "Registration successful. Please check your email to verify your account.",
      userId: user.id,
    });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
