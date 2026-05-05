import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";

interface NotifyOptions {
  userId: string;
  title: string;
  message: string;
  type: "INFO" | "SUCCESS" | "WARNING" | "ERROR";
  category: "trading" | "deposit" | "withdrawal" | "referral" | "news" | "security" | "general";
}

/**
 * Create an in-app notification AND send email if user has that preference enabled.
 * This is the single source of truth for all user notifications.
 */
export async function notifyUser(opts: NotifyOptions): Promise<void> {
  const { userId, title, message, type, category } = opts;

  try {
    // Create in-app notification
    await prisma.notification.create({
      data: { userId, title, message, type },
    });

    // Check user's notification preferences
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        emailNotifications: true,
        tradingAlerts: true,
        depositAlerts: true,
        withdrawalAlerts: true,
        referralAlerts: true,
        newsUpdates: true,
        loginAlerts: true,
      },
    });

    if (!user || !user.emailNotifications) return;

    // Check category-specific preference
    const shouldEmail = (() => {
      switch (category) {
        case "trading": return user.tradingAlerts !== false;
        case "deposit": return user.depositAlerts !== false;
        case "withdrawal": return user.withdrawalAlerts !== false;
        case "referral": return user.referralAlerts !== false;
        case "news": return user.newsUpdates !== false;
        case "security": return user.loginAlerts !== false;
        case "general": return true;
        default: return true;
      }
    })();

    if (!shouldEmail) return;

    // Send email notification
    const typeColor = type === "SUCCESS" ? "#22C55E" : type === "WARNING" ? "#F59E0B" : type === "ERROR" ? "#EF4444" : "#3B82F6";

    await sendEmail({
      to: user.email,
      subject: `QUANTRA — ${title}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
          <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:22px;margin-bottom:20px;">QUANTRA</h1>
          
          <div style="padding:16px;background:#1A1F2E;border-left:4px solid ${typeColor};border-radius:8px;margin-bottom:16px;">
            <h2 style="font-size:16px;margin:0 0 8px 0;color:#F8FAFC;">${title}</h2>
            <p style="font-size:14px;line-height:1.6;margin:0;color:#CBD5E1;">${message}</p>
          </div>

          <p style="font-size:12px;color:#6B7280;margin-top:16px;">
            You're receiving this because you have email notifications enabled.
            <br/>Manage your preferences in Settings → Notifications.
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Notification error:", error);
    // Never throw — notifications should not break the caller
  }
}

/**
 * Send a login alert email if user has loginAlerts enabled
 */
export async function sendLoginAlert(userId: string, ipAddress: string, userAgent: string): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, loginAlerts: true, emailNotifications: true },
    });

    if (!user || !user.loginAlerts || !user.emailNotifications) return;

    const now = new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

    await sendEmail({
      to: user.email,
      subject: "QUANTRA — New Login Detected",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:24px;background:#0A0F1E;color:#E2E8F0;border-radius:12px;">
          <h1 style="font-family:Orbitron,sans-serif;color:#F4B942;font-size:22px;margin-bottom:20px;">QUANTRA</h1>
          
          <div style="padding:16px;background:#1A1F2E;border-left:4px solid #3B82F6;border-radius:8px;margin-bottom:16px;">
            <h2 style="font-size:16px;margin:0 0 12px 0;">New Login Detected</h2>
            <table style="font-size:14px;color:#CBD5E1;">
              <tr><td style="padding:4px 12px 4px 0;color:#9CA3AF;">Time:</td><td>${now}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#9CA3AF;">IP Address:</td><td>${ipAddress || "Unknown"}</td></tr>
              <tr><td style="padding:4px 12px 4px 0;color:#9CA3AF;">Device:</td><td>${userAgent ? userAgent.substring(0, 80) : "Unknown"}</td></tr>
            </table>
          </div>

          <p style="font-size:13px;color:#F87171;margin-top:12px;">
            ⚠️ If this wasn't you, change your password immediately and enable 2FA.
          </p>

          <p style="font-size:12px;color:#6B7280;margin-top:16px;">
            Manage login alerts in Settings → Security.
          </p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Login alert email error:", error);
  }
}
