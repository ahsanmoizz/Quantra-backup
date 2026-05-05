"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Wallet, TrendingUp, Users, ArrowUpRight, ArrowDownRight, RefreshCw } from "lucide-react";
import Link from "next/link";

interface WalletData {
  id: string;
  name: string;
  balance: number;
  icon: any;
  color: string;
  iconColor: string;
  actions: Array<{
    label: string;
    icon: any;
    href: string;
  }>;
}

interface InvestmentHistory {
  id: string;
  packageName: string;
  investAmount: number;
  dailyRate: number;
  profitEarned: number;
  status: string;
  startDate: string;
  endDate: string;
}

interface ReferralCommission {
  id: string;
  amount: number;
  description: string;
  date: string;
  reference: string;
}

interface WalletResponse {
  wallets: {
    deposit: {
      balance: number;
      transactions: Array<{
        id: string;
        type: string;
        amount: number;
        description: string;
        status: string;
        date: string;
        reference: string;
      }>;
    };
    profit: {
      balance: number;
      transactions: Array<{
        id: string;
        amount: number;
        description: string;
        date: string;
        reference: string;
      }>;
    };
    referral: {
      balance: number;
      commissions: ReferralCommission[];
    };
  };
  investmentHistory: InvestmentHistory[];
  totalAssets: number;
}

export default function WalletPage() {
  const { data: session } = useSession();
  const [activeWallet, setActiveWallet] = useState("deposit");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [walletData, setWalletData] = useState<WalletResponse | null>(null);

  useEffect(() => {
    fetchWalletData();
  }, []);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/wallet");
      if (!response.ok) {
        throw new Error(`Failed to fetch wallet data: ${response.status}`);
      }

      const data = await response.json();
      setWalletData(data);
    } catch (err) {
      console.error("Error fetching wallet data:", err);
      setError(err instanceof Error ? err.message : "Failed to load wallet data");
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
              <Wallet className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Wallet</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchWalletData}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!walletData) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <Wallet className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No Wallet Data</h3>
            <p className="text-gray-400">Unable to load wallet data. Please try again later.</p>
          </div>
        </div>
      </div>
    );
  }

  const { wallets, investmentHistory, totalAssets } = walletData;

  const walletList: WalletData[] = [
    {
      id: "deposit",
      name: "Deposit Wallet",
      balance: Number(wallets.deposit.balance),
      icon: Wallet,
      color: "bg-blue-500/10",
      iconColor: "text-blue-500",
      actions: [
        { label: "Deposit", icon: ArrowDownRight, href: "/payments/deposit" },
      ],
    },
    {
      id: "profit",
      name: "Profit Wallet",
      balance: Number(wallets.profit.balance),
      icon: TrendingUp,
      color: "bg-green-500/10",
      iconColor: "text-green-500",
      actions: [
        { label: "Reinvest", icon: RefreshCw, href: "/dashboard/pool-trading" },
        { label: "Transfer", icon: ArrowUpRight, href: "/payments/transfer" },
      ],
    },
    {
      id: "referral",
      name: "Referral Wallet",
      balance: Number(wallets.referral.balance),
      icon: Users,
      color: "bg-purple-500/10",
      iconColor: "text-purple-500",
      actions: [
        { label: "Transfer", icon: ArrowUpRight, href: "/payments/transfer" },
        { label: "Withdraw", icon: ArrowUpRight, href: "/payments/withdraw" },
      ],
    },
  ];

  const activeWalletData = walletList.find(w => w.id === activeWallet);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Wallet</h1>
        <p className="text-gray-400">Manage your deposit, profit, and referral balances</p>
      </div>

      {/* Wallet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {walletList.map((wallet) => (
          <div
            key={wallet.id}
            className={`glass rounded-2xl p-6 cursor-pointer transition-all ${activeWallet === wallet.id ? "ring-2 ring-primary-500" : "hover:ring-1 hover:ring-dark-700"}`}
            onClick={() => setActiveWallet(wallet.id)}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`h-12 w-12 rounded-lg ${wallet.color} flex items-center justify-center`}>
                <wallet.icon className={`h-6 w-6 ${wallet.iconColor}`} />
              </div>
              <span className={`px-3 py-1 text-xs rounded-full ${activeWallet === wallet.id ? "bg-primary-500/20 text-primary-500" : "bg-dark-700 text-gray-400"}`}>
                {activeWallet === wallet.id ? "Active" : "View"}
              </span>
            </div>

            <h3 className="text-lg font-semibold mb-2">{wallet.name}</h3>
            <p className="text-2xl font-bold">${wallet.balance.toFixed(2)}</p>

            <div className="mt-6 flex gap-2">
              {wallet.actions.map((action, index) => (
                <Link
                  key={index}
                  href={action.href}
                  className="flex-1 py-2 px-3 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center justify-center gap-2 text-sm"
                >
                  <action.icon className="h-4 w-4" />
                  {action.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Wallet Details */}
      <div className="glass rounded-2xl p-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold">
            {activeWalletData?.name} Details
          </h2>
          <p className="text-gray-400">Balance: ${activeWalletData?.balance.toFixed(2)}</p>
        </div>

        {activeWallet === "profit" && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Investment History</h3>
            {investmentHistory.length === 0 ? (
              <div className="text-center py-8">
                <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="h-8 w-8 text-gray-500" />
                </div>
                <h3 className="text-lg font-bold mb-2">No Investment History</h3>
                <p className="text-gray-400">Start investing to see your history here.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-dark-700">
                      <th className="py-3 px-4 text-left">Package Name</th>
                      <th className="py-3 px-4 text-left">Invest Amount</th>
                      <th className="py-3 px-4 text-left">Daily Rate</th>
                      <th className="py-3 px-4 text-left">Profit Earned</th>
                      <th className="py-3 px-4 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {investmentHistory.map((item) => (
                      <tr key={item.id} className="border-b border-dark-700/50">
                        <td className="py-3 px-4">{item.packageName}</td>
                        <td className="py-3 px-4">${item.investAmount.toFixed(2)}</td>
                        <td className="py-3 px-4">{item.dailyRate}%</td>
                        <td className="py-3 px-4">${item.profitEarned.toFixed(2)}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 text-xs rounded ${item.status === "active" ? "bg-success/20 text-success" : "bg-gray-500/20 text-gray-400"}`}>
                            {item.status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeWallet === "referral" && (
          <div>
            <h3 className="text-lg font-semibold mb-4">Referral Commission History</h3>
            {wallets.referral.commissions.length === 0 ? (
              <div className="text-center py-8">
                <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-gray-500" />
                </div>
                <h3 className="text-lg font-bold mb-2">No Referral Commissions</h3>
                <p className="text-gray-400">Refer friends to earn commissions.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {wallets.referral.commissions.map((commission) => (
                  <div key={commission.id} className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                    <div>
                      <p className="font-medium">{commission.description}</p>
                      <p className="text-sm text-gray-400">{new Date(commission.date).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-success">+${Number(commission.amount).toFixed(2)}</p>
                      <p className="text-sm text-gray-400">Referral: {commission.reference}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeWallet === "deposit" && (
          <div className="text-center py-12">
            <div className="h-24 w-24 rounded-full bg-primary-500/10 flex items-center justify-center mx-auto mb-6">
              <Wallet className="h-12 w-12 text-primary-500" />
            </div>
            <h3 className="text-xl font-bold mb-3">Deposit Funds</h3>
            <p className="text-gray-400 mb-6">
              Add funds to your deposit wallet to start investing in trading pools.
            </p>
            <Link
              href="/payments/deposit"
              className="py-3 px-8 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition inline-block"
            >
              Make Deposit
            </Link>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4">Total Assets Summary</h3>
          <div className="space-y-4">
            {walletList.map((wallet) => (
              <div key={wallet.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-8 w-8 rounded ${wallet.color} flex items-center justify-center`}>
                    <wallet.icon className={`h-4 w-4 ${wallet.iconColor}`} />
                  </div>
                  <span>{wallet.name}</span>
                </div>
                <span className="font-semibold">${wallet.balance.toFixed(2)}</span>
              </div>
            ))}
            <div className="pt-4 border-t border-dark-700">
              <div className="flex items-center justify-between font-bold">
                <span>Total Balance</span>
                <span className="text-primary-500">
                  ${totalAssets.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link
              href="/payments/deposit"
              className="w-full p-4 rounded-lg bg-dark-800 hover:bg-dark-700 transition flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <ArrowDownRight className="h-5 w-5 text-blue-500" />
                <span>Deposit Funds</span>
              </div>
              <span className="text-sm text-gray-400">Add to deposit wallet</span>
            </Link>
            <Link
              href="/payments/withdraw"
              className="w-full p-4 rounded-lg bg-dark-800 hover:bg-dark-700 transition flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <ArrowUpRight className="h-5 w-5 text-green-500" />
                <span>Withdraw Profits</span>
              </div>
              <span className="text-sm text-gray-400">From profit wallet</span>
            </Link>
            <Link
              href="/payments/transfer"
              className="w-full p-4 rounded-lg bg-dark-800 hover:bg-dark-700 transition flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <RefreshCw className="h-5 w-5 text-purple-500" />
                <span>Transfer Between Wallets</span>
              </div>
              <span className="text-sm text-gray-400">Internal transfer</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}