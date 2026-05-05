"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Wallet, TrendingUp, Users, RefreshCw, ArrowDownUp, Clock } from "lucide-react";
import toast from "react-hot-toast";

interface TransferRecord {
  id: string;
  fromWallet: string;
  toWallet: string;
  amount: number;
  createdAt: string;
}

export default function TransferPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [balances, setBalances] = useState({
    deposit: 0,
    profit: 0,
    referral: 0,
  });
  const [transferHistory, setTransferHistory] = useState<TransferRecord[]>([]);
  const [formData, setFormData] = useState({
    fromWallet: "PROFIT",
    toWallet: "DEPOSIT",
    amount: "",
  });

  useEffect(() => {
    fetchBalances();
    fetchTransferHistory();
  }, []);

  const fetchBalances = async () => {
    try {
      setBalancesLoading(true);
      const response = await fetch("/api/user/profile");
      if (!response.ok) throw new Error("Failed to fetch profile");
      const data = await response.json();
      if (data.success) {
        setBalances({
          deposit: Number(data.user.depositBalance) || 0,
          profit: Number(data.user.profitBalance) || 0,
          referral: Number(data.user.referralBalance) || 0,
        });
      }
    } catch (error) {
      console.error("Failed to fetch balances:", error);
      toast.error("Failed to load wallet balances");
    } finally {
      setBalancesLoading(false);
    }
  };

  const fetchTransferHistory = async () => {
    try {
      const response = await fetch("/api/payments/transfer");
      if (!response.ok) return;
      const data = await response.json();
      if (data.success) {
        setTransferHistory(data.transfers || []);
      }
    } catch (error) {
      console.error("Failed to fetch transfer history:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const amount = parseFloat(formData.amount);

    if (!amount || amount <= 0) {
      toast.error("Please enter a valid amount");
      setLoading(false);
      return;
    }

    const sourceBalance = formData.fromWallet === "PROFIT" ? balances.profit : balances.referral;

    if (amount > sourceBalance) {
      toast.error("Insufficient balance in source wallet");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/payments/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromWallet: formData.fromWallet,
          toWallet: formData.toWallet,
          amount,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Transfer failed");
      }

      toast.success("Transfer completed successfully!");

      // Update balances from server response
      if (data.newBalances) {
        setBalances({
          deposit: data.newBalances.depositBalance,
          profit: data.newBalances.profitBalance,
          referral: data.newBalances.referralBalance,
        });
      }

      setFormData(prev => ({ ...prev, amount: "" }));

      // Refresh history
      fetchTransferHistory();
    } catch (error: any) {
      toast.error(error.message || "Transfer failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const walletOptions = [
    { value: "PROFIT", label: "Profit Wallet", icon: TrendingUp, balance: balances.profit, color: "text-green-500", bg: "bg-green-500/10" },
    { value: "REFERRAL", label: "Referral Wallet", icon: Users, balance: balances.referral, color: "text-purple-500", bg: "bg-purple-500/10" },
  ];

  const sourceWallet = walletOptions.find(w => w.value === formData.fromWallet);
  const totalBalance = balances.deposit + balances.profit + balances.referral;

  const formatWalletLabel = (type: string) => {
    switch (type) {
      case "PROFIT": return "Profit Wallet";
      case "REFERRAL": return "Referral Wallet";
      case "DEPOSIT": return "Deposit Wallet";
      default: return type;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Transfer Funds</h1>
          <p className="text-gray-400">Transfer between your wallets instantly</p>
        </div>
        <button onClick={() => { fetchBalances(); fetchTransferHistory(); }} className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transfer Form */}
        <div className="lg:col-span-2">
          <div className="glass rounded-2xl p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* From Wallet */}
              <div>
                <label className="block text-sm font-medium mb-2">From Wallet</label>
                <div className="space-y-3">
                  {walletOptions.map((wallet) => (
                    <label
                      key={wallet.value}
                      className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition ${formData.fromWallet === wallet.value ? "bg-primary-500/10 border border-primary-500/30" : "bg-dark-800 hover:bg-dark-700"}`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="fromWallet"
                          value={wallet.value}
                          checked={formData.fromWallet === wallet.value}
                          onChange={handleChange}
                          className="h-4 w-4 text-primary-500"
                        />
                        <div className={`h-10 w-10 rounded-lg ${wallet.bg} flex items-center justify-center`}>
                          <wallet.icon className={`h-5 w-5 ${wallet.color}`} />
                        </div>
                        <div>
                          <div className="font-medium">{wallet.label}</div>
                          <div className="text-sm text-gray-400">
                            Available: {balancesLoading ? "Loading..." : `$${wallet.balance.toFixed(2)}`}
                          </div>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Arrow */}
              <div className="flex justify-center">
                <div className="h-10 w-10 rounded-full bg-dark-800 flex items-center justify-center">
                  <ArrowDownUp className="h-5 w-5 text-primary-500" />
                </div>
              </div>

              {/* To Wallet (always Deposit) */}
              <div>
                <label className="block text-sm font-medium mb-2">To Wallet</label>
                <div className="flex items-center justify-between p-4 rounded-lg bg-primary-500/10 border border-primary-500/30">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <Wallet className="h-5 w-5 text-blue-500" />
                    </div>
                    <div>
                      <div className="font-medium">Deposit Wallet</div>
                      <div className="text-sm text-gray-400">
                        Current: {balancesLoading ? "Loading..." : `$${balances.deposit.toFixed(2)}`}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-sm font-medium mb-2">Amount (USDT)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    min="0.01"
                    step="0.01"
                    max={sourceWallet?.balance || 0}
                    className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Enter amount to transfer"
                    required
                  />
                </div>
                {sourceWallet && (
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-400">Available: ${sourceWallet.balance.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, amount: sourceWallet.balance.toString() }))}
                      className="text-primary-500 hover:text-primary-400"
                    >
                      Use maximum
                    </button>
                  </div>
                )}
              </div>

              {/* Transfer Summary */}
              <div className="p-4 rounded-lg bg-dark-800/50">
                <h3 className="font-semibold mb-3">Transfer Summary</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">From</span>
                    <span className="font-medium">{sourceWallet?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">To</span>
                    <span className="font-medium">Deposit Wallet</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Amount</span>
                    <span className="font-medium">${parseFloat(formData.amount) || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Fee</span>
                    <span className="font-medium text-success">$0.00 (Free)</span>
                  </div>
                  <div className="pt-3 border-t border-dark-700">
                    <div className="flex justify-between font-semibold">
                      <span>New Source Balance</span>
                      <span className="text-primary-500">
                        ${sourceWallet ? Math.max(0, sourceWallet.balance - (parseFloat(formData.amount) || 0)).toFixed(2) : "0.00"}
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold mt-1">
                      <span>New Deposit Balance</span>
                      <span className="text-blue-400">
                        ${(balances.deposit + (parseFloat(formData.amount) || 0)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !formData.amount || parseFloat(formData.amount) <= 0 || balancesLoading}
                className="w-full py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white" />
                    Processing Transfer...
                  </>
                ) : (
                  <>
                    <ArrowRight className="h-5 w-5" />
                    Confirm Transfer
                  </>
                )}
              </button>

              {/* Info */}
              <div className="p-4 rounded-lg bg-primary-500/10 border border-primary-500/30">
                <div className="flex items-start gap-3">
                  <RefreshCw className="h-5 w-5 text-primary-500 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-primary-500">Instant Transfer</p>
                    <p className="text-gray-300 mt-1">
                      Transfers between wallets are processed instantly with no fees.
                      You can only transfer from Profit or Referral wallets to Deposit wallet.
                    </p>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Wallet Balances */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6">Wallet Balances</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Wallet className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <div className="font-medium">Deposit Wallet</div>
                    <div className="text-sm text-gray-400">For trading</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{balancesLoading ? "..." : `$${balances.deposit.toFixed(2)}`}</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <div className="font-medium">Profit Wallet</div>
                    <div className="text-sm text-gray-400">Trading profits</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{balancesLoading ? "..." : `$${balances.profit.toFixed(2)}`}</div>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <Users className="h-5 w-5 text-purple-500" />
                  </div>
                  <div>
                    <div className="font-medium">Referral Wallet</div>
                    <div className="text-sm text-gray-400">Commission earnings</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{balancesLoading ? "..." : `$${balances.referral.toFixed(2)}`}</div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-dark-700">
              <div className="flex justify-between font-bold">
                <span>Total Balance</span>
                <span className="text-primary-500">
                  {balancesLoading ? "..." : `$${totalBalance.toFixed(2)}`}
                </span>
              </div>
            </div>
          </div>

          {/* Transfer History */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4">Recent Transfers</h2>
            {transferHistory.length === 0 ? (
              <div className="text-center py-6">
                <Clock className="h-8 w-8 text-gray-500 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No transfers yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transferHistory.slice(0, 10).map((t) => (
                  <div key={t.id} className="p-3 rounded-lg bg-dark-800/50 text-sm">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium">${Number(t.amount).toFixed(2)}</span>
                      <span className="text-xs text-gray-400">{new Date(t.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="text-xs text-gray-400">
                      {formatWalletLabel(t.fromWallet)} → {formatWalletLabel(t.toWallet)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => router.push("/payments/deposit")}
                className="w-full p-4 rounded-lg bg-dark-800 hover:bg-dark-700 transition flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Wallet className="h-5 w-5 text-blue-500" />
                  </div>
                  <span>Deposit Funds</span>
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400" />
              </button>

              <button
                onClick={() => router.push("/payments/withdraw")}
                className="w-full p-4 rounded-lg bg-dark-800 hover:bg-dark-700 transition flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  </div>
                  <span>Withdraw Profits</span>
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}