# QUANTRA Platform - Build Tasks

## Phase 1: Project Setup
1. **Initialize Next.js 14 with TypeScript + Tailwind + Prisma**
2. **Set up Prisma schema + migration + seed**
3. **Configure NextAuth setup + Register/Login pages**
4. **Create Dashboard layout (Sidebar + Navbar + routing)**

## Phase 2: Core User Features
5. **Build User Dashboard page**
6. **Build Pool Trading page + Investment modal + API**
7. **Build Wallet page (all 3 wallets) + Transfer API**
8. **Build Deposit page + API**
9. **Build Withdrawal page + API**
10. **Build Trading Records page + API**
11. **Build Trading Pairs page + API**
12. **Build Referral Network page + API**
13. **Build API Binding page + API**
14. **Build Settings page + API**
15. **Build Tickets page + API**
16. **Build News/Announcements page + API**

## Phase 3: Business Logic
17. **Implement Profit Engine (profit-engine.ts + cron route)**
18. **Implement Referral commission logic**

## Phase 4: Admin Panel
19. **Build Admin layout + Admin Dashboard**
20. **Build Admin Users management**
21. **Build Admin Deposits management**
22. **Build Admin Withdrawals management**
23. **Build Admin Investments management**
24. **Build Admin Profit Distribution + Manual Run**
25. **Build Admin Packages CRUD**
26. **Build Admin Trading Pairs CRUD**
27. **Build Admin Announcements CRUD**
28. **Build Admin Platform Settings**

## Phase 5: Security & Deployment
29. **Implement Middleware (auth protection + maintenance mode)**
30. **Create Dockerfile + docker-compose.yml**
31. **Final review and UI consistency check**

## Final Checklist
- [ ] No AI/Claude/Anthropic references anywhere in codebase
- [ ] All API routes return proper error messages
- [ ] All forms have client-side + server-side validation
- [ ] Responsive on mobile (375px) and desktop (1440px)
- [ ] Admin cannot be registered — only seeded or toggled via DB
- [ ] Profit run is idempotent (running twice in same day doesn't double-credit)
- [ ] Balances never go negative — validate before every deduction
- [ ] All money amounts use Decimal type, displayed to 2 decimal places
- [ ] Session expiry handled gracefully (redirect to login)
- [ ] All tables have empty state messages
- [ ] Loading states on all async actions
- [ ] Success/error toasts on all form submissions