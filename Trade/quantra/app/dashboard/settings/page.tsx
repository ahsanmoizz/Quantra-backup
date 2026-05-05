"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Mail, Lock, Bell, Shield, Globe, CreditCard, Save, Eye, EyeOff, AlertTriangle, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [userData, setUserData] = useState({
    email: "",
    name: "",
    phone: "",
    country: "",
    language: "en",
    timezone: "UTC",
    currency: "USD",
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    pushNotifications: true,
    tradingAlerts: true,
    depositAlerts: true,
    withdrawalAlerts: true,
    referralAlerts: true,
    newsUpdates: true,
  });

  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    loginAlerts: true,
    deviceManagement: true,
    sessionTimeout: 30, // minutes
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await fetch("/api/user/profile");
      setPageError(null);
      const data = await response.json();

      if (data.success) {
        setUserData({
          email: data.user.email || "",
          name: data.user.name || "",
          phone: data.user.phone || "",
          country: data.user.country || "",
          language: data.user.language || "en",
          timezone: data.user.timezone || "UTC",
          currency: data.user.currency || "USD",
        });
      }
    } catch (error) {
      console.error("Failed to fetch user data:", error);
      setPageError("Failed to load your profile. Please try again.");
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/user/settings");
      setPageError(null);
      const data = await response.json();

      if (data.success) {
        if (data.notificationSettings) {
          setNotificationSettings(data.notificationSettings);
        }
        if (data.securitySettings) {
          setSecuritySettings(data.securitySettings);
        }
      }
    } catch (error) {
      console.error("Failed to fetch settings:", error);
      setPageError("Failed to load your settings. Please try again.");
    }
  };

  const loadAllData = async () => {
    setPageLoading(true);
    setPageError(null);
    await Promise.all([fetchUserData(), fetchSettings()]);
    setPageLoading(false);
  };

  const handleUserDataChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setUserData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleNotificationChange = (setting: keyof typeof notificationSettings) => {
    setNotificationSettings(prev => ({
      ...prev,
      [setting]: !prev[setting],
    }));
  };

  const handleSecurityChange = (setting: keyof typeof securitySettings, value: any) => {
    setSecuritySettings(prev => ({
      ...prev,
      [setting]: value,
    }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const response = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      toast.success("Profile updated successfully!");
    } catch (error: any) {
      toast.error(error.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    if (passwordData.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to change password");
      }

      toast.success("Password changed successfully!");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSavingNotifications(true);
    try {
      const response = await fetch("/api/user/settings/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notificationSettings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update notification settings");
      }

      toast.success("Notification settings updated!");
    } catch (error: any) {
      toast.error(error.message || "Failed to update notification settings");
    } finally {
      setSavingNotifications(false);
    }
  };

  const handleSaveSecurity = async () => {
    setSavingSecurity(true);
    try {
      // If user toggled 2FA on, redirect to 2FA setup page
      const currentSettings = await fetch("/api/user/two-factor").then(r => r.json());
      const currentlyEnabled = currentSettings.twoFactorEnabled;

      if (securitySettings.twoFactorAuth && !currentlyEnabled) {
        toast.success("Redirecting to 2FA setup...");
        router.push("/dashboard/settings/two-factor");
        setSavingSecurity(false);
        return;
      }

      const response = await fetch("/api/user/settings/security", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(securitySettings),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update security settings");
      }

      toast.success("Security settings updated!");
    } catch (error: any) {
      toast.error(error.message || "Failed to update security settings");
    } finally {
      setSavingSecurity(false);
    }
  };

  const countries = [
    "United States", "United Kingdom", "Canada", "Australia", "Germany", "France", "Japan", "China",
    "India", "Brazil", "Russia", "South Korea", "Singapore", "United Arab Emirates", "South Africa"
  ];

  const languages = [
    { value: "en", label: "English" },
    { value: "es", label: "Spanish" },
    { value: "fr", label: "French" },
    { value: "de", label: "German" },
    { value: "zh", label: "Chinese" },
    { value: "ja", label: "Japanese" },
    { value: "ko", label: "Korean" },
    { value: "ru", label: "Russian" },
  ];

  const timezones = [
    "UTC", "EST", "PST", "CET", "GMT", "IST", "JST", "AEST"
  ];

  const currencies = [
    "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "CNY"
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-gray-400">Manage your account settings and preferences</p>
      </div>

      {pageLoading ? (
        <div className="glass rounded-2xl p-8 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
          <p className="mt-4 text-gray-400">Loading settings...</p>
        </div>
      ) : pageError ? (
        <div className="glass rounded-2xl p-8 text-center">
          <div className="h-16 w-16 rounded-full bg-error/20 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-error" />
          </div>
          <h3 className="text-xl font-bold mb-2">Failed to Load Settings</h3>
          <p className="text-gray-400 mb-4">{pageError}</p>
          <button
            onClick={loadAllData}
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 rounded-lg hover:bg-primary-600 transition font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Try Again
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Settings */}
        <div className="space-y-6">
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Information
            </h2>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Email Address</label>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <input
                    type="email"
                    name="email"
                    value={userData.email}
                    onChange={handleUserDataChange}
                    className="flex-1 px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Full Name</label>
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    name="name"
                    value={userData.name}
                    onChange={handleUserDataChange}
                    className="flex-1 px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Enter your full name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={userData.phone}
                  onChange={handleUserDataChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="+1234567890"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Country</label>
                <select
                  name="country"
                  value={userData.country}
                  onChange={handleUserDataChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                >
                  <option value="">Select Country</option>
                  {countries.map(country => (
                    <option key={country} value={country}>{country}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Language</label>
                  <select
                    name="language"
                    value={userData.language}
                    onChange={handleUserDataChange}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  >
                    {languages.map(lang => (
                      <option key={lang.value} value={lang.value}>{lang.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Timezone</label>
                  <select
                    name="timezone"
                    value={userData.timezone}
                    onChange={handleUserDataChange}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  >
                    {timezones.map(tz => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Preferred Currency</label>
                <select
                  name="currency"
                  value={userData.currency}
                  onChange={handleUserDataChange}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                >
                  {currencies.map(currency => (
                    <option key={currency} value={currency}>{currency}</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </div>

          {/* Change Password */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Change Password
            </h2>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Current Password</label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    name="currentPassword"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-4 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Enter current password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition"
                  >
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">New Password</label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    name="newPassword"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-4 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Enter new password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-400">Must be at least 8 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Confirm New Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-4 pr-12 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="Confirm new password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Lock className="h-4 w-4" />
                {loading ? "Changing Password..." : "Change Password"}
              </button>
            </form>
          </div>
        </div>

        {/* Notification & Security Settings */}
        <div className="space-y-6">
          {/* Notification Settings */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notification Settings
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Email Notifications</p>
                  <p className="text-sm text-gray-400">Receive notifications via email</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("emailNotifications")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.emailNotifications ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.emailNotifications ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Push Notifications</p>
                  <p className="text-sm text-gray-400">Receive push notifications in browser</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("pushNotifications")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.pushNotifications ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.pushNotifications ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Trading Alerts</p>
                  <p className="text-sm text-gray-400">Notifications for trading activities</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("tradingAlerts")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.tradingAlerts ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.tradingAlerts ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Deposit Alerts</p>
                  <p className="text-sm text-gray-400">Notifications for deposits</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("depositAlerts")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.depositAlerts ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.depositAlerts ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Withdrawal Alerts</p>
                  <p className="text-sm text-gray-400">Notifications for withdrawals</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("withdrawalAlerts")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.withdrawalAlerts ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.withdrawalAlerts ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Referral Alerts</p>
                  <p className="text-sm text-gray-400">Notifications for referral activities</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("referralAlerts")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.referralAlerts ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.referralAlerts ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">News Updates</p>
                  <p className="text-sm text-gray-400">Platform news and announcements</p>
                </div>
                <button
                  onClick={() => handleNotificationChange("newsUpdates")}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notificationSettings.newsUpdates ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notificationSettings.newsUpdates ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <button
                onClick={handleSaveNotifications}
                disabled={savingNotifications}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save className="h-4 w-4" />
                {savingNotifications ? "Saving..." : "Save Notification Settings"}
              </button>
            </div>
          </div>

          {/* Security Settings */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Security Settings
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-400">Add an extra layer of security</p>
                </div>
                <button
                  onClick={() => {
                    router.push("/dashboard/settings/two-factor");
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${securitySettings.twoFactorAuth ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${securitySettings.twoFactorAuth ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Login Alerts</p>
                  <p className="text-sm text-gray-400">Get notified of new logins</p>
                </div>
                <button
                  onClick={() => handleSecurityChange("loginAlerts", !securitySettings.loginAlerts)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${securitySettings.loginAlerts ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${securitySettings.loginAlerts ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Device Management</p>
                  <p className="text-sm text-gray-400">Manage your logged-in devices</p>
                </div>
                <button
                  onClick={() => handleSecurityChange("deviceManagement", !securitySettings.deviceManagement)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${securitySettings.deviceManagement ? "bg-primary-500" : "bg-dark-700"}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${securitySettings.deviceManagement ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Session Timeout (minutes)</label>
                <select
                  value={securitySettings.sessionTimeout}
                  onChange={(e) => handleSecurityChange("sessionTimeout", parseInt(e.target.value))}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={120}>2 hours</option>
                  <option value={240}>4 hours</option>
                  <option value={0}>Never (not recommended)</option>
                </select>
                <p className="mt-1 text-xs text-gray-400">Automatically log out after inactivity</p>
              </div>

              <button
                onClick={handleSaveSecurity}
                disabled={savingSecurity}
                className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Save className="h-4 w-4" />
                {savingSecurity ? "Saving..." : "Save Security Settings"}
              </button>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}