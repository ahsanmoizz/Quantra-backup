"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DollarSign, Wallet, AlertTriangle, Calculator, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";

export default function WithdrawPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [userBalances, setUserBalances] = useState({
    depositBalance: 0,
    profitBalance: 0,
    referralBalance: 0,
  });
  const [withdrawalHistory, setWithdrawalHistory] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    walletType: "PROFIT",
    amount: "",
    walletAddress: "",
    network: "TRC20",
  });
  const [platformSettings, setPlatformSettings] = useState({
    withdrawalFee: 2, // percentage
    minWithdrawal: 10,
    maxWithdrawal: 10000,
  });

  useEffect(() => {
    fetchUserBalances();
    fetchWithdrawalHistory();
    fetchPlatformSettings();
  }, []);

  const fetchUserBalances = async () => {
    try {
      const response = await fetch("/api/user/profile");
      if (!response.ok) {
        throw new Error("Failed to fetch user profile");
      }
      const data = await response.json();
      if (data.success) {
        setUserBalances({
          depositBalance: data.user.depositBalance || 0,
          profitBalance: data.user.profitBalance || 0,
          referralBalance: data.user.referralBalance || 0,
        });
      }
    } catch (error) {
      console.error("Failed to fetch user balances:", error);
    }
  };

  const fetchWithdrawalHistory = async () => {
    try {
      const response = await fetch("/api/payments/withdraw");
      if (!response.ok) {
        throw new Error("Failed to fetch withdrawal history");
      }
      const data = await response.json();
      if (data.success) {
        setWithdrawalHistory(data.withdrawals.map((w: any) => ({
          id: w.id,
          walletType: w.walletType,
          amount: w.amount,
          netAmount: w.netAmount,
          walletAddress: w.walletAddress,
          network: w.network,
          status: w.status,
          txHash: w.txHash,
          createdAt: new Date(w.createdAt).toLocaleDateString(),
        })));
      }
    } catch (error) {
      console.error("Failed to fetch withdrawal history:", error);
    }
  };

  const fetchPlatformSettings = async () => {
    try {
      const response = await fetch("/api/platform/settings");
      if (!response.ok) {
        throw new Error("Failed to fetch platform settings");
      }
      const data = await response.json();
      if (data.success) {
        const settings = data.settings.reduce((acc: any, setting: any) => {
          acc[setting.key] = setting.value;
          return acc;
        }, {});

        setPlatformSettings({
          withdrawalFee: parseFloat(settings.withdrawal_fee_percent || "2"),
          minWithdrawal: parseFloat(settings.min_withdrawal || "10"),
          maxWithdrawal: parseFloat(settings.max_withdrawal || "10000"),
        });
      }
    } catch (error) {
      console.error("Failed to fetch platform settings:", error);
    }
  };

  const calculateNetAmount = (amount: number) => {
    const fee = (amount * platformSettings.withdrawalFee) / 100;
    return amount - fee;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const amount = parseFloat(formData.amount);
    const selectedBalance = formData.walletType === "DEPOSIT"
      ? userBalances.depositBalance
      : formData.walletType === "PROFIT"
      ? userBalances.profitBalance
      : userBalances.referralBalance;

    // Validate amount
    if (!amount || amount < platformSettings.minWithdrawal) {
      toast.error(`Minimum withdrawal amount is $${platformSettings.minWithdrawal} USDT`);
      setLoading(false);
      return;
    }

    if (amount > platformSettings.maxWithdrawal) {
      toast.error(`Maximum withdrawal amount is $${platformSettings.maxWithdrawal} USDT`);
      setLoading(false);
      return;
    }

    if (amount > selectedBalance) {
      toast.error(`Insufficient balance in ${formData.walletType.toLowerCase()} wallet`);
      setLoading(false);
      return;
    }

    if (!formData.walletAddress.trim()) {
      toast.error("Please enter your USDT wallet address");
      setLoading(false);
      return;
    }

    if (!formData.network) {
      toast.error("Please select network");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/payments/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletType: formData.walletType,
          amount,
          walletAddress: formData.walletAddress.trim(),
          network: formData.network,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Withdrawal request failed");
      }

      toast.success("Withdrawal request submitted successfully! It will be reviewed by our team.");

      // Reset form
      setFormData({
        ...formData,
        amount: "",
        walletAddress: "",
      });

      // Refresh balances and history
      fetchUserBalances();
      fetchWithdrawalHistory();

      // Refresh page after delay
      setTimeout(() => {
        router.refresh();
      }, 1000);
    } catch (error: any) {
      toast.error(error.message || "Withdrawal request failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      PENDING: "bg-yellow-500/20 text-yellow-500",
      APPROVED: "bg-success/20 text-success",
      REJECTED: "bg-error/20 text-error",
    };
    return (
      <span className={`px-2 py-1 text-xs rounded ${styles[status as keyof typeof styles]}`}>
        {status}
      </span>
    );
  };

  const getWalletBalance = () => {
    const balance = formData.walletType === "DEPOSIT"
      ? userBalances.depositBalance
      : formData.walletType === "PROFIT"
      ? userBalances.profitBalance
      : userBalances.referralBalance;

    // Ensure it's a number
    return typeof balance === 'number' ? balance : parseFloat(balance || '0');
  };

  const netAmount = formData.amount ? calculateNetAmount(parseFloat(formData.amount)) : 0;
  const feeAmount = formData.amount ? (parseFloat(formData.amount) * platformSettings.withdrawalFee) / 100 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Withdraw USDT</h1>
        <p className="text-gray-400">Withdraw funds from your profit or referral wallet</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Wallet Selection & Form */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Withdrawal Request</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Wallet Selection */}
            <div>
              <label className="block text-sm font-medium mb-3">Select Wallet</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { type: "DEPOSIT", label: "Deposit Wallet", balance: userBalances.depositBalance },
                  { type: "PROFIT", label: "Profit Wallet", balance: userBalances.profitBalance },
                  { type: "REFERRAL", label: "Referral Wallet", balance: userBalances.referralBalance },
                ].map((wallet) => (
                  <button
                    key={wallet.type}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, walletType: wallet.type }))}
                    className={`p-4 rounded-lg text-left transition ${formData.walletType === wallet.type ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <Wallet className="h-5 w-5" />
                      <span className="font-semibold">{wallet.label}</span>
                    </div>
                    <div className="text-2xl font-bold">${((typeof wallet.balance === 'number' ? wallet.balance : parseFloat(wallet.balance || '0')) || 0).toFixed(2)}</div>
                    <div className="text-sm opacity-80 mt-1">Available balance</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <label className="block text-sm font-medium mb-2">Withdrawal Amount (USDT)</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  min={platformSettings.minWithdrawal}
                  max={platformSettings.maxWithdrawal}
                  step="0.01"
                  className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder={`Enter amount (min $${platformSettings.minWithdrawal})`}
                  required
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-sm text-gray-400">
                  Available: ${getWalletBalance().toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, amount: getWalletBalance().toString() }))}
                  className="text-sm text-primary-500 hover:text-primary-400 transition"
                >
                  Use Max
                </button>
              </div>
            </div>

            {/* Wallet Address */}
            <div>
              <label className="block text-sm font-medium mb-2">Your USDT Wallet Address</label>
              <textarea
                name="walletAddress"
                value={formData.walletAddress}
                onChange={handleChange}
                rows={3}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition font-mono text-sm"
                placeholder="Enter your USDT wallet address"
                required
              />
              <p className="mt-2 text-sm text-gray-400">
                Make sure this address supports {formData.network} network
              </p>
            </div>

            {/* Network Selection */}
            <div>
              <label className="block text-sm font-medium mb-3">Select Network</label>
              <div className="flex gap-2">
                {["TRC20", "ERC20", "BEP20"].map((network) => (
                  <button
                    key={network}
                    type="button"
                    className={`px-4 py-3 rounded-lg font-medium transition ${formData.network === network ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
                    onClick={() => setFormData(prev => ({ ...prev, network }))}
                  >
                    {network}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Select the network that matches your wallet address
              </p>
            </div>

            {/* Fee Calculation */}
            <div className="p-4 rounded-lg bg-dark-800/50">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Fee Calculation
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Withdrawal Amount:</span>
                  <span>${formData.amount || "0.00"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Platform Fee ({platformSettings.withdrawalFee}%):</span>
                  <span className="text-error">-${feeAmount.toFixed(2)}</span>
                </div>
                <div className="border-t border-dark-700 pt-2 mt-2">
                  <div className="flex justify-between font-bold">
                    <span>Net Amount Received:</span>
                    <span className="text-success">${netAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Warnings */}
            <div className="p-4 rounded-lg bg-error/10 border border-error/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-error mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-error">Important Information</p>
                  <ul className="text-gray-300 mt-1 space-y-1 list-disc pl-5">
                    <li>Withdrawals are manually processed by our team</li>
                    <li>Processing time: 1-12 hours during business hours</li>
                    <li>Double-check your wallet address before submitting</li>
                    <li>Platform fee of {platformSettings.withdrawalFee}% applies to all withdrawals</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Submitting..." : "Submit Withdrawal Request"}
            </button>
          </form>
        </div>

        {/* Withdrawal History */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Withdrawal History</h2>

          {withdrawalHistory.length === 0 ? (
            <div className="text-center py-12">
              <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                <Wallet className="h-8 w-8 text-gray-500" />
              </div>
              <h3 className="text-lg font-bold mb-2">No withdrawals yet</h3>
              <p className="text-gray-400">Your withdrawal history will appear here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {withdrawalHistory.map((withdrawal) => (
                <div key={withdrawal.id} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="font-semibold">${withdrawal.amount.toFixed(2)}</div>
                      <div className="text-sm text-gray-400 capitalize">{withdrawal.walletType.toLowerCase()} wallet</div>
                    </div>
                    {getStatusBadge(withdrawal.status)}
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-gray-400">Network</div>
                      <div className="font-mono">{withdrawal.network}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Net Amount</div>
                      <div className="font-semibold">${withdrawal.netAmount.toFixed(2)}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-gray-400">Wallet Address</div>
                      <div className="font-mono text-sm truncate" title={withdrawal.walletAddress}>
                        {withdrawal.walletAddress}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-400">Date</div>
                      <div>{withdrawal.createdAt}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">TX Hash</div>
                      <div className="font-mono text-sm truncate" title={withdrawal.txHash || "Pending"}>
                        {withdrawal.txHash || "Pending"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Stats */}
          <div className="mt-6 pt-6 border-t border-dark-700">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-dark-800/50">
                <div className="text-sm text-gray-400">Total Withdrawn</div>
                <div className="text-2xl font-bold">
                  ${withdrawalHistory.reduce((sum, w) => sum + w.amount, 0).toFixed(2)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-dark-800/50">
                <div className="text-sm text-gray-400">Pending</div>
                <div className="text-2xl font-bold">
                  {withdrawalHistory.filter(w => w.status === "PENDING").length}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-dark-800/50">
                <div className="text-sm text-gray-400">Fees Paid</div>
                <div className="text-2xl font-bold">
                  ${withdrawalHistory.reduce((sum, w) => sum + (w.amount - w.netAmount), 0).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}