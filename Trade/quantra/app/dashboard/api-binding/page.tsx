"use client";

import { useState, useEffect } from "react";
import { Key, Shield, CheckCircle, AlertTriangle, Copy, Eye, EyeOff, RefreshCw, Lock } from "lucide-react";
import toast from "react-hot-toast";

export default function ApiBindingPage() {
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showApiSecret, setShowApiSecret] = useState(false);
  const [apiStatus, setApiStatus] = useState<{
    isConnected: boolean;
    lastValidated: string | null;
    permissions: string[];
    balance: number;
    exchange: string;
  }>({
    isConnected: false,
    lastValidated: null,
    permissions: [],
    balance: 0,
    exchange: "Binance",
  });
  const [formData, setFormData] = useState({
    exchange: "BINANCE",
    apiKey: "",
    apiSecret: "",
    passphrase: "",
  });

  useEffect(() => {
    fetchApiStatus();
  }, []);

  const fetchApiStatus = async () => {
    try {
      setPageLoading(true);
      setPageError(null);
      const response = await fetch("/api/user/api-keys");
      const data = await response.json();

      if (data.success && data.apiKeys.length > 0) {
        const activeApiKey = data.apiKeys.find((key: any) => key.isActive);

        if (activeApiKey) {
          setApiStatus({
            isConnected: true,
            lastValidated: activeApiKey.lastValidated
              ? new Date(activeApiKey.lastValidated).toLocaleString()
              : null,
            permissions: activeApiKey.permissions || [],
            balance: activeApiKey.balance || 0,
            exchange: activeApiKey.exchange,
          });

          // Set form data with placeholder for encrypted keys
          setFormData({
            exchange: activeApiKey.exchange,
            apiKey: "encrypted_**********",
            apiSecret: "encrypted_**********",
            passphrase: "",
          });
        } else {
          // No active API key
          setApiStatus({
            isConnected: false,
            lastValidated: null,
            permissions: [],
            balance: 0,
            exchange: "Binance",
          });
        }
      } else {
        // No API keys found
        setApiStatus({
          isConnected: false,
          lastValidated: null,
          permissions: [],
          balance: 0,
          exchange: "Binance",
        });
      }
    } catch (error) {
      console.error("Failed to fetch API status:", error);
      setPageError("Failed to load API connection status. Please try again.");
      setApiStatus({
        isConnected: false,
        lastValidated: null,
        permissions: [],
        balance: 0,
        exchange: "Binance",
      });
    } finally {
      setPageLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Validate inputs
    if (!formData.exchange) {
      toast.error("Please select an exchange");
      setLoading(false);
      return;
    }

    if (!formData.apiKey.trim()) {
      toast.error("API Key is required");
      setLoading(false);
      return;
    }

    if (!formData.apiSecret.trim()) {
      toast.error("API Secret is required");
      setLoading(false);
      return;
    }

    // For Binance Futures, passphrase is not required
    // For other exchanges like OKX, it might be required
    if (formData.exchange === "OKX" && !formData.passphrase.trim()) {
      toast.error("Passphrase is required for OKX");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/user/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exchange: formData.exchange,
          apiKey: formData.apiKey.trim(),
          apiSecret: formData.apiSecret.trim(),
          passphrase: formData.passphrase.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save API keys");
      }

      toast.success("API keys saved and encrypted successfully!");

      // Refresh API status
      fetchApiStatus();

      // Clear sensitive fields
      setFormData(prev => ({
        ...prev,
        apiKey: "encrypted_**********",
        apiSecret: "encrypted_**********",
        passphrase: "",
      }));
    } catch (error: any) {
      toast.error(error.message || "Failed to save API keys. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = async () => {
    setValidating(true);
    try {
      const response = await fetch("/api/user/api-keys/validate", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "API validation failed");
      }

      toast.success("API keys validated successfully!");
      fetchApiStatus();
    } catch (error: any) {
      toast.error(error.message || "API validation failed. Please check your keys.");
    } finally {
      setValidating(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm("Are you sure you want to disconnect your API? This will stop all automated trading.")) {
      return;
    }

    try {
      const response = await fetch("/api/user/api-keys", {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to disconnect API");
      }

      toast.success("API disconnected successfully!");
      fetchApiStatus(); // Refresh status
      setFormData({
        exchange: "BINANCE",
        apiKey: "",
        apiSecret: "",
        passphrase: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Failed to disconnect API. Please try again.");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const copyToClipboard = (text: string, label: string) => {
    if (text && !text.includes("**********")) {
      navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard!`);
    }
  };

  const exchanges = [
    { value: "BINANCE", label: "Binance", description: "Spot & Futures trading" },
    { value: "BINANCE_FUTURES", label: "Binance Futures", description: "Futures trading only" },
    { value: "OKX", label: "OKX", description: "Spot & Futures trading" },
    { value: "BYBIT", label: "Bybit", description: "Spot & Derivatives" },
  ];

  const requiredPermissions = [
    "Enable Reading",
    "Enable Spot & Margin Trading",
    "Enable Futures Trading (if applicable)",
    "Disable Withdrawals (RECOMMENDED)",
  ];

  if (pageLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading API connection...</p>
        </div>
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="h-16 w-16 rounded-full bg-error/20 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-error" />
          </div>
          <h3 className="text-xl font-bold mb-2">Error Loading API Status</h3>
          <p className="text-gray-400 mb-4">{pageError}</p>
          <button
            onClick={fetchApiStatus}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">API Binding</h1>
        <p className="text-gray-400">Connect your exchange API keys for automated trading</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* API Status & Instructions */}
        <div className="space-y-6">
          {/* API Status Card */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Key className="h-5 w-5" />
              API Connection Status
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Status</span>
                <div className="flex items-center gap-2">
                  <div className={`h-2 w-2 rounded-full ${apiStatus.isConnected ? "bg-success" : "bg-error"}`}></div>
                  <span className={`font-semibold ${apiStatus.isConnected ? "text-success" : "text-error"}`}>
                    {apiStatus.isConnected ? "Connected" : "Not Connected"}
                  </span>
                </div>
              </div>

              {apiStatus.isConnected && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Exchange</span>
                    <span className="font-semibold">{apiStatus.exchange}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Last Validated</span>
                    <span>{apiStatus.lastValidated || "Never"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Account Balance</span>
                    <span className="font-semibold">${apiStatus.balance.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block mb-2">Permissions</span>
                    <div className="flex flex-wrap gap-2">
                      {apiStatus.permissions.map((perm) => (
                        <span key={perm} className="px-2 py-1 bg-dark-800 rounded text-sm">
                          {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4 border-t border-dark-700">
                {apiStatus.isConnected ? (
                  <>
                    <button
                      onClick={handleValidate}
                      disabled={validating}
                      className="flex-1 py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {validating ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle className="h-4 w-4" />
                      )}
                      {validating ? "Validating..." : "Validate API"}
                    </button>
                    <button
                      onClick={handleDisconnect}
                      className="flex-1 py-3 px-4 bg-error/20 text-error rounded-lg hover:bg-error/30 transition flex items-center justify-center gap-2"
                    >
                      Disconnect
                    </button>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <Key className="h-12 w-12 text-gray-500 mx-auto mb-3" />
                    <h3 className="font-bold mb-2">No API Connected</h3>
                    <p className="text-gray-400 text-sm">Connect your exchange API to enable automated trading</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Security Instructions */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Security Instructions
            </h2>

            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-success/10 border border-success/30">
                <div className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-success mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-success">Best Practices</p>
                    <ul className="text-gray-300 mt-1 space-y-1 list-disc pl-5">
                      <li>Create a new API key specifically for QUANTRA</li>
                      <li>Use IP whitelisting if available</li>
                      <li>Set reasonable withdrawal limits or disable withdrawals</li>
                      <li>Regularly rotate your API keys</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-error/10 border border-error/30">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-error mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-error">Important Warnings</p>
                    <ul className="text-gray-300 mt-1 space-y-1 list-disc pl-5">
                      <li>Never share your API keys with anyone</li>
                      <li>QUANTRA staff will never ask for your API keys</li>
                      <li>Monitor your account regularly for suspicious activity</li>
                      <li>Disconnect API immediately if you suspect compromise</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3">Required API Permissions</h3>
                <ul className="space-y-2">
                  {requiredPermissions.map((perm, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="h-5 w-5 rounded-full bg-dark-800 flex items-center justify-center mt-0.5 flex-shrink-0">
                        <span className="text-xs">{index + 1}</span>
                      </div>
                      <span className="text-sm">{perm}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* API Key Form */}
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-6">Connect Exchange API</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Exchange Selection */}
            <div>
              <label className="block text-sm font-medium mb-2">Select Exchange</label>
              <select
                name="exchange"
                value={formData.exchange}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                required
              >
                {exchanges.map((exchange) => (
                  <option key={exchange.value} value={exchange.value}>
                    {exchange.label} - {exchange.description}
                  </option>
                ))}
              </select>
            </div>

            {/* API Key */}
            <div>
              <label className="block text-sm font-medium mb-2">API Key</label>
              <div className="relative">
                <input
                  type={showApiKey ? "text" : "password"}
                  name="apiKey"
                  value={formData.apiKey}
                  onChange={handleChange}
                  className="w-full pl-4 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition font-mono text-sm"
                  placeholder="Enter your API Key"
                  required={!formData.apiKey.includes("**********")}
                  readOnly={formData.apiKey.includes("**********")}
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex gap-2">
                  {formData.apiKey && !formData.apiKey.includes("**********") && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(formData.apiKey, "API Key")}
                      className="text-gray-400 hover:text-white transition"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="text-gray-400 hover:text-white transition"
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* API Secret */}
            <div>
              <label className="block text-sm font-medium mb-2">API Secret</label>
              <div className="relative">
                <input
                  type={showApiSecret ? "text" : "password"}
                  name="apiSecret"
                  value={formData.apiSecret}
                  onChange={handleChange}
                  className="w-full pl-4 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition font-mono text-sm"
                  placeholder="Enter your API Secret"
                  required={!formData.apiSecret.includes("**********")}
                  readOnly={formData.apiSecret.includes("**********")}
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex gap-2">
                  {formData.apiSecret && !formData.apiSecret.includes("**********") && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(formData.apiSecret, "API Secret")}
                      className="text-gray-400 hover:text-white transition"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowApiSecret(!showApiSecret)}
                    className="text-gray-400 hover:text-white transition"
                  >
                    {showApiSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Passphrase (for OKX) */}
            {formData.exchange === "OKX" && (
              <div>
                <label className="block text-sm font-medium mb-2">Passphrase</label>
                <input
                  type="password"
                  name="passphrase"
                  value={formData.passphrase}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="Enter your API Passphrase"
                  required
                />
                <p className="mt-2 text-sm text-gray-400">
                  Required for OKX API connections
                </p>
              </div>
            )}

            {/* Encryption Notice */}
            <div className="p-4 rounded-lg bg-primary-500/10 border border-primary-500/30">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-primary-500 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-primary-500">Encryption & Security</p>
                  <p className="text-gray-300 mt-1">
                    Your API keys are encrypted using AES-256 encryption before storage. Only the encrypted version is stored in our database. Your keys are never displayed in plain text after submission.</p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Key className="h-4 w-4" />
              )}
              {loading ? "Saving..." : "Save API Keys"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}