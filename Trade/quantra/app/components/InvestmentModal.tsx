"use client";

import { useState } from "react";
import { X, DollarSign, Info, Check, Bot, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

interface InvestmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  packages: Array<{
    id: string;
    name: string;
    minAmount: number;
    maxAmount: number;
    dailyRate: number;
    durationDays: number;
    robotFee: number;
  }>;
  userBalance: number;
  hasPaidRobotFee: boolean;
}

export default function InvestmentModal({
  isOpen,
  onClose,
  onSuccess,
  packages,
  userBalance,
  hasPaidRobotFee,
}: InvestmentModalProps) {
  const [selectedPackage, setSelectedPackage] = useState(packages[0]?.id || "");
  const [amount, setAmount] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"package" | "confirm">("package");

  const selectedPackageData = packages.find(pkg => pkg.id === selectedPackage);
  const amountNum = parseFloat(amount) || 0;
  const robotFee = !hasPaidRobotFee ? 10 : 0; // Fixed $10 robot fee
  const totalDeduction = amountNum + robotFee;
  const isValidAmount = selectedPackageData &&
    amountNum >= selectedPackageData.minAmount &&
    amountNum <= selectedPackageData.maxAmount;
  const hasSufficientBalance = totalDeduction <= userBalance;

  // Expected returns calculation
  const expectedDaily = selectedPackageData ? (amountNum * selectedPackageData.dailyRate / 100) : 0;
  const expectedTotal = selectedPackageData ? (expectedDaily * selectedPackageData.durationDays) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (step === "package") {
      // Move to confirmation step
      if (!selectedPackageData) {
        toast.error("Please select an investment package");
        return;
      }
      if (!isValidAmount) {
        toast.error(`Amount must be between $${selectedPackageData.minAmount} and $${selectedPackageData.maxAmount}`);
        return;
      }
      if (!hasSufficientBalance) {
        toast.error("Insufficient balance");
        return;
      }
      setStep("confirm");
      return;
    }

    // Final submission
    setLoading(true);

    if (!agreeTerms) {
      toast.error("You must agree to the terms and conditions");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/investments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPackage,
          amount: amountNum,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Investment failed");
      }

      toast.success(
        `Investment of $${amountNum.toFixed(2)} in ${selectedPackageData?.name} created successfully!` +
        (data.robotFee > 0 ? ` Robot fee of $${data.robotFee.toFixed(2)} was charged.` : "")
      );

      // Reset state
      setStep("package");
      setAmount("");
      setAgreeTerms(false);
      onClose();

      // Refresh parent data
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      toast.error(error.message || "Investment failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep("package");
    setAmount("");
    setAgreeTerms(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="glass rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-dark-800/90 backdrop-blur-sm p-6 border-b border-dark-700">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              {step === "package" ? "Select Investment" : "Confirm Investment"}
            </h2>
            <button onClick={handleClose} className="p-2 rounded-lg hover:bg-dark-700 transition">
              <X className="h-5 w-5" />
            </button>
          </div>
          <p className="text-gray-400 mt-2">
            {step === "package" ? "Choose a package and enter your investment amount" : "Review and confirm your investment"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {step === "package" ? (
            <>
              {/* Robot Fee Alert */}
              {!hasPaidRobotFee && (
                <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <div className="flex items-start gap-3">
                    <Bot className="h-5 w-5 text-amber-500 mt-0.5" />
                    <div>
                      <p className="font-medium text-amber-500">AI Robot Fee — $10 (One-time)</p>
                      <p className="text-sm text-gray-300 mt-1">
                        A one-time $10 robot trading fee will be deducted from your deposit balance.
                        This activates our AI trading engine for your account. Only charged once.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Package Selection */}
              <div>
                <label className="block text-sm font-medium mb-3">Select Package</label>
                <div className="space-y-3">
                  {packages.map((pkg) => (
                    <label
                      key={pkg.id}
                      className={`flex items-center justify-between p-4 rounded-lg cursor-pointer transition border ${
                        selectedPackage === pkg.id
                          ? "bg-primary-500/10 border-primary-500/30"
                          : "bg-dark-800 border-dark-700 hover:border-dark-600"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="package"
                          value={pkg.id}
                          checked={selectedPackage === pkg.id}
                          onChange={(e) => setSelectedPackage(e.target.value)}
                          className="h-4 w-4 text-primary-500"
                        />
                        <div>
                          <div className="font-semibold">{pkg.name}</div>
                          <div className="text-sm text-gray-400">
                            ${pkg.minAmount.toLocaleString()} — ${pkg.maxAmount.toLocaleString()} • {pkg.durationDays} days
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-primary-500">{pkg.dailyRate}%</div>
                        <div className="text-xs text-gray-400">daily</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-sm font-medium mb-2">Investment Amount (USDT)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    min={selectedPackageData?.minAmount || 0}
                    max={selectedPackageData?.maxAmount || 100000}
                    step="0.01"
                    className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder={`Min: $${selectedPackageData?.minAmount || 0}`}
                    required
                  />
                </div>
                <div className="flex justify-between mt-2 text-sm">
                  <span className="text-gray-400">
                    Range: ${selectedPackageData?.minAmount.toLocaleString()} — ${selectedPackageData?.maxAmount.toLocaleString()}
                  </span>
                  <span className={`font-medium ${hasSufficientBalance ? "text-success" : "text-error"}`}>
                    Balance: ${userBalance.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Expected Returns */}
              {isValidAmount && selectedPackageData && (
                <div className="p-4 rounded-lg bg-success/5 border border-success/20">
                  <h4 className="font-medium text-success mb-2">Expected Returns</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-gray-400">Daily Return</div>
                      <div className="font-semibold">${expectedDaily.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-gray-400">Total ({selectedPackageData.durationDays} days)</div>
                      <div className="font-semibold text-success">${expectedTotal.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Validation errors */}
              {!isValidAmount && amount && selectedPackageData && (
                <div className="p-3 rounded-lg bg-error/10 border border-error/30">
                  <p className="text-sm text-error">
                    Amount must be between ${selectedPackageData.minAmount.toLocaleString()} and ${selectedPackageData.maxAmount.toLocaleString()}
                  </p>
                </div>
              )}
              {!hasSufficientBalance && amount && (
                <div className="p-3 rounded-lg bg-error/10 border border-error/30">
                  <p className="text-sm text-error">
                    Insufficient balance. Need ${totalDeduction.toFixed(2)} (${amountNum.toFixed(2)} + ${robotFee.toFixed(2)} fee) but have ${userBalance.toFixed(2)}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={!isValidAmount || !hasSufficientBalance}
                className="w-full py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Review
              </button>
            </>
          ) : (
            <>
              {/* Confirmation Step */}
              <div className="p-4 rounded-lg bg-dark-800/50 space-y-3">
                <h4 className="font-semibold text-lg mb-4">Investment Summary</h4>

                <div className="flex justify-between">
                  <span className="text-gray-400">Package</span>
                  <span className="font-semibold">{selectedPackageData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Investment Amount</span>
                  <span className="font-semibold">${amountNum.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Daily Rate</span>
                  <span className="font-semibold text-primary-500">{selectedPackageData?.dailyRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Duration</span>
                  <span className="font-semibold">{selectedPackageData?.durationDays} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Expected Daily Return</span>
                  <span className="font-semibold text-success">${expectedDaily.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Expected Total Return</span>
                  <span className="font-semibold text-success">${expectedTotal.toFixed(2)}</span>
                </div>

                {robotFee > 0 && (
                  <>
                    <div className="border-t border-dark-700 pt-3" />
                    <div className="flex justify-between">
                      <span className="text-gray-400">AI Robot Fee (one-time)</span>
                      <span className="font-semibold text-amber-500">${robotFee.toFixed(2)}</span>
                    </div>
                  </>
                )}

                <div className="border-t border-dark-700 pt-3">
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total Deduction</span>
                    <span className="text-primary-500">${totalDeduction.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-400">Remaining Balance</span>
                  <span className="font-semibold">${(userBalance - totalDeduction).toFixed(2)}</span>
                </div>
              </div>

              {/* Terms */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-1 h-4 w-4 text-primary-500 rounded border-dark-700 bg-dark-800 focus:ring-primary-500"
                />
                <div className="text-sm">
                  <span>I agree to the </span>
                  <a href="/terms" className="text-primary-500 hover:underline">Terms and Conditions</a>
                  <span> and understand that AI trading profits are generated and distributed by the platform.</span>
                </div>
              </label>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("package")}
                  className="flex-1 py-4 px-6 bg-dark-800 text-white font-semibold rounded-lg hover:bg-dark-700 transition"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading || !agreeTerms}
                  className="flex-1 py-4 px-6 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Check className="h-5 w-5" />
                      CONFIRM INVESTMENT
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-gray-500 text-center">
                By investing, you acknowledge that returns are managed by our AI trading system and results may vary.
              </p>
            </>
          )}
        </form>
      </div>
    </div>
  );
}