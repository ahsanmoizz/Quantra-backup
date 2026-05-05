"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  TrendingUp,
  Users,
  Wallet,
  Bell,
  Calendar,
  BarChart3,
  Clock,
  Package,
} from "lucide-react";
import Link from "next/link";

interface DashboardData {
  user: {
    id: string;
    email: string;
    name: string | null;
    phone: string | null;
    country: string | null;
    isVerified: boolean;
    isBanned: boolean;
    createdAt: string;
  };
  balances: {
    mainBalance: number;
    depositBalance: number;
    profitBalance: number;
    referralBalance: number;
  };
  stats: {
    totalAssets: number;
    totalInvested: number;
    totalProfitEarned: number;
    activeInvestments: number;
    totalReferrals: number;
    unreadNotifications: number;
  };
  investments: Array<{
    id: string;
    packageName: string;
    amount: number;
    dailyRate: number;
    duration: number;
    daysRemaining: number;
    profitEarned: number;
    startDate: string;
    endDate: string;
    status: string;
  }>;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    description: string;
    status: string;
    createdAt: string;
    reference: string;
  }>;
  profitHistory: Array<{
    date: string;
    amount: number;
    type: string;
  }>;
  announcement: {
    id: string;
    title: string;
    content: string;
    isPinned: boolean;
    date: string;
  } | null;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/dashboard/stats");
      if (!response.ok) {
        throw new Error(`Failed to fetch dashboard data: ${response.status}`);
      }

      const data = await response.json();
      setDashboardData(data);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError(err instanceof Error ? err.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
              <Bell className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Dashboard</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchDashboardData}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <Wallet className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No Dashboard Data</h3>
            <p className="text-gray-400">Unable to load dashboard data. Please try again later.</p>
          </div>
        </div>
      </div>
    );
  }

  const { stats, balances, investments, recentTransactions, profitHistory, announcement } = dashboardData;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">
              Welcome back, <span className="text-primary-500">{session?.user?.email?.split("@")[0]}</span>!
            </h1>
            <p className="text-gray-400">Here&apos;s what&apos;s happening with your account today.</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4" />
            <span>{new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Assets</p>
              <p className="text-2xl font-bold mt-2">${(stats.totalAssets || 0).toFixed(2)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-primary-500" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-success">
            <ArrowUpRight className="h-4 w-4 mr-1" />
            <span>Active</span>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Deposit Balance</p>
              <p className="text-2xl font-bold mt-2">${(balances.depositBalance || 0).toFixed(2)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <Wallet className="h-6 w-6 text-primary-500" />
            </div>
          </div>
          <Link
            href="/payments/deposit"
            className="mt-4 inline-flex items-center text-sm text-primary-500 hover:text-primary-400"
          >
            Add funds
            <ArrowUpRight className="h-4 w-4 ml-1" />
          </Link>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Profit Balance</p>
              <p className="text-2xl font-bold mt-2">${(balances.profitBalance || 0).toFixed(2)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-primary-500" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-success">
            <ArrowUpRight className="h-4 w-4 mr-1" />
            <span>Active investments: {stats.activeInvestments}</span>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Referral Balance</p>
              <p className="text-2xl font-bold mt-2">${(balances.referralBalance || 0).toFixed(2)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-primary-500" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-gray-400">Referrals: </span>
            <span className="ml-1 font-semibold">{stats.totalReferrals}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Investments */}
        <div className="lg:col-span-2">
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Active Investments</h2>
              <Link
                href="/dashboard/pool-trading"
                className="text-sm text-primary-500 hover:text-primary-400"
              >
                View all
              </Link>
            </div>
            <div className="space-y-4">
              {investments.length === 0 ? (
                <div className="text-center py-8">
                  <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                    <Package className="h-8 w-8 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">No Active Investments</h3>
                  <p className="text-gray-400 mb-4">Start investing to grow your portfolio</p>
                  <Link
                    href="/dashboard/pool-trading"
                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition inline-block"
                  >
                    Browse Investment Plans
                  </Link>
                </div>
              ) : (
                investments.map((investment) => (
                  <div
                    key={investment.id}
                    className="p-4 rounded-lg bg-dark-800/50 border border-dark-700"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="font-semibold">{investment.packageName}</div>
                        <div className="text-sm text-gray-400">
                          ${(investment.amount || 0).toFixed(2)} • {investment.dailyRate}% daily
                        </div>
                      </div>
                      <div className="text-sm text-success font-semibold">
                        ${(investment.profitEarned || 0).toFixed(2)} earned
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-gray-400">Days Remaining</div>
                        <div className="font-semibold">{investment.daysRemaining}</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Daily Profit</div>
                        <div className="font-semibold">
                          ${((investment.amount * investment.dailyRate) / 100).toFixed(2)}
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-400">Started</div>
                        <div>{new Date(investment.startDate).toLocaleDateString()}</div>
                      </div>
                      <div>
                        <div className="text-gray-400">Ends</div>
                        <div>{new Date(investment.endDate).toLocaleDateString()}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity & Announcement */}
        <div className="space-y-6">
          {/* Recent Transactions */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Recent Activity</h2>
              <Link
                href="/dashboard/trading-records"
                className="text-sm text-primary-500 hover:text-primary-400"
              >
                View all
              </Link>
            </div>
            <div className="space-y-4">
              {recentTransactions.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-gray-400">No recent transactions</p>
                </div>
              ) : (
                recentTransactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{transaction.description}</div>
                      <div className="text-sm text-gray-400">
                        {new Date(transaction.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div
                      className={`font-semibold ${
                        transaction.amount > 0 ? "text-success" : "text-error"
                      }`}
                    >
                      {transaction.amount > 0 ? "+" : ""}${Math.abs(transaction.amount).toFixed(2)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Announcement */}
          {announcement && (
            <div className="glass rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Bell className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <h3 className="font-bold">Announcement</h3>
                  <div className="text-sm text-gray-400">{announcement.date}</div>
                </div>
                {announcement.isPinned && (
                  <span className="ml-auto px-2 py-1 text-xs bg-warning/20 text-warning rounded">
                    Pinned
                  </span>
                )}
              </div>
              <div>
                <h4 className="font-semibold mb-2">{announcement.title}</h4>
                <p className="text-sm text-gray-300">{announcement.content}</p>
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="glass rounded-2xl p-6">
            <h3 className="font-bold mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/payments/deposit"
                className="p-3 rounded-lg bg-primary-500/10 hover:bg-primary-500/20 transition text-center"
              >
                <div className="h-8 w-8 rounded-lg bg-primary-500/20 flex items-center justify-center mx-auto mb-2">
                  <ArrowUpRight className="h-4 w-4 text-primary-500" />
                </div>
                <div className="text-sm font-medium">Deposit</div>
              </Link>
              <Link
                href="/payments/withdraw"
                className="p-3 rounded-lg bg-success/10 hover:bg-success/20 transition text-center"
              >
                <div className="h-8 w-8 rounded-lg bg-success/20 flex items-center justify-center mx-auto mb-2">
                  <ArrowDownRight className="h-4 w-4 text-success" />
                </div>
                <div className="text-sm font-medium">Withdraw</div>
              </Link>
              <Link
                href="/dashboard/referral"
                className="p-3 rounded-lg bg-info/10 hover:bg-info/20 transition text-center"
              >
                <div className="h-8 w-8 rounded-lg bg-info/20 flex items-center justify-center mx-auto mb-2">
                  <Users className="h-4 w-4 text-info" />
                </div>
                <div className="text-sm font-medium">Referrals</div>
              </Link>
              <Link
                href="/dashboard/settings"
                className="p-3 rounded-lg bg-warning/10 hover:bg-warning/20 transition text-center"
              >
                <div className="h-8 w-8 rounded-lg bg-warning/20 flex items-center justify-center mx-auto mb-2">
                  <BarChart3 className="h-4 w-4 text-warning" />
                </div>
                <div className="text-sm font-medium">Settings</div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}