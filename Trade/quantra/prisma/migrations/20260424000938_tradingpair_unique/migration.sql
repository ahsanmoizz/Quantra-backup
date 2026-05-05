/*
  Warnings:

  - A unique constraint covering the columns `[symbol,exchange]` on the table `trading_pairs` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "trading_pairs_symbol_exchange_key" ON "trading_pairs"("symbol", "exchange");
