import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// This endpoint should be called by a cron job (e.g., every 24 hours)
// It calculates daily profits for all active investments and distributes referral commissions
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (optional security measure)
    const { searchParams } = new URL(request.url);
    const secret = searchParams.get("secret");

    // You can add a cron secret check here for security
    // if (secret !== process.env.CRON_SECRET) {
    //   return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    // }

    console.log("Starting profit calculation cron job...");

    // Get all active investments that haven't ended yet
    const activeInvestments = await prisma.investment.findMany({
      where: {
        status: "ACTIVE",
        endDate: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
        package: true,
      },
    });

    console.log(`Found ${activeInvestments.length} active investments to process`);

    const results = {
      totalInvestmentsProcessed: 0,
      totalProfitCalculated: 0,
      referralCommissions: {
        level1: 0,
        level2: 0,
        level3: 0,
      },
      completedInvestments: 0,
      errors: [] as string[],
    };

    // Process each active investment
    for (const investment of activeInvestments) {
      try {
        const investmentAmount = Number(investment.amount);
        const dailyRate = Number(investment.package.dailyRate) / 100; // Convert percentage to decimal
        const dailyProfit = investmentAmount * dailyRate;

        // Update investment profitEarned
        await prisma.investment.update({
          where: { id: investment.id },
          data: {
            profitEarned: {
              increment: dailyProfit,
            },
          },
        });

        // Create profit log
        await prisma.profitLog.create({
          data: {
            userId: investment.userId,
            investmentId: investment.id,
            amount: dailyProfit,
            rate: Number(investment.package.dailyRate),
            type: "DAILY",
          },
        });

        // Update user profit balance
        await prisma.user.update({
          where: { id: investment.userId },
          data: {
            profitBalance: {
              increment: dailyProfit,
            },
          },
        });

        // Calculate referral commissions (3 levels)
        await distributeReferralCommissions(
          investment.user,
          investment.id,
          dailyProfit
        );

        // Create notification for daily profit
        await prisma.notification.create({
          data: {
            userId: investment.userId,
            title: "Daily Profit Added",
            message: `$${dailyProfit.toFixed(2)} profit added to your ${investment.package.name} investment.`,
            type: "INFO",
          },
        });

        results.totalInvestmentsProcessed++;
        results.totalProfitCalculated += dailyProfit;
      } catch (error) {
        const errorMsg = `Error processing investment ${investment.id}: ${error instanceof Error ? error.message : String(error)}`;
        console.error(errorMsg);
        results.errors.push(errorMsg);
      }
    }

    // Handle completed investments (endDate has passed but status still ACTIVE)
    const justCompleted = await prisma.investment.findMany({
      where: {
        status: "ACTIVE",
        endDate: {
          lte: new Date(),
        },
      },
      include: {
        user: true,
        package: true,
      },
    });

    for (const investment of justCompleted) {
      try {
        // Mark as completed
        await prisma.investment.update({
          where: { id: investment.id },
          data: {
            status: "COMPLETED",
          },
        });

        // Return principal to deposit balance
        await prisma.user.update({
          where: { id: investment.userId },
          data: {
            depositBalance: {
              increment: Number(investment.amount),
            },
          },
        });

        // Create notification for investment completion
        await prisma.notification.create({
          data: {
            userId: investment.userId,
            title: "Investment Completed",
            message: `Your investment in ${investment.package.name} has completed. Principal amount of $${Number(investment.amount).toFixed(2)} has been returned to your deposit balance.`,
            type: "SUCCESS",
          },
        });

        results.completedInvestments++;
      } catch (error) {
        const errorMsg = `Error completing investment ${investment.id}: ${error instanceof Error ? error.message : String(error)}`;
        console.error(errorMsg);
        results.errors.push(errorMsg);
      }
    }

    console.log("Profit calculation cron job completed:", results);

    return NextResponse.json({
      success: true,
      message: "Profit calculation completed successfully",
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Profit calculation cron job error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to calculate profits",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

// Helper function to distribute referral commissions through 3 levels
// referredBy on User is a String (referral code), so we look up users by referralCode
async function distributeReferralCommissions(
  user: { id: string; referredBy: string | null; email: string },
  investmentId: string,
  dailyProfit: number
) {
  const commissionRates = [0.10, 0.05, 0.02]; // 10%, 5%, 2%
  let currentReferralCode = user.referredBy;
  const commissionsDistributed = { level1: 0, level2: 0, level3: 0 };

  for (let level = 0; level < 3; level++) {
    if (!currentReferralCode) break;

    // Find the referrer by their referral code
    const referrer = await prisma.user.findUnique({
      where: { referralCode: currentReferralCode },
    });

    if (!referrer) break;

    const commissionRate = commissionRates[level];
    const commissionAmount = dailyProfit * commissionRate;

    // Update referrer's referral balance
    await prisma.user.update({
      where: { id: referrer.id },
      data: {
        referralBalance: {
          increment: commissionAmount,
        },
      },
    });

    // Create referral earning record
    await prisma.referralEarning.create({
      data: {
        userId: referrer.id,
        referredUserId: user.id,
        level: level + 1,
        amount: commissionAmount,
        source: "PROFIT",
        sourceId: investmentId,
      },
    });

    // Create notification for referrer
    await prisma.notification.create({
      data: {
        userId: referrer.id,
        title: "Referral Commission Received",
        message: `You received $${commissionAmount.toFixed(2)} commission from ${user.email}'s investment (Level ${level + 1}).`,
        type: "SUCCESS",
      },
    });

    // Track commission distribution
    if (level === 0) commissionsDistributed.level1 = commissionAmount;
    if (level === 1) commissionsDistributed.level2 = commissionAmount;
    if (level === 2) commissionsDistributed.level3 = commissionAmount;

    // Move to next level referrer
    currentReferralCode = referrer.referredBy;
  }

  return commissionsDistributed;
}

