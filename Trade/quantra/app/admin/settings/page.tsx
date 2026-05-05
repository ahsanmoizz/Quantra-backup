"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  Save,
  RefreshCw,
  Globe,
  DollarSign,
  Shield,
  Bell,
  Mail,
  Lock,
  Users,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

interface PlatformSettings {
  general: {
    siteName: string;
    siteUrl: string;
    supportEmail: string;
    adminEmail: string;
    maintenanceMode: boolean;
    maintenanceMessage: string;
    timezone: string;
    defaultLanguage: string;
  };
  financial: {
    minDeposit: number;
    maxDeposit: number;
    minWithdrawal: number;
    maxWithdrawal: number;
    withdrawalFee: number;
    depositFee: number;
    currency: string;
    exchangeRate: number;
    profitPercentage: number;
    referralBonus: number;
  };
  security: {
    twoFactorAuth: boolean;
    loginAttempts: number;
    sessionTimeout: number;
    ipWhitelist: string[];
    apiRateLimit: number;
    passwordMinLength: number;
    passwordRequireSpecial: boolean;
    passwordRequireNumbers: boolean;
    passwordRequireUppercase: boolean;
  };
  notifications: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    depositNotifications: boolean;
    withdrawalNotifications: boolean;
    investmentNotifications: boolean;
    profitNotifications: boolean;
    adminNotifications: boolean;
  };
  api: {
    apiEnabled: boolean;
    apiRateLimit: number;
    apiKeyExpiryDays: number;
    requireIpWhitelist: boolean;
    defaultPermissions: string[];
  };
  timestamp: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/settings");
      if (!response.ok) {
        throw new Error("Failed to fetch settings");
      }

      const data = await response.json();
      if (data.success) {
        setSettings(data.settings);
      } else {
        toast.error(data.error || "Failed to load settings");
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast.error("Failed to load platform settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;

    try {
      setSaving(true);
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Settings saved successfully");
        fetchSettings();
      } else {
        toast.error(data.error || "Failed to save settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleResetSettings = async () => {
    if (!confirm("Are you sure you want to reset all settings to default? This cannot be undone.")) {
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/admin/settings/reset", {
        method: "POST",
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Settings reset to default");
        fetchSettings();
      } else {
        toast.error(data.error || "Failed to reset settings");
      }
    } catch (error) {
      console.error("Error resetting settings:", error);
      toast.error("Failed to reset settings");
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = (section: keyof PlatformSettings, field: string, value: any) => {
    if (!settings) return;
    const sectionData = settings[section];
    if (typeof sectionData !== "object" || sectionData === null) return;
    setSettings({
      ...settings,
      [section]: {
        ...(sectionData as Record<string, unknown>),
        [field]: value,
      },
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: settings?.financial.currency || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const tabs = [
    { id: "general", name: "General", icon: Globe },
    { id: "financial", name: "Financial", icon: DollarSign },
    { id: "security", name: "Security", icon: Shield },
    { id: "notifications", name: "Notifications", icon: Bell },
    { id: "api", name: "API", icon: Settings },
  ];

  if (loading && !settings) {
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
          <h1 className="text-2xl font-bold">Platform Settings</h1>
          <p className="text-gray-400">Configure system-wide platform settings</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchSettings}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={handleResetSettings}
            disabled={loading}
            className="px-4 py-2 bg-error/10 text-error rounded-lg hover:bg-error/20 transition flex items-center gap-2 disabled:opacity-50"
          >
            <AlertCircle className="h-4 w-4" />
            Reset to Default
          </button>
          <button
            onClick={handleSaveSettings}
            disabled={saving || !settings}
            className="px-4 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 transition ${
                  activeTab === tab.id
                    ? "bg-primary-500/20 text-primary-500 border border-primary-500/30"
                    : "text-gray-300 hover:bg-dark-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="font-medium">{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Settings Content */}
        <div className="space-y-6">
          {/* General Settings */}
          {activeTab === "general" && settings && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Site Name</label>
                <input
                  type="text"
                  value={settings.general.siteName}
                  onChange={(e) => updateSettings("general", "siteName", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="QUANTRA AI Trading"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Site URL</label>
                <input
                  type="url"
                  value={settings.general.siteUrl}
                  onChange={(e) => updateSettings("general", "siteUrl", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="https://quantra.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Support Email</label>
                <input
                  type="email"
                  value={settings.general.supportEmail}
                  onChange={(e) => updateSettings("general", "supportEmail", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="support@quantra.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Admin Email</label>
                <input
                  type="email"
                  value={settings.general.adminEmail}
                  onChange={(e) => updateSettings("general", "adminEmail", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="admin@quantra.com"
                />
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.general.maintenanceMode}
                    onChange={(e) => updateSettings("general", "maintenanceMode", e.target.checked)}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium">Maintenance Mode</span>
                </label>
                <p className="text-sm text-gray-400 mt-1">
                  When enabled, only administrators can access the site
                </p>
              </div>
              {settings.general.maintenanceMode && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-2">Maintenance Message</label>
                  <textarea
                    value={settings.general.maintenanceMessage}
                    onChange={(e) => updateSettings("general", "maintenanceMessage", e.target.value)}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    rows={3}
                    placeholder="Site is under maintenance. Please check back later."
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">Timezone</label>
                <select
                  value={settings.general.timezone}
                  onChange={(e) => updateSettings("general", "timezone", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  <option value="Europe/London">London (GMT)</option>
                  <option value="Europe/Paris">Paris (CET)</option>
                  <option value="Asia/Tokyo">Tokyo (JST)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Default Language</label>
                <select
                  value={settings.general.defaultLanguage}
                  onChange={(e) => updateSettings("general", "defaultLanguage", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                >
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                  <option value="de">German</option>
                  <option value="zh">Chinese</option>
                  <option value="ja">Japanese</option>
                </select>
              </div>
            </div>
          )}

          {/* Financial Settings */}
          {activeTab === "financial" && settings && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Minimum Deposit</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {settings.financial.currency}
                  </span>
                  <input
                    type="number"
                    value={settings.financial.minDeposit}
                    onChange={(e) => updateSettings("financial", "minDeposit", parseFloat(e.target.value) || 0)}
                    className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Maximum Deposit</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {settings.financial.currency}
                  </span>
                  <input
                    type="number"
                    value={settings.financial.maxDeposit}
                    onChange={(e) => updateSettings("financial", "maxDeposit", parseFloat(e.target.value) || 0)}
                    className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Minimum Withdrawal</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {settings.financial.currency}
                  </span>
                  <input
                    type="number"
                    value={settings.financial.minWithdrawal}
                    onChange={(e) => updateSettings("financial", "minWithdrawal", parseFloat(e.target.value) || 0)}
                    className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Maximum Withdrawal</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    {settings.financial.currency}
                  </span>
                  <input
                    type="number"
                    value={settings.financial.maxWithdrawal}
                    onChange={(e) => updateSettings("financial", "maxWithdrawal", parseFloat(e.target.value) || 0)}
                    className="w-full pl-12 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Withdrawal Fee (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={settings.financial.withdrawalFee}
                    onChange={(e) => updateSettings("financial", "withdrawalFee", parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Deposit Fee (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={settings.financial.depositFee}
                    onChange={(e) => updateSettings("financial", "depositFee", parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Currency</label>
                <select
                  value={settings.financial.currency}
                  onChange={(e) => updateSettings("financial", "currency", e.target.value)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="JPY">JPY (¥)</option>
                  <option value="CAD">CAD (C$)</option>
                  <option value="AUD">AUD (A$)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Exchange Rate (to USD)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={settings.financial.exchangeRate}
                    onChange={(e) => updateSettings("financial", "exchangeRate", parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    step="0.0001"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Profit Percentage (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={settings.financial.profitPercentage}
                    onChange={(e) => updateSettings("financial", "profitPercentage", parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Referral Bonus (%)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={settings.financial.referralBonus}
                    onChange={(e) => updateSettings("financial", "referralBonus", parseFloat(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                </div>
              </div>
            </div>
          )}

          {/* Security Settings */}
          {activeTab === "security" && settings && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.security.twoFactorAuth}
                    onChange={(e) => updateSettings("security", "twoFactorAuth", e.target.checked)}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium">Enable Two-Factor Authentication</span>
                </label>
                <p className="text-sm text-gray-400 mt-1">
                  Require 2FA for all user accounts
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Max Login Attempts</label>
                <input
                  type="number"
                  value={settings.security.loginAttempts}
                  onChange={(e) => updateSettings("security", "loginAttempts", parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  min="1"
                  max="10"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Session Timeout (minutes)</label>
                <input
                  type="number"
                  value={settings.security.sessionTimeout}
                  onChange={(e) => updateSettings("security", "sessionTimeout", parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  min="5"
                  max="1440"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">IP Whitelist (comma-separated)</label>
                <textarea
                  value={settings.security.ipWhitelist.join(", ")}
                  onChange={(e) => updateSettings("security", "ipWhitelist", e.target.value.split(",").map(ip => ip.trim()).filter(ip => ip))}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  rows={3}
                  placeholder="192.168.1.1, 10.0.0.1"
                />
                <p className="text-sm text-gray-400 mt-1">
                  Leave empty to allow all IPs
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">API Rate Limit (requests/min)</label>
                <input
                  type="number"
                  value={settings.security.apiRateLimit}
                  onChange={(e) => updateSettings("security", "apiRateLimit", parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  min="10"
                  max="10000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Minimum Password Length</label>
                <input
                  type="number"
                  value={settings.security.passwordMinLength}
                  onChange={(e) => updateSettings("security", "passwordMinLength", parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  min="6"
                  max="32"
                />
              </div>
              <div className="md:col-span-2 space-y-4">
                <h3 className="text-sm font-medium">Password Requirements</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.security.passwordRequireSpecial}
                      onChange={(e) => updateSettings("security", "passwordRequireSpecial", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Special Characters</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.security.passwordRequireNumbers}
                      onChange={(e) => updateSettings("security", "passwordRequireNumbers", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Numbers</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.security.passwordRequireUppercase}
                      onChange={(e) => updateSettings("security", "passwordRequireUppercase", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Uppercase Letters</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Settings */}
          {activeTab === "notifications" && settings && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.notifications.emailNotifications}
                    onChange={(e) => updateSettings("notifications", "emailNotifications", e.target.checked)}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium">Enable Email Notifications</span>
                </label>
                <p className="text-sm text-gray-400 mt-1">
                  Send email notifications to users
                </p>
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.notifications.smsNotifications}
                    onChange={(e) => updateSettings("notifications", "smsNotifications", e.target.checked)}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium">Enable SMS Notifications</span>
                </label>
                <p className="text-sm text-gray-400 mt-1">
                  Send SMS notifications to users (requires SMS provider)
                </p>
              </div>
              <div className="space-y-4 md:col-span-2">
                <h3 className="text-sm font-medium">Notification Types</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.notifications.depositNotifications}
                      onChange={(e) => updateSettings("notifications", "depositNotifications", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Deposit Notifications</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.notifications.withdrawalNotifications}
                      onChange={(e) => updateSettings("notifications", "withdrawalNotifications", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Withdrawal Notifications</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.notifications.investmentNotifications}
                      onChange={(e) => updateSettings("notifications", "investmentNotifications", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Investment Notifications</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.notifications.profitNotifications}
                      onChange={(e) => updateSettings("notifications", "profitNotifications", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Profit Notifications</span>
                  </label>
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.notifications.adminNotifications}
                      onChange={(e) => updateSettings("notifications", "adminNotifications", e.target.checked)}
                      className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                    />
                    <span className="text-sm">Admin Notifications</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* API Settings */}
          {activeTab === "api" && settings && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.api.apiEnabled}
                    onChange={(e) => updateSettings("api", "apiEnabled", e.target.checked)}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium">Enable API Access</span>
                </label>
                <p className="text-sm text-gray-400 mt-1">
                  Allow users to access platform via API
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">API Rate Limit (requests/min)</label>
                <input
                  type="number"
                  value={settings.api.apiRateLimit}
                  onChange={(e) => updateSettings("api", "apiRateLimit", parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  min="10"
                  max="10000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">API Key Expiry (days)</label>
                <input
                  type="number"
                  value={settings.api.apiKeyExpiryDays}
                  onChange={(e) => updateSettings("api", "apiKeyExpiryDays", parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  min="1"
                  max="365"
                />
                <p className="text-sm text-gray-400 mt-1">
                  0 = Never expire
                </p>
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={settings.api.requireIpWhitelist}
                    onChange={(e) => updateSettings("api", "requireIpWhitelist", e.target.checked)}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium">Require IP Whitelist for API</span>
                </label>
                <p className="text-sm text-gray-400 mt-1">
                  Restrict API access to specific IP addresses
                </p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Default API Permissions</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {["TRADE_READ", "TRADE_WRITE", "ACCOUNT_READ", "ACCOUNT_WRITE", "WITHDRAWAL_READ", "WITHDRAWAL_WRITE", "MARKET_DATA", "ORDER_BOOK", "HISTORICAL_DATA"].map((permission) => (
                    <label key={permission} className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={settings.api.defaultPermissions.includes(permission)}
                        onChange={(e) => {
                          const newPermissions = e.target.checked
                            ? [...settings.api.defaultPermissions, permission]
                            : settings.api.defaultPermissions.filter(p => p !== permission);
                          updateSettings("api", "defaultPermissions", newPermissions);
                        }}
                        className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                      />
                      <span className="text-sm">{permission.replace("_", " ")}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Last Updated */}
      <div className="glass rounded-2xl p-6">
        <div className="text-sm text-gray-400">
          Last updated: {settings?.timestamp ? new Date(settings.timestamp).toLocaleString() : "Never"}
        </div>
      </div>
    </div>
  );
}