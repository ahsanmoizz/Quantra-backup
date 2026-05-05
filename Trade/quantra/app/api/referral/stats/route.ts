import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth-options";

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

    const userId = session.user.id;

    // Get user's referral code
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Get direct referrals (level 1)
    const level1Referrals = await prisma.user.findMany({
      where: { referredBy: user.referralCode },
      select: {
        id: true,
        email: true,
        createdAt: true,
        isActive: true,
        hasPaidRobotFee: true,
      },
    });

    // Get level 2 referrals (referrals of referrals)
    const level1ReferralCodes = level1Referrals.map(r => r.id);
    const level2Referrals = await prisma.user.findMany({
      where: {
        referredBy: {
          in: level1ReferralCodes,
        },
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
        isActive: true,
        hasPaidRobotFee: true,
      },
    });

    // Get level 3 referrals
    const level2ReferralCodes = level2Referrals.map(r => r.id);
    const level3Referrals = await prisma.user.findMany({
      where: {
        referredBy: {
          in: level2ReferralCodes,
        },
      },
      select: {
        id: true,
        email: true,
        createdAt: true,
        isActive: true,
        hasPaidRobotFee: true,
      },
    });

    // Get referral earnings
    const referralEarnings = await prisma.referralEarning.findMany({
      where: { userId },
      include: {
        referredUser: {
          select: {
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    });

    // Calculate total earnings by level
    const level1Earnings = await prisma.referralEarning.aggregate({
      where: { userId, level: 1 },
      _sum: { amount: true },
    });

    const level2Earnings = await prisma.referralEarning.aggregate({
      where: { userId, level: 2 },
      _sum: { amount: true },
    });

    const level3Earnings = await prisma.referralEarning.aggregate({
      where: { userId, level: 3 },
      _sum: { amount: true },
    });

    // Get total investments from referrals
    const level1InvestmentSum = await prisma.investment.aggregate({
      where: {
        userId: {
          in: level1Referrals.map(r => r.id),
        },
        status: "ACTIVE",
      },
      _sum: { amount: true },
    });

    const level2InvestmentSum = await prisma.investment.aggregate({
      where: {
        userId: {
          in: level2Referrals.map(r => r.id),
        },
        status: "ACTIVE",
      },
      _sum: { amount: true },
    });

    const level3InvestmentSum = await prisma.investment.aggregate({
      where: {
        userId: {
          in: level3Referrals.map(r => r.id),
        },
        status: "ACTIVE",
      },
      _sum: { amount: true },
    });

    // Format response
    const formattedEarnings = referralEarnings.map(earning => ({
      id: earning.id,
      referredUser: earning.referredUser.email,
      level: earning.level,
      amount: earning.amount.toNumber(),
      source: earning.source,
      sourceId: earning.sourceId,
      date: earning.createdAt,
    }));

    const formattedLevel1Referrals = level1Referrals.map(user => ({
      id: user.id,
      email: user.email,
      joinedDate: user.createdAt,
      status: user.isActive ? "ACTIVE" : "INACTIVE",
      hasPaidRobotFee: user.hasPaidRobotFee,
    }));

    const formattedLevel2Referrals = level2Referrals.map(user => ({
      id: user.id,
      email: user.email,
      joinedDate: user.createdAt,
      status: user.isActive ? "ACTIVE" : "INACTIVE",
      hasPaidRobotFee: user.hasPaidRobotFee,
    }));

    const formattedLevel3Referrals = level3Referrals.map(user => ({
      id: user.id,
      email: user.email,
      joinedDate: user.createdAt,
      status: user.isActive ? "ACTIVE" : "INACTIVE",
      hasPaidRobotFee: user.hasPaidRobotFee,
    }));

    // Combine all referrals for network tree
    const networkTree = [
      ...formattedLevel1Referrals.map(r => ({ ...r, level: 1 })),
      ...formattedLevel2Referrals.map(r => ({ ...r, level: 2 })),
      ...formattedLevel3Referrals.map(r => ({ ...r, level: 3 })),
    ];

    return NextResponse.json({
      success: true,
      referralCode: user.referralCode,
      stats: {
        totalReferrals: level1Referrals.length + level2Referrals.length + level3Referrals.length,
        totalEarnings: (level1Earnings._sum.amount?.toNumber() || 0) +
                      (level2Earnings._sum.amount?.toNumber() || 0) +
                      (level3Earnings._sum.amount?.toNumber() || 0),
        level1Referrals: level1Referrals.length,
        level2Referrals: level2Referrals.length,
        level3Referrals: level3Referrals.length,
        level1Earnings: level1Earnings._sum.amount?.toNumber() || 0,
        level2Earnings: level2Earnings._sum.amount?.toNumber() || 0,
        level3Earnings: level3Earnings._sum.amount?.toNumber() || 0,
        level1Investment: level1InvestmentSum._sum.amount?.toNumber() || 0,
        level2Investment: level2InvestmentSum._sum.amount?.toNumber() || 0,
        level3Investment: level3InvestmentSum._sum.amount?.toNumber() || 0,
      },
      networkTree,
      recentEarnings: formattedEarnings,
    });
  } catch (error) {
    console.error("Get referral stats error:", error);
    return NextResponse.json(
      { error: "Failed to fetch referral statistics" },
      { status: 500 }
    );
  }
}
