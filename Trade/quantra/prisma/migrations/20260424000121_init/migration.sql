/*
  Warnings:

  - You are about to drop the column `marketingEmails` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `priceAlerts` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `securityAlerts` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `smsNotifications` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `tradeNotifications` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "users" DROP COLUMN "marketingEmails",
DROP COLUMN "priceAlerts",
DROP COLUMN "securityAlerts",
DROP COLUMN "smsNotifications",
DROP COLUMN "tradeNotifications",
ADD COLUMN     "depositAlerts" BOOLEAN DEFAULT true,
ADD COLUMN     "newsUpdates" BOOLEAN DEFAULT true,
ADD COLUMN     "referralAlerts" BOOLEAN DEFAULT true,
ADD COLUMN     "tradingAlerts" BOOLEAN DEFAULT true,
ADD COLUMN     "withdrawalAlerts" BOOLEAN DEFAULT true;
