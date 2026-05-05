# QUANTRA — Intelligent Trading Platform

Precision. Profit. Power.

## Overview

QUANTRA is a next-generation AI-powered trading investment platform that combines automated trading strategies with a comprehensive referral network system. The platform enables users to invest in various trading packages, track real-time market data, and earn through both trading profits and referral commissions.

## Features

### User Features
- **Authentication System**: Secure registration/login with referral code validation
- **Dashboard**: Real-time overview of assets, investments, and profit history
- **Pool Trading**: Investment packages with daily profit rates
- **Trading Pairs**: Real-time market data for various cryptocurrency pairs
- **Wallet Management**: Deposit, withdrawal, and transfer between wallet types
- **Referral Network**: Multi-level commission system with network tree visualization
- **API Binding**: Secure API key management for exchange integration
- **Support Tickets**: Integrated customer support system
- **News & Announcements**: Platform updates and important notices

### Admin Features
- **User Management**: Comprehensive user administration and balance adjustment
- **Investment Management**: Monitor and manage all user investments
- **Deposit/Withdrawal Approval**: Manual approval system for financial transactions
- **Profit Distribution**: Automated daily profit calculation and distribution
- **Package Management**: CRUD operations for investment packages
- **Trading Pair Management**: Manage available trading pairs and prices
- **Announcement System**: Create and manage platform announcements
- **Platform Settings**: Configure system-wide settings and parameters

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: PostgreSQL
- **Authentication**: NextAuth.js with JWT
- **Email**: Nodemailer for transactional emails
- **Charts**: Recharts for data visualization
- **UI Components**: Lucide React icons, React Hot Toast
- **Deployment**: Docker, Docker Compose

## Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL 15+
- Docker & Docker Compose (optional)

### Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd quantra
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` with your configuration.

4. **Set up database with Docker**
   ```bash
   docker-compose up -d
   ```

5. **Run database migrations**
   ```bash
   npx prisma migrate dev
   ```

6. **Seed the database**
   ```bash
   npx tsx prisma/seed.ts
   ```

7. **Start development server**
   ```bash
   npm run dev
   ```

8. **Access the application**
   - Frontend: http://localhost:3000
   - Admin: http://localhost:3000/admin (use admin@quantra.com / Admin@123)
   - Prisma Studio: http://localhost:5555 (run `npx prisma studio`)

### Docker Deployment

1. **Build and run with Docker Compose**
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

2. **Run database migrations**
   ```bash
   docker-compose -f docker-compose.prod.yml exec app npx prisma migrate deploy
   ```

3. **Seed the database**
   ```bash
   docker-compose -f docker-compose.prod.yml exec app npx tsx prisma/seed.ts
   ```

## Project Structure

```
quantra/
├── app/                    # Next.js app router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # User dashboard
│   ├── admin/             # Admin panel
│   ├── payments/          # Payment pages
│   └── components/        # Reusable components
├── prisma/                # Database schema and migrations
├── lib/                   # Utility functions and shared logic
├── types/                 # TypeScript type definitions
├── public/                # Static assets
└── middleware.ts          # Authentication middleware
```

## Key Components

### Database Schema
The application uses Prisma ORM with PostgreSQL. Key models include:
- **User**: User accounts with balances and referral data
- **Investment**: User investments in trading packages
- **ProfitLog**: Daily profit distribution records
- **Deposit/Withdrawal**: Financial transaction records
- **TradingPair**: Available trading pairs with real-time prices
- **PlatformSetting**: System configuration key-value store

### Authentication
- JWT-based session management with NextAuth.js
- Role-based access control (user/admin)
- Referral code validation during registration
- Email verification for new accounts

### Profit Engine
- Automated daily profit calculation
- Idempotent profit distribution (prevents double-crediting)
- Referral commission calculation up to 3 levels
- Manual profit run capability for admins

### Security Features
- Password hashing with bcrypt
- API key encryption with AES-256
- Input sanitization on all forms
- Rate limiting on authentication endpoints
- Session management with secure cookies

## Environment Variables

See `.env.example` for all required environment variables. Key variables include:

- `DATABASE_URL`: PostgreSQL connection string
- `NEXTAUTH_SECRET`: NextAuth.js secret key
- `JWT_SECRET`: JWT encryption secret
- `EMAIL_*`: Nodemailer configuration
- `ENCRYPTION_KEY`: AES-256 encryption key for API keys
- `CRON_SECRET`: Secret for cron job authentication

## API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET/POST /api/auth/[...nextauth]` - NextAuth.js routes

### User Endpoints
- `GET /api/user/profile` - Get user profile
- `POST /api/user/update-password` - Update password
- `GET /api/user/investments` - Get user investments
- `GET /api/user/transactions` - Get transaction history

### Payment Endpoints
- `POST /api/payments/deposit` - Create deposit request
- `POST /api/payments/withdraw` - Create withdrawal request
- `POST /api/payments/transfer` - Transfer between wallets

### Investment Endpoints
- `POST /api/investments/create` - Create new investment
- `GET /api/investments/active` - Get active investments
- `POST /api/investments/cancel` - Cancel investment

### Admin Endpoints
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users/:id/balance` - Adjust user balance
- `POST /api/admin/deposits/:id/approve` - Approve deposit
- `POST /api/admin/withdrawals/:id/approve` - Approve withdrawal
- `POST /api/admin/profit/run` - Run profit distribution

## Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm test -- --coverage
```

## Deployment

### Vercel
1. Push code to GitHub/GitLab
2. Import project in Vercel
3. Configure environment variables
4. Deploy

### Self-Hosted
1. Build Docker image: `docker build -t quantra .`
2. Run with Docker Compose: `docker-compose -f docker-compose.prod.yml up -d`
3. Configure reverse proxy (nginx/Caddy)
4. Set up SSL certificates

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Push to the branch
5. Create a Pull Request

## License

Proprietary - All rights reserved.

## Support

For support, email: support@quantra.com
Telegram: @quantra_support
