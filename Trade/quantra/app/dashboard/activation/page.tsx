"use client";

import { useState, useEffect } from "react";
import { UserCheck, Key, Shield, CheckCircle, AlertTriangle, RefreshCw, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";

interface ActivationStatus {
  isActivated: boolean;
  activationCode: string | null;
  activatedAt: string | null;
  robotFeePaid: boolean;
  robotFeeAmount: number;
}

export default function ActivationPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activationData, setActivationData] = useState<ActivationStatus | null>(null);
  const [activationCode, setActivationCode] = useState("");
  const [activating, setActivating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchActivationStatus();
  }, []);

  const fetchActivationStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/activation");
      if (!response.ok) throw new Error(`Failed to fetch activation status: ${response.status}`);
      const data = await response.json();
      setActivationData(data);
    } catch (err) {
      console.error("Error fetching activation status:", err);
      setError(err instanceof Error ? err.message : "Failed to load activation status");
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!activationCode.trim()) {
      toast.error("Please enter an activation code");
      return;
    }
    setActivating(true);
    try {
      const response = await fetch("/api/activation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: activationCode.trim() }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Activation failed");
      }
      toast.success("Account activated successfully!");
      await fetchActivationStatus();
      setActivationCode("");
    } catch (err) {
      console.error("Activation error:", err);
      toast.error(err instanceof Error ? err.message : "Activation failed");
    } finally {
      setActivating(false);
    }
  };

  const handlePayRobotFee = async () => {
    toast.loading("Processing robot fee payment...", { id: "robot-fee" });
    try {
      const response = await fetch("/api/activation/robot-fee", {
        method: "POST",
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Payment failed");
      }
      toast.success("Robot fee paid successfully!", { id: "robot-fee" });
      await fetchActivationStatus();
    } catch (err) {
      console.error("Robot fee payment error:", err);
      toast.error(err instanceof Error ? err.message : "Payment failed", { id: "robot-fee" });
    }
  };

  const copyActivationCode = () => {
    if (!activationData?.activationCode) return;
    navigator.clipboard.writeText(activationData.activationCode);
    setCopied(true);
    toast.success("Activation code copied!");
    setTimeout(() => setCopied(false), 2000);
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
              <UserCheck className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Activation Status</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchActivationStatus}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isActivated = activationData?.isActivated ?? false;
  const hasPaidRobotFee = activationData?.robotFeePaid ?? false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Account Activation</h1>
        <p className="text-gray-400">Activate your account and pay robot fee to start trading</p>
      </div>

      {/* Status Card */}
      <div className={`glass rounded-2xl p-8 ${isActivated ? "border-success/30" : "border-primary-500/30"}`}>
        <div className="flex flex-col items-center text-center">
          <div className={`h-20 w-20 rounded-full flex items-center justify-center mb-6 ${
            isActivated ? "bg-success/20" : "bg-primary-500/20"
          }`}>
            {isActivated ? (
              <CheckCircle className="h-10 w-10 text-success" />
            ) : (
              <Shield className="h-10 w-10 text-primary-500" />
            )}
          </div>
          <h2 className="text-2xl font-bold mb-2">
            {isActivated ? "Account Activated" : "Not Yet Activated"}
          </h2>
          <p className="text-gray-400 max-w-md mb-6">
            {isActivated
              ? `Your account was activated on ${activationData?.activatedAt || "N/A"}. You now have full access to all trading features.`
              : "Activate your account using your activation code to unlock all trading features and start investing."}
          </p>

          {isActivated && activationData?.activationCode && (
            <div className="flex items-center gap-2 mb-4">
              <span className="text-sm text-gray-400">Code:</span>
              <code className="px-3 py-1 bg-dark-800 rounded text-primary-500 font-mono">{activationData.activationCode}</code>
              <button
                onClick={copyActivationCode}
                className="p-1.5 text-gray-400 hover:text-primary-500 transition"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Activation & Robot Fee */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activation Code Entry */}
        {!isActivated && (
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Key className="h-5 w-5 text-primary-500" />
              Enter Activation Code
            </h2>
            <p className="text-gray-400 text-sm mb-6">
              Enter the activation code you received to activate your account.
            </p>
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Enter activation code..."
                value={activationCode}
                onChange={(e) => setActivationCode(e.target.value)}
                className="flex-1 bg-dark-800 border border-dark-700 rounded-lg px-4 py-3 focus:border-primary-500 focus:outline-none font-mono"
              />
              <button
                onClick={handleActivate}
                disabled={activating}
                className="px-6 py-3 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 flex items-center gap-2"
              >
                {activating ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Activating...
                  </>
                ) : (
                  "Activate"
                )}
              </button>
            </div>
          </div>
        )}

        {/* Robot Fee */}
        <div className={`glass rounded-2xl p-6 ${!isActivated ? "lg:col-start-2" : "lg:col-span-2"}`}>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary-500" />
            Robot Fee
          </h2>
          <p className="text-gray-400 text-sm mb-6">
            {hasPaidRobotFee
              ? "You have paid the robot fee. Your trading bot is active and running."
              : "Pay the one-time robot fee to enable automated trading on your account."}
          </p>

          <div className="p-4 rounded-lg bg-dark-800/50 border border-dark-700 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Robot Fee Amount</span>
              <span className="text-2xl font-bold text-primary-500">
                ${activationData?.robotFeeAmount?.toFixed(2) || "0.00"}
              </span>
            </div>
          </div>

          {!hasPaidRobotFee && (
            <button
              onClick={handlePayRobotFee}
              className="w-full py-3 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
            >
              <Shield className="h-5 w-5" />
              Pay Robot Fee
            </button>
          )}

          {hasPaidRobotFee && (
            <div className="p-4 rounded-lg bg-success/10 border border-success/30 flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-success shrink-0" />
              <div>
                <p className="font-medium text-success">Robot Fee Paid</p>
                <p className="text-sm text-gray-400">Your trading bot is fully operational.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Info Section */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-4">What Happens After Activation?</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="h-10 w-10 rounded-full bg-success/20 flex items-center justify-center mb-3">
              <UserCheck className="h-5 w-5 text-success" />
            </div>
            <h3 className="font-semibold mb-2">Full Access</h3>
            <p className="text-sm text-gray-400">Unlock all trading features and investment packages.</p>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center mb-3">
              <Shield className="h-5 w-5 text-primary-500" />
            </div>
            <h3 className="font-semibold mb-2">Robot Trading</h3>
            <p className="text-sm text-gray-400">Enable AI-powered automated trading with robot fee payment.</p>
          </div>
          <div className="p-4 rounded-lg bg-dark-800/50">
            <div className="h-10 w-10 rounded-full bg-yellow-500/20 flex items-center justify-center mb-3">
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
            </div>
            <h3 className="font-semibold mb-2">Daily Profits</h3>
            <p className="text-sm text-gray-400">Start earning daily returns on your investments.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
