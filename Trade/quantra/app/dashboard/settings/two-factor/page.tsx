"use client";

import { useState, useEffect } from "react";
import { Shield, RefreshCw, AlertTriangle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

export default function TwoFactorPage() {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [secret, setSecret] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [manualKey, setManualKey] = useState("");
  const [showSetup, setShowSetup] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [password, setPassword] = useState("");
  const [disabling, setDisabling] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);

  useEffect(() => {
    fetchTwoFactorStatus();
  }, []);

  const fetchTwoFactorStatus = async () => {
    try {
      const response = await fetch("/api/user/two-factor");
      const data = await response.json();
      if (data.success) {
        setTwoFactorEnabled(data.twoFactorEnabled);
      }
    } catch (error) {
      console.error("Error fetching 2FA status:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSecret = async () => {
    setGenerating(true);
    try {
      const response = await fetch("/api/user/two-factor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "GENERATE" }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate secret");
      }

      setSecret(data.secret);
      setQrCodeUrl(data.qrCodeUrl);
      setManualKey(data.manualEntryKey);
      setShowSetup(true);
      toast.success("Secret generated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to generate secret");
    } finally {
      setGenerating(false);
    }
  };

  const handleEnableTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!verificationCode.trim()) {
      toast.error("Please enter the verification code from your authenticator");
      return;
    }

    if (!/^\d{6}$/.test(verificationCode)) {
      toast.error("Verification code must be 6 digits");
      return;
    }

    setVerifying(true);
    try {
      const response = await fetch("/api/user/two-factor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ENABLE",
          secret,
          token: verificationCode,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to enable 2FA");
      }

      toast.success("Two-factor authentication enabled successfully");
      setTwoFactorEnabled(true);
      setShowSetup(false);
      setVerificationCode("");
      setSecret("");
      setQrCodeUrl("");
      setManualKey("");
      fetchTwoFactorStatus();
    } catch (error: any) {
      toast.error(error.message || "Invalid verification code");
    } finally {
      setVerifying(false);
    }
  };

  const handleDisableTwoFactor = async () => {
    if (!password.trim()) {
      toast.error("Please enter your password");
      return;
    }

    setDisabling(true);
    try {
      const response = await fetch("/api/user/two-factor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DISABLE",
          password,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to disable 2FA");
      }

      toast.success("Two-factor authentication disabled successfully");
      setTwoFactorEnabled(false);
      setPassword("");
      setShowDisableConfirm(false);
      fetchTwoFactorStatus();
    } catch (error: any) {
      toast.error(error.message || "Failed to disable 2FA");
    } finally {
      setDisabling(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Two-Factor Authentication</h1>
        <p className="text-gray-400">Add an extra layer of security to your account</p>
      </div>

      {/* Current Status */}
      <div className={`glass rounded-2xl p-6 border ${twoFactorEnabled ? "border-success/50" : "border-warning/50"}`}>
        <div className="flex items-start gap-4">
          {twoFactorEnabled ? (
            <CheckCircle className="h-12 w-12 text-success mt-1" />
          ) : (
            <AlertTriangle className="h-12 w-12 text-warning mt-1" />
          )}
          <div className="flex-1">
            <h2 className="text-xl font-bold mb-2">
              {twoFactorEnabled ? "2FA Enabled" : "2FA Disabled"}
            </h2>
            <p className="text-gray-300 mb-4">
              {twoFactorEnabled
                ? "Your account is protected with two-factor authentication. You will need to enter a code from your authenticator app when logging in."
                : "Two-factor authentication is not enabled. Enable it to add an extra layer of security to your account."}
            </p>
            {twoFactorEnabled && (
              <button
                onClick={() => setShowDisableConfirm(true)}
                className="px-4 py-2 bg-error text-white rounded-lg hover:opacity-90 transition"
              >
                Disable 2FA
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Enable 2FA Setup */}
      {!twoFactorEnabled && !showSetup && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Enable Two-Factor Authentication
          </h2>
          <p className="text-gray-300 mb-6">
            Two-factor authentication adds an extra layer of security by requiring a code from an authenticator app
            when you sign in. You'll need an authenticator app like Google Authenticator, Microsoft Authenticator, or Authy.
          </p>
          <button
            onClick={handleGenerateSecret}
            disabled={generating}
            className="px-6 py-3 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            {generating ? "Generating..." : "Start Setup"}
          </button>
        </div>
      )}

      {/* Setup Form */}
      {!twoFactorEnabled && showSetup && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Set Up Two-Factor Authentication</h2>

          <div className="space-y-6">
            {/* Step 1: Scan QR Code */}
            <div>
              <h3 className="text-lg font-bold mb-4">Step 1: Scan QR Code</h3>
              <p className="text-gray-300 mb-4">
                Use your authenticator app to scan this QR code:
              </p>
              <div className="bg-white p-4 rounded-lg inline-block mb-4">
                {qrCodeUrl && (
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrCodeUrl)}`}
                    alt="2FA QR Code"
                    width={200}
                    height={200}
                  />
                )}
              </div>

              {/* Step 2: Manual Entry */}
              <h3 className="text-lg font-bold mb-4 mt-6">Step 2: Or Enter Manually</h3>
              <p className="text-gray-300 mb-2 text-sm">If you can't scan the QR code, enter this key manually:</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualKey}
                  readOnly
                  className="flex-1 px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg font-mono text-sm"
                />
                <button
                  onClick={() => copyToClipboard(manualKey)}
                  className="px-4 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
                >
                  Copy
                </button>
              </div>
            </div>

            {/* Step 3: Verify Code */}
            <form onSubmit={handleEnableTwoFactor} className="space-y-4">
              <h3 className="text-lg font-bold">Step 3: Verify Code</h3>
              <p className="text-gray-300 text-sm">
                Enter the 6-digit code from your authenticator app:
              </p>
              <div>
                <input
                  type="text"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg text-center text-2xl tracking-widest focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="submit"
                  disabled={verifying || verificationCode.length !== 6}
                  className="w-full py-3 px-4 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
                >
                  {verifying ? "Verifying..." : "Verify and Enable"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSetup(false);
                    setSecret("");
                    setQrCodeUrl("");
                    setManualKey("");
                    setVerificationCode("");
                  }}
                  className="w-full py-3 px-4 bg-dark-800 text-white font-semibold rounded-lg hover:bg-dark-700 transition"
                >
                  Cancel
                </button>
              </div>
            </form>

            {/* Warning */}
            <div className="p-4 rounded-lg bg-warning/10 border border-warning/30">
              <p className="text-sm text-gray-300">
                Save your recovery codes in a safe place. You'll need them if you lose access to your authenticator app.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Disable Confirmation */}
      {showDisableConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl max-w-md w-full p-6 space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-2">Disable Two-Factor Authentication?</h2>
              <p className="text-gray-400">
                This will make your account less secure. You'll no longer need a code from your authenticator app to sign in.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Enter your password to confirm:
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDisableConfirm(false);
                  setPassword("");
                }}
                className="flex-1 py-3 px-4 bg-dark-800 text-white font-semibold rounded-lg hover:bg-dark-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDisableTwoFactor}
                disabled={disabling || !password.trim()}
                className="flex-1 py-3 px-4 bg-error text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                {disabling ? "Disabling..." : "Disable"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
