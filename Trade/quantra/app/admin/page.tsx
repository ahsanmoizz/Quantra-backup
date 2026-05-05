"use client";

import { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Users,
  TrendingUp,
  Wallet,
  DollarSign,
  BarChart3,
  Clock,
  AlertCircle,
  RefreshCw,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Shield,
  Mail,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import toast from "react-hot-toast";

interface DashboardStats {
  overview: {
    totalUsers: number;
    activeUsers: number;
    newUsersToday: number;
    newUsersThisWeek: number;
    newUsersThisMonth: number;
    userGrowth: string;
  };
  financial: {
    totalDeposits: number;
    totalWithdrawals: number;
    pendingWithdrawals: number;
    depositGrowth: string;
    withdrawalGrowth: string;
  };
  investments: {
    totalInvestments: number;
    activeInvestments: number;
    completionRate: string;
  };
  profits: {
    totalProfitDistributed: number;
    totalReferralEarnings: number;
  };
  platformBalances: {
    totalUserBalance: number;
    totalDepositBalance: number;
    totalProfitBalance: number;
    totalReferralBalance: number;
  };
  topInvestors: Array<{
    userId: string;
    email: string;
    name: string;
    phone: string;
    country: string;
    totalInvested: number;
  }>;
  recentActivities: Array<{
    type: string;
    id: string;
    userId: string;
    userEmail: string;
    userName: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
  dateRange: {
    startDate: string | null;
    endDate: string | null;
  };
  timestamp: string;
}

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [secretCode, setSecretCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (status === "loading") return;

      try {
        if (status === "authenticated") {
          const resp = await fetch("/api/admin/check");
          setAuthorized(resp.ok);
        } else {
          setAuthorized(false);
        }
      } catch {
        setAuthorized(false);
      } finally {
        setChecking(false);
      }
    };

    run();
  }, [status]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSubmitting(true);

    try {
      const result = await signIn("credentials", {
        email,
        password,
        adminSecret: secretCode,
        redirect: false,
      });

      if (result?.error) {
        setLoginError("Invalid credentials");
        return;
      }

      const check = await fetch("/api/admin/check");
      if (check.ok) {
        router.refresh();
        router.push("/admin");
        return;
      }

      // Not an admin (or secret code not verified) => send to user panel
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error(err);
      setLoginError("Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking || status === "loading") {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-gradient-neon mb-4">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold">
              QUANTRA <span className="text-primary-500">Admin</span>
            </h1>
            <p className="text-gray-400 mt-2">Administration Panel Login</p>
          </div>

          <div className="glass rounded-2xl p-8">
            <h2 className="text-xl font-bold mb-6 text-center">Admin Login</h2>

            {loginError && (
              <div className="mb-6 p-4 rounded-lg bg-error/10 border border-error/30">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-error" />
                  <p className="text-sm text-error">{loginError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Admin Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="admin@quantra.com"
                    required
                    disabled={submitting}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="••••••••"
                    required
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-300 transition"
                    disabled={submitting}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Secret Code</label>
                <input
                  type="password"
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="Enter admin secret code"
                  required
                  disabled={submitting}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Logging in..." : "Login"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return <AdminDashboard />;
}

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<{
    startDate: string;
    endDate: string;
  }>({
    startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    fetchDashboardStats();
  }, [dateRange]);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (dateRange.startDate) params.append("startDate", dateRange.startDate);
      if (dateRange.endDate) params.append("endDate", dateRange.endDate);

      const response = await fetch(`/api/admin/dashboard/stats?${params.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch dashboard stats");
      }

      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      } else {
        toast.error(data.error || "Failed to load dashboard");
      }
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      toast.error("Failed to load dashboard statistics");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "DEPOSIT":
        return <ArrowUpRight className="h-4 w-4 text-success" />;
      case "WITHDRAWAL":
        return <ArrowDownRight className="h-4 w-4 text-error" />;
      case "INVESTMENT":
        return <TrendingUp className="h-4 w-4 text-primary-500" />;
      default:
        return <BarChart3 className="h-4 w-4 text-gray-400" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "DEPOSIT":
        return "bg-success/10 text-success";
      case "WITHDRAWAL":
        return "bg-error/10 text-error";
      case "INVESTMENT":
        return "bg-primary-500/10 text-primary-500";
      default:
        return "bg-gray-500/10 text-gray-400";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED":
      case "APPROVED":
      case "ACTIVE":
        return "bg-success/20 text-success";
      case "PENDING":
        return "bg-yellow-500/20 text-yellow-500";
      case "REJECTED":
      case "FAILED":
        return "bg-error/20 text-error";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-gray-400">Platform overview and statistics</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
            />
          </div>
          <button
            onClick={fetchDashboardStats}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Users */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-blue-500" />
            </div>
            <div className={`text-sm font-medium ${parseFloat(stats?.overview.userGrowth || "0") >= 0 ? "text-success" : "text-error"}`}>
              {stats?.overview.userGrowth}%
            </div>
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.overview.totalUsers || 0)}</h3>
          <p className="text-gray-400">Total Users</p>
          <div className="mt-4 text-sm text-gray-400">
            <div className="flex justify-between">
              <span>Active: {formatNumber(stats?.overview.activeUsers || 0)}</span>
              <span>Today: {formatNumber(stats?.overview.newUsersToday || 0)}</span>
            </div>
          </div>
        </div>

        {/* Total Deposits */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
              <ArrowUpRight className="h-6 w-6 text-green-500" />
            </div>
            <div className={`text-sm font-medium ${parseFloat(stats?.financial.depositGrowth || "0") >= 0 ? "text-success" : "text-error"}`}>
              {stats?.financial.depositGrowth}%
            </div>
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.financial.totalDeposits || 0)}</h3>
          <p className="text-gray-400">Total Deposits</p>
          <div className="mt-4 text-sm text-gray-400">
            This {dateRange.startDate ? "period" : "all time"}
          </div>
        </div>

        {/* Total Withdrawals */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <ArrowDownRight className="h-6 w-6 text-purple-500" />
            </div>
            <div className={`text-sm font-medium ${parseFloat(stats?.financial.withdrawalGrowth || "0") >= 0 ? "text-success" : "text-error"}`}>
              {stats?.financial.withdrawalGrowth}%
            </div>
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.financial.totalWithdrawals || 0)}</h3>
          <p className="text-gray-400">Total Withdrawals</p>
          <div className="mt-4 text-sm">
            <span className="text-yellow-500">
              Pending: {formatNumber(stats?.financial.pendingWithdrawals || 0)}
            </span>
          </div>
        </div>

        {/* Active Investments */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="h-12 w-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-primary-500" />
            </div>
            <div className="text-sm font-medium text-primary-500">
              {stats?.investments.completionRate}%
            </div>
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.investments.activeInvestments || 0)}</h3>
          <p className="text-gray-400">Active Investments</p>
          <div className="mt-4 text-sm text-gray-400">
            Total: {formatNumber(stats?.investments.totalInvestments || 0)}
          </div>
        </div>
      </div>

      {/* Second Row Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Profit Distributed */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-4">
            <DollarSign className="h-6 w-6 text-yellow-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.profits.totalProfitDistributed || 0)}</h3>
          <p className="text-gray-400">Profit Distributed</p>
        </div>

        {/* Referral Earnings */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-pink-500/10 flex items-center justify-center mb-4">
            <Users className="h-6 w-6 text-pink-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.profits.totalReferralEarnings || 0)}</h3>
          <p className="text-gray-400">Referral Earnings</p>
        </div>

        {/* Platform Balance */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-cyan-500/10 flex items-center justify-center mb-4">
            <Wallet className="h-6 w-6 text-cyan-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.platformBalances.totalUserBalance || 0)}</h3>
          <p className="text-gray-400">Platform Balance</p>
        </div>

        {/* Deposit Balance */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-4">
            <BarChart3 className="h-6 w-6 text-emerald-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.platformBalances.totalDepositBalance || 0)}</h3>
          <p className="text-gray-400">Deposit Balance</p>
        </div>
      </div>

      {/* Recent Activities & Top Investors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Recent Activities</h2>
            <Clock className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {stats?.recentActivities && stats.recentActivities.length > 0 ? (
              stats.recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                  <div className="flex items-center gap-3">
                    <div className={`h-8 w-8 rounded ${getActivityColor(activity.type)} flex items-center justify-center`}>
                      {getActivityIcon(activity.type)}
                    </div>
                    <div>
                      <p className="font-medium capitalize">{activity.type.toLowerCase()}</p>
                      <p className="text-sm text-gray-400">{activity.userEmail}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(activity.amount)}</p>
                    <span className={`text-xs px-2 py-1 rounded ${getStatusColor(activity.status)}`}>
                      {activity.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                  <AlertCircle className="h-8 w-8 text-gray-500" />
                </div>
                <p className="text-gray-400">No recent activities</p>
              </div>
            )}
          </div>
        </div>

        {/* Top Investors */}
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Top Investors</h2>
            <TrendingUp className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {stats?.topInvestors && stats.topInvestors.length > 0 ? (
              stats.topInvestors.map((investor, index) => (
                <div key={investor.userId} className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary-500/10 flex items-center justify-center">
                      <span className="font-bold text-primary-500">{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium">{investor.name}</p>
                      <p className="text-sm text-gray-400">{investor.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatCurrency(investor.totalInvested)}</p>
                    <p className="text-sm text-gray-400">{investor.country}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-gray-500" />
                </div>
                <p className="text-gray-400">No investment data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Platform Balances Detail */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Platform Balances</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="text-sm text-gray-400 mb-2">Total User Balance</div>
            <div className="text-2xl font-bold">{formatCurrency(stats?.platformBalances.totalUserBalance || 0)}</div>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="text-sm text-gray-400 mb-2">Deposit Balance</div>
            <div className="text-2xl font-bold">{formatCurrency(stats?.platformBalances.totalDepositBalance || 0)}</div>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="text-sm text-gray-400 mb-2">Profit Balance</div>
            <div className="text-2xl font-bold">{formatCurrency(stats?.platformBalances.totalProfitBalance || 0)}</div>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="text-sm text-gray-400 mb-2">Referral Balance</div>
            <div className="text-2xl font-bold">{formatCurrency(stats?.platformBalances.totalReferralBalance || 0)}</div>
          </div>
        </div>

        {/* Last Updated */}
        <div className="mt-6 pt-6 border-t border-dark-700 text-sm text-gray-400">
          Last updated: {stats?.timestamp ? new Date(stats.timestamp).toLocaleString() : "Never"}
          {dateRange.startDate && dateRange.endDate && (
            <span className="ml-4">
              Showing data from {new Date(dateRange.startDate).toLocaleDateString()} to {new Date(dateRange.endDate).toLocaleDateString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}