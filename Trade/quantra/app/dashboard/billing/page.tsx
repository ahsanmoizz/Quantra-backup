"use client";

import { useState, useEffect } from "react";
import { DollarSign, ArrowDownRight, ArrowUpRight, TrendingUp, Wallet, RefreshCw, Users, AlertCircle } from "lucide-react";
import Link from "next/link";

interface Transaction {
  id: string;
  type: "DEPOSIT" | "WITHDRAWAL" | "TRADE_PROFIT";
  amount: number;
  description: string;
  reference: string;
  status: string;
  date: string;
}

interface BillingSummary {
  totalDeposited: number;
  totalPendingDeposits: number;
  totalWithdrawn: number;
  totalPendingWithdrawals: number;
  totalTradeProfit: number;
  depositBalance: number;
  profitBalance: number;
  referralBalance: number;
  netBalance: number;
}

interface BillingData {
  summary: BillingSummary;
  transactions: Transaction[];
  counts: {
    deposits: number;
    withdrawals: number;
    trades: number;
  };
}

export default function BillingPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<BillingData | null>(null);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    fetchBillingData();
  }, []);

  const fetchBillingData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/billing");
      if (!response.ok) throw new Error("Failed to fetch billing data");
      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing data");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(amount);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "DEPOSIT": return <ArrowDownRight className="h-4 w-4 text-blue-400" />;
      case "WITHDRAWAL": return <ArrowUpRight className="h-4 w-4 text-orange-400" />;
      case "TRADE_PROFIT": return <TrendingUp className="h-4 w-4 text-green-400" />;
      case "TRANSFER": return <RefreshCw className="h-4 w-4 text-purple-400" />;
      default: return <DollarSign className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      APPROVED: "bg-success/20 text-success",
      COMPLETED: "bg-success/20 text-success",
      PENDING: "bg-yellow-500/20 text-yellow-500",
      REJECTED: "bg-error/20 text-error",
    };
    return (
      <span className={`px-2 py-1 text-xs rounded-full font-medium ${styles[status] || "bg-gray-500/20 text-gray-400"}`}>
        {status}
      </span>
    );
  };

  const filteredTransactions = data?.transactions.filter((t) => {
    if (filter === "ALL") return true;
    return t.type === filter;
  }) || [];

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
              <AlertCircle className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Billing Data</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button onClick={fetchBillingData} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { summary, counts } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Billing Details</h1>
          <p className="text-gray-400">Your complete financial overview</p>
        </div>
        <button onClick={fetchBillingData} className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      {/* Net Balance Hero */}
      <div className="glass rounded-2xl p-8 bg-gradient-to-br from-primary-500/10 to-cyan-500/10 border border-primary-500/20">
        <div className="text-sm text-gray-400 mb-2">Total Net Balance</div>
        <div className="text-4xl font-bold mb-4">{formatCurrency(summary.netBalance)}</div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-gray-400">Deposit Wallet</div>
            <div className="text-lg font-semibold text-blue-400">{formatCurrency(summary.depositBalance)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Profit Wallet</div>
            <div className="text-lg font-semibold text-green-400">{formatCurrency(summary.profitBalance)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Referral Wallet</div>
            <div className="text-lg font-semibold text-purple-400">{formatCurrency(summary.referralBalance)}</div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <ArrowDownRight className="h-5 w-5 text-blue-400" />
            </div>
            <div className="text-sm text-gray-400">Total Deposited</div>
          </div>
          <div className="text-2xl font-bold">{formatCurrency(summary.totalDeposited)}</div>
          {summary.totalPendingDeposits > 0 && (
            <div className="text-xs text-yellow-500 mt-1">{formatCurrency(summary.totalPendingDeposits)} pending</div>
          )}
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
              <ArrowUpRight className="h-5 w-5 text-orange-400" />
            </div>
            <div className="text-sm text-gray-400">Total Withdrawn</div>
          </div>
          <div className="text-2xl font-bold">{formatCurrency(summary.totalWithdrawn)}</div>
          {summary.totalPendingWithdrawals > 0 && (
            <div className="text-xs text-yellow-500 mt-1">{formatCurrency(summary.totalPendingWithdrawals)} pending</div>
          )}
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>
            <div className="text-sm text-gray-400">Trade Profit</div>
          </div>
          <div className={`text-2xl font-bold ${summary.totalTradeProfit >= 0 ? "text-success" : "text-error"}`}>
            {summary.totalTradeProfit >= 0 ? "+" : ""}{formatCurrency(summary.totalTradeProfit)}
          </div>
          <div className="text-xs text-gray-400 mt-1">{counts.trades} settled trades</div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
              <Wallet className="h-5 w-5 text-primary-400" />
            </div>
            <div className="text-sm text-gray-400">Activity</div>
          </div>
          <div className="text-2xl font-bold">{counts.deposits + counts.withdrawals + counts.trades}</div>
          <div className="text-xs text-gray-400 mt-1">{counts.deposits} deposits • {counts.withdrawals} withdrawals</div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Transaction History</h2>
          <div className="flex gap-2">
            {[
              { id: "ALL", label: "All" },
              { id: "DEPOSIT", label: "Deposits" },
              { id: "WITHDRAWAL", label: "Withdrawals" },
              { id: "TRADE_PROFIT", label: "Trade Profits" },
              { id: "TRANSFER", label: "Transfers" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filter === f.id ? "bg-primary-500 text-white" : "bg-dark-800 hover:bg-dark-700"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No Transactions</h3>
            <p className="text-gray-400">No transactions found for this filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="py-3 px-4 text-left text-sm font-medium">Type</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Description</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Reference</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Date</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Status</th>
                  <th className="py-3 px-4 text-right text-sm font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {getTypeIcon(tx.type)}
                        <span className="text-sm capitalize">{tx.type.replace("_", " ").toLowerCase()}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">{tx.description}</td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs text-gray-400 truncate max-w-[120px] block" title={tx.reference}>
                        {tx.reference}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-400">{formatDate(tx.date)}</td>
                    <td className="py-3 px-4">{getStatusBadge(tx.status)}</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-semibold ${tx.amount >= 0 ? "text-success" : "text-error"}`}>
                        {tx.amount >= 0 ? "+" : ""}{formatCurrency(Math.abs(tx.amount))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          href="/payments/deposit"
          className="glass rounded-2xl p-6 hover:border-primary-500/50 border border-transparent transition flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <ArrowDownRight className="h-6 w-6 text-blue-400" />
            </div>
            <div>
              <div className="font-semibold">Deposit Funds</div>
              <div className="text-sm text-gray-400">Add funds to your account</div>
            </div>
          </div>
          <span className="text-primary-500 text-xl">&rarr;</span>
        </Link>
        <Link
          href="/payments/withdraw"
          className="glass rounded-2xl p-6 hover:border-primary-500/50 border border-transparent transition flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-green-500/20 flex items-center justify-center">
              <ArrowUpRight className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <div className="font-semibold">Withdraw Funds</div>
              <div className="text-sm text-gray-400">Withdraw from profit or referral wallet</div>
            </div>
          </div>
          <span className="text-primary-500 text-xl">&rarr;</span>
        </Link>
      </div>
    </div>
  );
}
