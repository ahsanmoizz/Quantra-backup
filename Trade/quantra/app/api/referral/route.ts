import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true, email: true, name: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // ── Level 1: Direct referrals ──
    const level1Users = await prisma.user.findMany({
      where: { referredBy: user.referralCode },
      select: {
        id: true,
        name: true,
        email: true,
        referralCode: true,
        createdAt: true,
        hasPaidRobotFee: true,
        isActive: true,
        investments: {
          select: { amount: true, status: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // ── Level 2: Referrals of direct referrals ──
    const level1Codes = level1Users.map((u) => u.referralCode);
    const level2Users = level1Codes.length > 0
      ? await prisma.user.findMany({
          where: { referredBy: { in: level1Codes } },
          select: {
            id: true,
            name: true,
            email: true,
            referralCode: true,
            createdAt: true,
            hasPaidRobotFee: true,
            isActive: true,
            investments: {
              select: { amount: true, status: true },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

    // ── Level 3: Referrals of level 2 ──
    const level2Codes = level2Users.map((u) => u.referralCode);
    const level3Users = level2Codes.length > 0
      ? await prisma.user.findMany({
          where: { referredBy: { in: level2Codes } },
          select: {
            id: true,
            name: true,
            email: true,
            referralCode: true,
            createdAt: true,
            hasPaidRobotFee: true,
            isActive: true,
            investments: {
              select: { amount: true, status: true },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

    // ── Earnings from ReferralEarning model ──
    const allEarnings = await prisma.referralEarning.findMany({
      where: { userId },
    });

    const totalEarnings = allEarnings.reduce((sum, e) => sum + Number(e.amount), 0);
    const level1Earnings = allEarnings.filter((e) => e.level === 1).reduce((sum, e) => sum + Number(e.amount), 0);
    const level2Earnings = allEarnings.filter((e) => e.level === 2).reduce((sum, e) => sum + Number(e.amount), 0);
    const level3Earnings = allEarnings.filter((e) => e.level === 3).reduce((sum, e) => sum + Number(e.amount), 0);

    // ── Format network members (all 3 levels) ──
    const calcTotalInvested = (investments: Array<{ amount: any; status: string }>) =>
      investments.reduce((sum, inv) => sum + Number(inv.amount), 0);

    const formattedNetwork = [
      ...level1Users.map((u) => ({
        id: u.id,
        level: 1,
        name: u.name,
        email: u.email,
        joinedDate: u.createdAt.toISOString().split("T")[0],
        totalInvested: calcTotalInvested(u.investments),
        isActive: u.isActive,
        hasPaidRobotFee: u.hasPaidRobotFee,
      })),
      ...level2Users.map((u) => ({
        id: u.id,
        level: 2,
        name: u.name,
        email: u.email,
        joinedDate: u.createdAt.toISOString().split("T")[0],
        totalInvested: calcTotalInvested(u.investments),
        isActive: u.isActive,
        hasPaidRobotFee: u.hasPaidRobotFee,
      })),
      ...level3Users.map((u) => ({
        id: u.id,
        level: 3,
        name: u.name,
        email: u.email,
        joinedDate: u.createdAt.toISOString().split("T")[0],
        totalInvested: calcTotalInvested(u.investments),
        isActive: u.isActive,
        hasPaidRobotFee: u.hasPaidRobotFee,
      })),
    ];

    // ── Recent earnings with details ──
    const recentEarnings = await prisma.referralEarning.findMany({
      where: { userId },
      include: {
        referredUser: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    const formattedEarnings = recentEarnings.map((e) => ({
      id: e.id,
      referredUser: e.referredUser.name || e.referredUser.email,
      level: e.level,
      amount: Number(e.amount),
      source: e.source,
      sourceId: e.sourceId,
      date: e.createdAt.toISOString().split("T")[0],
    }));

    // ── Commission structure from platform settings ──
    const settings = await prisma.platformSetting.findMany({
      where: {
        key: { in: ["REFERRAL_LEVEL1", "REFERRAL_LEVEL2", "REFERRAL_LEVEL3"] },
      },
    });

    const level1Rate = settings.find((s) => s.key === "REFERRAL_LEVEL1")?.value || "10";
    const level2Rate = settings.find((s) => s.key === "REFERRAL_LEVEL2")?.value || "5";
    const level3Rate = settings.find((s) => s.key === "REFERRAL_LEVEL3")?.value || "2";

    const commissionStructure = [
      { level: 1, commission: `${level1Rate}%`, description: "Direct referrals" },
      { level: 2, commission: `${level2Rate}%`, description: "Second level referrals" },
      { level: 3, commission: `${level3Rate}%`, description: "Third level referrals" },
    ];

    // ── Quick stats ──
    const allNetworkUsers = [...level1Users, ...level2Users, ...level3Users];
    const totalReferrals = allNetworkUsers.length;
    const activeReferrals = allNetworkUsers.filter((u) => u.isActive).length;
    const robotFeePaid = allNetworkUsers.filter((u) => u.hasPaidRobotFee).length;
    const totalNetworkInvested = allNetworkUsers.reduce(
      (sum, u) => sum + calcTotalInvested(u.investments), 0
    );

    const quickStats = {
      conversionRate: totalReferrals > 0 ? Math.round((activeReferrals / totalReferrals) * 100) : 0,
      avgInvestment: totalReferrals > 0 ? Math.round(totalNetworkInvested / totalReferrals) : 0,
      activeRate: totalReferrals > 0 ? Math.round((activeReferrals / totalReferrals) * 100) : 0,
      robotFeePaidRate: totalReferrals > 0 ? Math.round((robotFeePaid / totalReferrals) * 100) : 0,
    };

    return NextResponse.json({
      userReferralCode: user.referralCode,
      referralStats: {
        totalReferrals,
        totalEarnings,
        level1Referrals: level1Users.length,
        level2Referrals: level2Users.length,
        level3Referrals: level3Users.length,
        level1Earnings,
        level2Earnings,
        level3Earnings,
      },
      referralNetwork: formattedNetwork,
      referralEarnings: formattedEarnings,
      commissionStructure,
      quickStats,
    });
  } catch (error) {
    console.error("Error fetching referral data:", error);
    return NextResponse.json(
      { error: "Failed to fetch referral data" },
      { status: 500 }
    );
  }
}
