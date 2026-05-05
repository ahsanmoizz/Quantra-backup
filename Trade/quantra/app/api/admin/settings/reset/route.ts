import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

async function checkAdmin(session: any) {
  if (!session?.user?.id) return false;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true },
  });
  return user?.isAdmin === true;
}

const DEFAULTS: Record<string, string> = {
  site_name: "QUANTRA AI Trading",
  site_url: "https://quantra.com",
  support_email: "support@quantra.com",
  admin_email: "admin@quantra.com",
  maintenance_mode: "false",
  maintenance_message: "Site is under maintenance. Please check back later.",
  timezone: "UTC",
  default_language: "en",
  min_deposit: "10",
  max_deposit: "100000",
  min_withdrawal: "10",
  max_withdrawal: "10000",
  withdrawal_fee_percent: "2",
  deposit_fee_percent: "0",
  currency: "USD",
  exchange_rate: "1",
  profit_percentage: "5",
  referral_bonus: "5",
  two_factor_auth: "false",
  login_attempts: "5",
  session_timeout: "60",
  ip_whitelist: "",
  api_rate_limit: "100",
  password_min_length: "8",
  password_require_special: "true",
  password_require_numbers: "true",
  password_require_uppercase: "true",
  email_notifications: "true",
  sms_notifications: "false",
  deposit_notifications: "true",
  withdrawal_notifications: "true",
  investment_notifications: "true",
  profit_notifications: "true",
  admin_notifications: "true",
  api_enabled: "true",
  api_key_expiry_days: "90",
  require_ip_whitelist: "false",
  default_permissions: "TRADE_READ,ACCOUNT_READ,MARKET_DATA",
};

export async function POST() {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    // Reset all settings to defaults
    for (const [key, value] of Object.entries(DEFAULTS)) {
      await prisma.$executeRaw`
        INSERT INTO platform_settings (id, key, value, "updatedAt")
        VALUES (gen_random_uuid()::text, ${key}, ${value}, NOW())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW()
      `;
    }

    return NextResponse.json({
      success: true,
      message: "Settings reset to defaults successfully",
    });
  } catch (error) {
    console.error("Error resetting settings:", error);
    return NextResponse.json({ error: "Failed to reset settings" }, { status: 500 });
  }
}
