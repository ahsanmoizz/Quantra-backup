import { prisma } from "@/lib/prisma";

interface ProfitResult {
  totalInvestmentsProcessed: number;
  totalProfitCalculated: number;
  referralCommissions: {
    level1: number;
    level2: number;
    level3: number;
  };
  completedInvestments: number;
  errors: string[];
}

const COMMISSION_RATES = [0.10, 0.05, 0.02]; // 10%, 5%, 2%

/**
 * Processes daily profit for all active investments.
 * Idempotent-safe: uses a profit log date check to prevent double-crediting.
 */
export async function processDailyProfits(): Promise<ProfitResult> {
  const results: ProfitResult = {
    totalInvestmentsProcessed: 0,
    totalProfitCalculated: 0,
    referralCommissions: { level1: 0, level2: 0, level3: 0 },
    completedInvestments: 0,
    errors: [],
  };

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const now = new Date();

  // Get all active investments that haven't ended yet
  const activeInvestments = await prisma.investment.findMany({
    where: {
      status: "ACTIVE",
      endDate: { gt: now },
    },
    include: {
      user: true,
      package: true,
    },
  });

  for (const investment of activeInvestments) {
    try {
      // Idempotency check — skip if already credited today (lastProfitAt)
      const lastDailyProfit = await prisma.profitLog.findFirst({
        where: {
          investmentId: investment.id,
          type: "DAILY",
        },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      const lastProfitAt = lastDailyProfit?.createdAt;
      if (lastProfitAt && lastProfitAt >= todayStart) continue;

      const investmentAmount = Number(investment.amount);
      const dailyRate = Number(investment.package.dailyRate) / 100;
      const dailyProfit = investmentAmount * dailyRate;

      // Batch update investment profitEarned
      await prisma.investment.update({
        where: { id: investment.id },
        data: { profitEarned: { increment: dailyProfit } },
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

      // Credit user profit balance
      await prisma.user.update({
        where: { id: investment.userId },
        data: { profitBalance: { increment: dailyProfit } },
      });

      // Distribute referral commissions
      const commissions = await distributeReferralCommissions(
        investment.user,
        investment.id,
        dailyProfit
      );
      results.referralCommissions.level1 += commissions.level1;
      results.referralCommissions.level2 += commissions.level2;
      results.referralCommissions.level3 += commissions.level3;

      // Create notification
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
      const msg = `Error processing investment ${investment.id}: ${error instanceof Error ? error.message : String(error)}`;
      console.error(msg);
      results.errors.push(msg);
    }
  }

  // Handle investments that just reached endDate
  await completeExpiredInvestments(results);

  return results;
}

/**
 * Marks investments as COMPLETED and returns principal.
 */
async function completeExpiredInvestments(results: ProfitResult): Promise<void> {
  const justCompleted = await prisma.investment.findMany({
    where: {
      status: "ACTIVE",
      endDate: { lte: new Date() },
    },
    include: { user: true, package: true },
  });

  for (const investment of justCompleted) {
    try {
      await prisma.investment.update({
        where: { id: investment.id },
        data: { status: "COMPLETED" },
      });

      await prisma.user.update({
        where: { id: investment.userId },
        data: { depositBalance: { increment: Number(investment.amount) } },
      });

      await prisma.notification.create({
        data: {
          userId: investment.userId,
          title: "Investment Completed",
          message: `Your investment in ${investment.package.name} has completed. $${Number(investment.amount).toFixed(2)} returned to deposit balance.`,
          type: "SUCCESS",
        },
      });

      results.completedInvestments++;
    } catch (error) {
      const msg = `Error completing investment ${investment.id}: ${error instanceof Error ? error.message : String(error)}`;
      console.error(msg);
      results.errors.push(msg);
    }
  }
}

/**
 * Distributes 3-level referral commissions based on the daily profit.
 */
export async function distributeReferralCommissions(
  user: { id: string; referredBy: string | null; email: string },
  investmentId: string,
  dailyProfit: number
): Promise<{ level1: number; level2: number; level3: number }> {
  let currentReferralCode = user.referredBy;

  const distributed = { level1: 0, level2: 0, level3: 0 };

  for (let level = 0; level < 3; level++) {
    if (!currentReferralCode) break;

    const referrer = await prisma.user.findUnique({
      where: { referralCode: currentReferralCode },
    });
    if (!referrer) break;

    const commissionAmount = dailyProfit * COMMISSION_RATES[level];

    await prisma.user.update({
      where: { id: referrer.id },
      data: { referralBalance: { increment: commissionAmount } },
    });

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

    await prisma.notification.create({
      data: {
        userId: referrer.id,
        title: "Referral Commission Received",
        message: `You received $${commissionAmount.toFixed(2)} commission from ${user.email}'s investment (Level ${level + 1}).`,
        type: "SUCCESS",
      },
    });

    if (level === 0) distributed.level1 = commissionAmount;
    if (level === 1) distributed.level2 = commissionAmount;
    if (level === 2) distributed.level3 = commissionAmount;

    currentReferralCode = referrer.referredBy;
  }

  return distributed;
}
