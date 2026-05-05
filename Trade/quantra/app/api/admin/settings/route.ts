import { NextRequest, NextResponse } from "next/server";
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

// Default settings template — used when a key is not yet in the database
const DEFAULTS: Record<string, string> = {
  // General
  site_name: "QUANTRA AI Trading",
  site_url: "https://quantra.com",
  support_email: "support@quantra.com",
  admin_email: "admin@quantra.com",
  maintenance_mode: "false",
  maintenance_message: "Site is under maintenance. Please check back later.",
  timezone: "UTC",
  default_language: "en",
  // Financial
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
  // Security
  two_factor_auth: "false",
  login_attempts: "5",
  session_timeout: "60",
  ip_whitelist: "",
  api_rate_limit: "100",
  password_min_length: "8",
  password_require_special: "true",
  password_require_numbers: "true",
  password_require_uppercase: "true",
  // Notifications
  email_notifications: "true",
  sms_notifications: "false",
  deposit_notifications: "true",
  withdrawal_notifications: "true",
  investment_notifications: "true",
  profit_notifications: "true",
  admin_notifications: "true",
  // API
  api_enabled: "true",
  api_key_expiry_days: "90",
  require_ip_whitelist: "false",
  default_permissions: "TRADE_READ,ACCOUNT_READ,MARKET_DATA",
};

function settingsToResponse(dbSettings: Record<string, string>): any {
  const get = (key: string) => dbSettings[key] ?? DEFAULTS[key] ?? "";
  const getBool = (key: string) => get(key) === "true";
  const getNum = (key: string) => parseFloat(get(key)) || 0;
  const getArr = (key: string) => get(key) ? get(key).split(",").map(s => s.trim()).filter(Boolean) : [];

  return {
    general: {
      siteName: get("site_name"),
      siteUrl: get("site_url"),
      supportEmail: get("support_email"),
      adminEmail: get("admin_email"),
      maintenanceMode: getBool("maintenance_mode"),
      maintenanceMessage: get("maintenance_message"),
      timezone: get("timezone"),
      defaultLanguage: get("default_language"),
    },
    financial: {
      minDeposit: getNum("min_deposit"),
      maxDeposit: getNum("max_deposit"),
      minWithdrawal: getNum("min_withdrawal"),
      maxWithdrawal: getNum("max_withdrawal"),
      withdrawalFee: getNum("withdrawal_fee_percent"),
      depositFee: getNum("deposit_fee_percent"),
      currency: get("currency"),
      exchangeRate: getNum("exchange_rate"),
      profitPercentage: getNum("profit_percentage"),
      referralBonus: getNum("referral_bonus"),
    },
    security: {
      twoFactorAuth: getBool("two_factor_auth"),
      loginAttempts: getNum("login_attempts"),
      sessionTimeout: getNum("session_timeout"),
      ipWhitelist: getArr("ip_whitelist"),
      apiRateLimit: getNum("api_rate_limit"),
      passwordMinLength: getNum("password_min_length"),
      passwordRequireSpecial: getBool("password_require_special"),
      passwordRequireNumbers: getBool("password_require_numbers"),
      passwordRequireUppercase: getBool("password_require_uppercase"),
    },
    notifications: {
      emailNotifications: getBool("email_notifications"),
      smsNotifications: getBool("sms_notifications"),
      depositNotifications: getBool("deposit_notifications"),
      withdrawalNotifications: getBool("withdrawal_notifications"),
      investmentNotifications: getBool("investment_notifications"),
      profitNotifications: getBool("profit_notifications"),
      adminNotifications: getBool("admin_notifications"),
    },
    api: {
      apiEnabled: getBool("api_enabled"),
      apiRateLimit: getNum("api_rate_limit"),
      apiKeyExpiryDays: getNum("api_key_expiry_days"),
      requireIpWhitelist: getBool("require_ip_whitelist"),
      defaultPermissions: getArr("default_permissions"),
    },
    timestamp: new Date().toISOString(),
  };
}

function responseToDbKeys(settings: any): Record<string, string> {
  const out: Record<string, string> = {};

  if (settings.general) {
    const g = settings.general;
    if (g.siteName !== undefined) out.site_name = String(g.siteName);
    if (g.siteUrl !== undefined) out.site_url = String(g.siteUrl);
    if (g.supportEmail !== undefined) out.support_email = String(g.supportEmail);
    if (g.adminEmail !== undefined) out.admin_email = String(g.adminEmail);
    if (g.maintenanceMode !== undefined) out.maintenance_mode = String(g.maintenanceMode);
    if (g.maintenanceMessage !== undefined) out.maintenance_message = String(g.maintenanceMessage);
    if (g.timezone !== undefined) out.timezone = String(g.timezone);
    if (g.defaultLanguage !== undefined) out.default_language = String(g.defaultLanguage);
  }

  if (settings.financial) {
    const f = settings.financial;
    if (f.minDeposit !== undefined) out.min_deposit = String(f.minDeposit);
    if (f.maxDeposit !== undefined) out.max_deposit = String(f.maxDeposit);
    if (f.minWithdrawal !== undefined) out.min_withdrawal = String(f.minWithdrawal);
    if (f.maxWithdrawal !== undefined) out.max_withdrawal = String(f.maxWithdrawal);
    if (f.withdrawalFee !== undefined) out.withdrawal_fee_percent = String(f.withdrawalFee);
    if (f.depositFee !== undefined) out.deposit_fee_percent = String(f.depositFee);
    if (f.currency !== undefined) out.currency = String(f.currency);
    if (f.exchangeRate !== undefined) out.exchange_rate = String(f.exchangeRate);
    if (f.profitPercentage !== undefined) out.profit_percentage = String(f.profitPercentage);
    if (f.referralBonus !== undefined) out.referral_bonus = String(f.referralBonus);
  }

  if (settings.security) {
    const s = settings.security;
    if (s.twoFactorAuth !== undefined) out.two_factor_auth = String(s.twoFactorAuth);
    if (s.loginAttempts !== undefined) out.login_attempts = String(s.loginAttempts);
    if (s.sessionTimeout !== undefined) out.session_timeout = String(s.sessionTimeout);
    if (s.ipWhitelist !== undefined) out.ip_whitelist = Array.isArray(s.ipWhitelist) ? s.ipWhitelist.join(",") : String(s.ipWhitelist);
    if (s.apiRateLimit !== undefined) out.api_rate_limit = String(s.apiRateLimit);
    if (s.passwordMinLength !== undefined) out.password_min_length = String(s.passwordMinLength);
    if (s.passwordRequireSpecial !== undefined) out.password_require_special = String(s.passwordRequireSpecial);
    if (s.passwordRequireNumbers !== undefined) out.password_require_numbers = String(s.passwordRequireNumbers);
    if (s.passwordRequireUppercase !== undefined) out.password_require_uppercase = String(s.passwordRequireUppercase);
  }

  if (settings.notifications) {
    const n = settings.notifications;
    if (n.emailNotifications !== undefined) out.email_notifications = String(n.emailNotifications);
    if (n.smsNotifications !== undefined) out.sms_notifications = String(n.smsNotifications);
    if (n.depositNotifications !== undefined) out.deposit_notifications = String(n.depositNotifications);
    if (n.withdrawalNotifications !== undefined) out.withdrawal_notifications = String(n.withdrawalNotifications);
    if (n.investmentNotifications !== undefined) out.investment_notifications = String(n.investmentNotifications);
    if (n.profitNotifications !== undefined) out.profit_notifications = String(n.profitNotifications);
    if (n.adminNotifications !== undefined) out.admin_notifications = String(n.adminNotifications);
  }

  if (settings.api) {
    const a = settings.api;
    if (a.apiEnabled !== undefined) out.api_enabled = String(a.apiEnabled);
    if (a.apiRateLimit !== undefined) out.api_rate_limit = String(a.apiRateLimit);
    if (a.apiKeyExpiryDays !== undefined) out.api_key_expiry_days = String(a.apiKeyExpiryDays);
    if (a.requireIpWhitelist !== undefined) out.require_ip_whitelist = String(a.requireIpWhitelist);
    if (a.defaultPermissions !== undefined) out.default_permissions = Array.isArray(a.defaultPermissions) ? a.defaultPermissions.join(",") : String(a.defaultPermissions);
  }

  return out;
}

export async function GET() {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    // Use queryRaw to bypass Prisma client type issues if PlatformSetting isn't in generated schema
    const dbRows: { key: string; value: string }[] = await prisma.$queryRaw`SELECT key, value FROM platform_settings`;
    const dbMap = dbRows.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {} as Record<string, string>);

    return NextResponse.json({
      success: true,
      settings: settingsToResponse(dbMap),
    });
  } catch (error) {
    console.error("Error fetching admin settings:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await checkAdmin(session))) {
      return NextResponse.json({ error: "Unauthorized: Admin access required" }, { status: 403 });
    }

    const body = await request.json();
    const updates = responseToDbKeys(body);

    // Upsert each key-value pair using raw SQL
    for (const [key, value] of Object.entries(updates)) {
      await prisma.$executeRaw`
        INSERT INTO platform_settings (id, key, value, "updatedAt")
        VALUES (gen_random_uuid()::text, ${key}, ${value}, NOW())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW()
      `;
    }

    // Fetch updated settings and return
    const dbRows: { key: string; value: string }[] = await prisma.$queryRaw`SELECT key, value FROM platform_settings`;
    const dbMap = dbRows.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {} as Record<string, string>);

    return NextResponse.json({
      success: true,
      message: "Settings saved successfully",
      settings: settingsToResponse(dbMap),
    });
  } catch (error) {
    console.error("Error saving admin settings:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
