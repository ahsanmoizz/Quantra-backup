import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM_ADDRESS = process.env.SMTP_FROM || "noreply@quantra-trading.com";

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  try {
    await transporter.sendMail({
      from: `"QUANTRA Trading" <${FROM_ADDRESS}>`,
      to,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error("Email send failed:", error);
    return false;
  }
}

export function renderVerificationEmail(token: string): string {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/verify-email?token=${token}`;
  return `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
      <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:16px;">QUANTRA</h1>
      <p style="font-size:14px;line-height:1.6;">Verify your email to activate your account.</p>
      <a href="${url}" style="display:inline-block;padding:12px 32px;background:#F4B942;color:#0A0F1E;text-decoration:none;border-radius:8px;font-weight:bold;margin:16px 0;">Verify Email</a>
      <p style="font-size:12px;color:#6B7280;">Or paste this link: ${url}</p>
    </div>`;
}

export function renderPasswordResetEmail(token: string): string {
  const url = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${token}`;
  return `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2F8F0;border-radius:12px;">
      <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:24px;margin-bottom:16px;">QUANTRA</h1>
      <p style="font-size:14px;line-height:1.6;">Reset your password using the link below.</p>
      <a href="${url}" style="display:inline-block;padding:12px 32px;background:#F4B942;color:#0A0F1E;text-decoration:none;border-radius:8px;font-weight:bold;margin:16px 0;">Reset Password</a>
      <p style="font-size:12px;color:#6B7280;">Or paste this link: ${url}</p>
    </div>`;
}
