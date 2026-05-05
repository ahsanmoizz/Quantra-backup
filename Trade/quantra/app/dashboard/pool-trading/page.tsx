"use client";

import { useState, useEffect } from "react";
import { TrendingUp, BarChart3, PieChart, History, DollarSign, RefreshCw, Award, Package } from "lucide-react";
import InvestmentModal from "@/app/components/InvestmentModal";

interface InvestmentPackage {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number;
  dailyRate: number;
  durationDays: number;
  robotFee: number;
}

interface InvestmentHistory {
  id: string;
  packageName: string;
  amount: number;
  profitEarned: number;
  dailyRate: number;
  durationDays: number;
  status: string;
  startDate: string;
  endDate: string;
}

interface ProfitLog {
  id: string;
  amount: number;
  rate: number;
  type: string;
  investmentId: string | null;
  packageName: string | null;
  investmentAmount: number | null;
  description: string;
  reference: string;
  date: string;
}

interface InvestmentBreakdown {
  investmentId: string;
  packageName: string;
  investedAmount: number;
  totalProfit: number;
  rewardCount: number;
  status: string;
}

interface IncomeBreakdown {
  dailyTotal: number;
  referralTotal: number;
  bonusTotal: number;
  totalProfit: number;
}

interface PoolTradingData {
  userBalance: number;
  hasPaidRobotFee: boolean;
  packages: InvestmentPackage[];
  activeInvestments: Array<{
    id: string;
    packageName: string;
    amount: number;
    dailyRate: number;
    durationDays: number;
    daysRemaining: number;
    profitEarned: number;
    startDate: string;
    endDate: string;
    status: string;
  }>;
  investmentHistory: InvestmentHistory[];
  profitLogs: ProfitLog[];
  incomeBreakdown: IncomeBreakdown;
  investmentBreakdown: InvestmentBreakdown[];
  stats: {
    totalInvested: number;
    totalProfitEarned: number;
    activeInvestmentsCount: number;
  };
}

export default function PoolTradingPage() {
  const [activeTab, setActiveTab] = useState("history");
  const [showInvestmentModal, setShowInvestmentModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [poolData, setPoolData] = useState<PoolTradingData | null>(null);

  useEffect(() => {
    fetchPoolData();
  }, []);

  const fetchPoolData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch("/api/pool-trading");
      if (!response.ok) throw new Error(`Failed to fetch pool trading data: ${response.status}`);
      const data = await response.json();
      setPoolData(data);
    } catch (err) {
      console.error("Error fetching pool trading data:", err);
      setError(err instanceof Error ? err.message : "Failed to load pool trading data");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  const getStatusLabel = (status: string) => (status === "COMPLETED" ? "WON" : status);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Pool Trading</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button onClick={fetchPoolData} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!poolData) return null;

  const { userBalance, hasPaidRobotFee, packages: investmentPackages, activeInvestments, investmentHistory, profitLogs, incomeBreakdown, investmentBreakdown, stats } = poolData;

  // Income breakdown percentages
  const total = incomeBreakdown.totalProfit || 1; // avoid division by zero
  const dailyPct = Math.round((incomeBreakdown.dailyTotal / total) * 100);
  const referralPct = Math.round((incomeBreakdown.referralTotal / total) * 100);
  const bonusPct = Math.round((incomeBreakdown.bonusTotal / total) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Pool Trading</h1>
          <p className="text-gray-400">Invest in AI-powered trading pools for daily returns</p>
        </div>
        <button onClick={fetchPoolData} className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Available Balance</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(userBalance)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-blue-500" />
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Invested</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(stats.totalInvested)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <Package className="h-6 w-6 text-primary-500" />
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Profit Earned</p>
              <p className="text-2xl font-bold mt-1 text-success">{formatCurrency(stats.totalProfitEarned)}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-green-500" />
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Investments</p>
              <p className="text-2xl font-bold mt-1">{stats.activeInvestmentsCount}</p>
            </div>
            <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-purple-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Active Investments */}
      {activeInvestments.length > 0 && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4">Active Investments</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeInvestments.map((inv) => (
              <div key={inv.id} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-semibold">{inv.packageName}</span>
                  <span className="px-2 py-1 text-xs rounded-full bg-success/20 text-success">ACTIVE</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <div className="text-gray-400">Invested</div>
                    <div className="font-semibold">{formatCurrency(inv.amount)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Profit Earned</div>
                    <div className="font-semibold text-success">{formatCurrency(inv.profitEarned)}</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Daily Rate</div>
                    <div className="font-semibold">{inv.dailyRate}%</div>
                  </div>
                  <div>
                    <div className="text-gray-400">Days Left</div>
                    <div className="font-semibold">{inv.daysRemaining}</div>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="mt-3">
                  <div className="w-full h-2 rounded-full bg-dark-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary-500 to-cyan-500"
                      style={{ width: `${Math.min(100, Math.max(0, ((inv.durationDays - inv.daysRemaining) / inv.durationDays) * 100))}%` }}
                    />
                  </div>
                  <div className="text-xs text-gray-400 mt-1 text-right">
                    {inv.durationDays - inv.daysRemaining}/{inv.durationDays} days
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="glass rounded-2xl p-6">
        <div className="flex border-b border-dark-700 mb-6 overflow-x-auto">
          {[
            { id: "history", label: "History Record", icon: History },
            { id: "income", label: "Income Breakdown", icon: PieChart },
            { id: "rewards", label: "Reward Details", icon: Award },
          ].map((tab) => (
            <button
              key={tab.id}
              className={`flex items-center gap-2 px-4 py-3 font-medium whitespace-nowrap ${activeTab === tab.id ? "text-primary-500 border-b-2 border-primary-500" : "text-gray-400 hover:text-white"}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <tab.icon className="h-5 w-5" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="min-h-[300px]">
          {/* History Record Tab */}
          {activeTab === "history" && (
            <div>
              <h3 className="text-xl font-bold mb-4">Investment History</h3>
              {investmentHistory.length === 0 ? (
                <div className="text-center py-12">
                  <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                    <History className="h-8 w-8 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">No Investment History</h3>
                  <p className="text-gray-400">Start investing to see your history here.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-dark-700">
                        <th className="py-3 px-4 text-left text-sm font-medium">S.No</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Package</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Invested</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Daily Rate</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Duration</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Profit Earned</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">ROI</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Status</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">Start</th>
                        <th className="py-3 px-4 text-left text-sm font-medium">End</th>
                      </tr>
                    </thead>
                    <tbody>
                      {investmentHistory.map((item, index) => {
                        const roi = item.amount > 0 ? ((item.profitEarned / item.amount) * 100).toFixed(1) : "0.0";
                        return (
                          <tr key={item.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                            <td className="py-3 px-4 text-sm">{index + 1}</td>
                            <td className="py-3 px-4 font-medium">{item.packageName}</td>
                            <td className="py-3 px-4">{formatCurrency(item.amount)}</td>
                            <td className="py-3 px-4">{item.dailyRate}%</td>
                            <td className="py-3 px-4">{item.durationDays} days</td>
                            <td className="py-3 px-4">
                              <span className="text-success font-semibold">{formatCurrency(item.profitEarned)}</span>
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-primary-500 font-semibold">{roi}%</span>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                                item.status === "ACTIVE" ? "bg-success/20 text-success" :
                                item.status === "COMPLETED" ? "bg-blue-500/20 text-blue-400" :
                                "bg-gray-500/20 text-gray-400"
                              }`}>
                                {getStatusLabel(item.status)}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-sm text-gray-400">{formatDate(item.startDate)}</td>
                            <td className="py-3 px-4 text-sm text-gray-400">{formatDate(item.endDate)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Income Breakdown Tab */}
          {activeTab === "income" && (
            <div>
              <h3 className="text-xl font-bold mb-6">Income Breakdown</h3>

              {incomeBreakdown.totalProfit === 0 ? (
                <div className="text-center py-12">
                  <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                    <PieChart className="h-8 w-8 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">No Income Yet</h3>
                  <p className="text-gray-400">Your income breakdown will appear here once you start earning.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Visual breakdown */}
                  <div className="flex flex-col items-center">
                    <div className="relative w-56 h-56">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        {/* Daily ring */}
                        <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(0,200,83,0.2)" strokeWidth="12" />
                        <circle cx="50" cy="50" r="42" fill="none" stroke="#00c853"
                          strokeWidth="12" strokeLinecap="round"
                          strokeDasharray={`${dailyPct * 2.64} ${264 - dailyPct * 2.64}`}
                        />
                        {/* Referral ring */}
                        <circle cx="50" cy="50" r="28" fill="none" stroke="rgba(156,39,176,0.2)" strokeWidth="10" />
                        <circle cx="50" cy="50" r="28" fill="none" stroke="#9c27b0"
                          strokeWidth="10" strokeLinecap="round"
                          strokeDasharray={`${referralPct * 1.76} ${176 - referralPct * 1.76}`}
                        />
                        {/* Bonus ring */}
                        <circle cx="50" cy="50" r="16" fill="none" stroke="rgba(255,152,0,0.2)" strokeWidth="8" />
                        <circle cx="50" cy="50" r="16" fill="none" stroke="#ff9800"
                          strokeWidth="8" strokeLinecap="round"
                          strokeDasharray={`${bonusPct * 1.0} ${100 - bonusPct * 1.0}`}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <div className="text-2xl font-bold">{formatCurrency(incomeBreakdown.totalProfit)}</div>
                          <div className="text-xs text-gray-400">Total Income</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Breakdown details */}
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-dark-800/50">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="h-3 w-3 rounded-full bg-green-500" />
                          <span className="font-medium">AI Trading Returns</span>
                        </div>
                        <span className="font-bold text-success">{formatCurrency(incomeBreakdown.dailyTotal)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-dark-700">
                        <div className="h-full rounded-full bg-green-500" style={{ width: `${dailyPct}%` }} />
                      </div>
                      <div className="text-xs text-gray-400 mt-1">{dailyPct}% of total income</div>
                    </div>

                    <div className="p-4 rounded-lg bg-dark-800/50">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="h-3 w-3 rounded-full bg-purple-500" />
                          <span className="font-medium">Referral Commission</span>
                        </div>
                        <span className="font-bold text-purple-400">{formatCurrency(incomeBreakdown.referralTotal)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-dark-700">
                        <div className="h-full rounded-full bg-purple-500" style={{ width: `${referralPct}%` }} />
                      </div>
                      <div className="text-xs text-gray-400 mt-1">{referralPct}% of total income</div>
                    </div>

                    <div className="p-4 rounded-lg bg-dark-800/50">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="h-3 w-3 rounded-full bg-orange-500" />
                          <span className="font-medium">Bonus Rewards</span>
                        </div>
                        <span className="font-bold text-orange-400">{formatCurrency(incomeBreakdown.bonusTotal)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-dark-700">
                        <div className="h-full rounded-full bg-orange-500" style={{ width: `${bonusPct}%` }} />
                      </div>
                      <div className="text-xs text-gray-400 mt-1">{bonusPct}% of total income</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Per-investment breakdown */}
              {investmentBreakdown.length > 0 && (
                <div className="mt-8">
                  <h4 className="text-lg font-bold mb-4">Per-Investment Returns</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-dark-700">
                          <th className="py-3 px-4 text-left text-sm font-medium">Package</th>
                          <th className="py-3 px-4 text-left text-sm font-medium">Invested</th>
                          <th className="py-3 px-4 text-left text-sm font-medium">Total Profit</th>
                          <th className="py-3 px-4 text-left text-sm font-medium">Rewards</th>
                          <th className="py-3 px-4 text-left text-sm font-medium">ROI</th>
                          <th className="py-3 px-4 text-left text-sm font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {investmentBreakdown.map((inv) => {
                          const roi = inv.investedAmount > 0 ? ((inv.totalProfit / inv.investedAmount) * 100).toFixed(1) : "0.0";
                          return (
                            <tr key={inv.investmentId} className="border-b border-dark-700/50 hover:bg-dark-800/50">
                              <td className="py-3 px-4 font-medium">{inv.packageName}</td>
                              <td className="py-3 px-4">{formatCurrency(inv.investedAmount)}</td>
                              <td className="py-3 px-4 text-success font-semibold">{formatCurrency(inv.totalProfit)}</td>
                              <td className="py-3 px-4">{inv.rewardCount}</td>
                              <td className="py-3 px-4 text-primary-500 font-semibold">{roi}%</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                                  inv.status === "ACTIVE" ? "bg-success/20 text-success" :
                                  inv.status === "COMPLETED" ? "bg-blue-500/20 text-blue-400" :
                                  "bg-gray-500/20 text-gray-400"
                                }`}>
                                  {getStatusLabel(inv.status)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Reward Details Tab */}
          {activeTab === "rewards" && (
            <div>
              <h3 className="text-xl font-bold mb-4">Reward Details</h3>
              {profitLogs.length === 0 ? (
                <div className="text-center py-12">
                  <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                    <Award className="h-8 w-8 text-gray-500" />
                  </div>
                  <h3 className="text-lg font-bold mb-2">No Rewards Yet</h3>
                  <p className="text-gray-400">Your AI trading rewards will appear here once generated.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {profitLogs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50 hover:bg-dark-800 transition">
                      <div className="flex items-center gap-4">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                          log.type === "DAILY" ? "bg-green-500/10" :
                          log.type === "REFERRAL" ? "bg-purple-500/10" :
                          "bg-orange-500/10"
                        }`}>
                          {log.type === "DAILY" ? <TrendingUp className="h-5 w-5 text-green-500" /> :
                           log.type === "REFERRAL" ? <BarChart3 className="h-5 w-5 text-purple-500" /> :
                           <Award className="h-5 w-5 text-orange-500" />}
                        </div>
                        <div>
                          <p className="font-medium">{log.description}</p>
                          <div className="flex items-center gap-3 text-sm text-gray-400">
                            <span>{formatDate(log.date)}</span>
                            {log.packageName && <span>• {log.packageName}</span>}
                            {log.investmentAmount && <span>• Inv: {formatCurrency(log.investmentAmount)}</span>}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-success">+{formatCurrency(log.amount)}</p>
                        <p className="text-sm text-gray-400">{log.reference}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Invest Now Button */}
      <div className="text-center">
        <button
          onClick={() => setShowInvestmentModal(true)}
          className="py-4 px-8 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition text-lg"
        >
          Invest Now
        </button>
        {investmentPackages.length > 0 && (
          <p className="text-sm text-gray-400 mt-3">
            Minimum investment: ${investmentPackages[0].minAmount} • Robot Fee: {hasPaidRobotFee ? "✅ Paid" : "$10 (one-time)"}
          </p>
        )}
      </div>

      {/* Investment Modal */}
      <InvestmentModal
        isOpen={showInvestmentModal}
        onClose={() => setShowInvestmentModal(false)}
        onSuccess={fetchPoolData}
        packages={investmentPackages}
        userBalance={userBalance}
        hasPaidRobotFee={hasPaidRobotFee}
      />
    </div>
  );
}