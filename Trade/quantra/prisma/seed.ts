import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin@123', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@quantra.com' },
    update: {},
    create: {
      email: 'admin@quantra.com',
      password: adminPassword,
      referralCode: 'ADMIN001',
      isActive: true,
      isAdmin: true,
      depositBalance: 0,
      profitBalance: 0,
      referralBalance: 0,
    },
  })
  console.log('Admin user created:', admin.email)

  // Create sample user
  const userPassword = await bcrypt.hash('User@123', 10)
  const user = await prisma.user.upsert({
    where: { email: 'user@quantra.com' },
    update: {},
    create: {
      email: 'user@quantra.com',
      password: userPassword,
      referralCode: 'USER001',
      referredBy: 'ADMIN001',
      isActive: true,
      depositBalance: 1000,
      profitBalance: 500,
      referralBalance: 100,
    },
  })
  console.log('Sample user created:', user.email)

  // Create investment packages
  const packages = [
    {
      name: 'Starter Pack',
      minAmount: 100,
      maxAmount: 1000,
      dailyRate: 1.5,
      durationDays: 30,
      robotFee: 10,
    },
    {
      name: 'Advanced Trader',
      minAmount: 1000,
      maxAmount: 5000,
      dailyRate: 2.0,
      durationDays: 60,
      robotFee: 10,
    },
    {
      name: 'Pro Investor',
      minAmount: 5000,
      maxAmount: 20000,
      dailyRate: 2.5,
      durationDays: 90,
      robotFee: 10,
    },
    {
      name: 'VIP Elite',
      minAmount: 20000,
      maxAmount: 100000,
      dailyRate: 3.0,
      durationDays: 120,
      robotFee: 10,
    },
  ]

  for (const pkg of packages) {
    const packageRecord = await prisma.investmentPackage.upsert({
      where: { name: pkg.name },
      update: {},
      create: pkg,
    })
    console.log(`Package created: ${packageRecord.name}`)
  }

  // Create trading pairs
  const tradingPairs = [
    { symbol: 'BTC/USDT', exchange: 'BINANCE', strategy: 'CYCLE', minInvestment: 100, currentPrice: 65000 },
    { symbol: 'ETH/USDT', exchange: 'BINANCE', strategy: 'ONE_SHOT', minInvestment: 50, currentPrice: 3500 },
    { symbol: 'BNB/USDT', exchange: 'BINANCE', strategy: 'STOP_MARGIN', minInvestment: 20, currentPrice: 600 },
    { symbol: 'SOL/USDT', exchange: 'BINANCE', strategy: 'CYCLE', minInvestment: 30, currentPrice: 150 },
    { symbol: 'XRP/USDT', exchange: 'BINANCE', strategy: 'ONE_SHOT', minInvestment: 10, currentPrice: 0.5 },
  ]

  for (const pair of tradingPairs) {
    const tradingPair = await prisma.tradingPair.upsert({
      where: { symbol_exchange_strategy: { symbol: pair.symbol, exchange: pair.exchange, strategy: pair.strategy } },
      update: {},
      create: pair,
    })
    console.log(`Trading pair created: ${tradingPair.symbol}`)
  }

  // Create platform settings
  const settings = [
    { key: 'DEPOSIT_TRC20_ADDRESS', value: 'TXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', description: 'TRC20 USDT deposit address' },
    { key: 'DEPOSIT_ERC20_ADDRESS', value: '0xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', description: 'ERC20 USDT deposit address' },
    { key: 'DEPOSIT_BEP20_ADDRESS', value: '0xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', description: 'BEP20 USDT deposit address' },
    { key: 'WITHDRAWAL_FEE_PERCENT', value: '2', description: 'Withdrawal fee percentage' },
    { key: 'MIN_WITHDRAWAL', value: '10', description: 'Minimum withdrawal amount' },
    { key: 'MAX_WITHDRAWAL', value: '10000', description: 'Maximum withdrawal amount' },
    { key: 'REFERRAL_LEVEL1', value: '5', description: 'Level 1 referral commission (%)' },
    { key: 'REFERRAL_LEVEL2', value: '3', description: 'Level 2 referral commission (%)' },
    { key: 'REFERRAL_LEVEL3', value: '1', description: 'Level 3 referral commission (%)' },
    { key: 'SUPPORT_EMAIL', value: 'support@quantra.com', description: 'Support email address' },
    { key: 'TELEGRAM_LINK', value: 'https://t.me/quantra_support', description: 'Telegram support link' },
    { key: 'MAINTENANCE_MODE', value: 'false', description: 'Maintenance mode toggle' },
  ]

  for (const setting of settings) {
    const platformSetting = await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    })
    console.log(`Setting created: ${platformSetting.key}`)
  }

  // Create sample announcement
  const announcement = await prisma.announcement.upsert({
    where: { title: 'Welcome to QUANTRA!' },
    update: {},
    create: {
      title: 'Welcome to QUANTRA!',
      content: 'Welcome to QUANTRA — Intelligent Trading Platform. Start your investment journey with us today!',
      isActive: true,
      isPinned: true,
    },
  })
  console.log('Announcement created:', announcement.title)

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error('Seeding error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })