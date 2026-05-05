"use client";

import { useState, useEffect } from "react";
import {
  Key,
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  Calendar,
  Copy,
  Shield,
  User,
  Globe,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";

interface ApiKey {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  name?: string;
  key?: string;
  secret?: string;
  permissions: string[];
  rateLimit?: number;
  ipWhitelist?: string[];
  isActive: boolean;
  lastUsed?: string | null;
  expiresAt?: string | null;
  createdAt: string;
}

interface ApiKeyStats {
  totalKeys: number;
  activeKeys: number;
  expiredKeys: number;
  totalRateLimit: number;
  averageRateLimit: number;
  recentActivity: Array<{
    keyId: string;
    userId: string;
    userEmail: string;
    action: string;
    timestamp: string;
    ipAddress: string;
  }>;
}

export default function AdminApiKeysPage() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [stats, setStats] = useState<ApiKeyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [selectedKey, setSelectedKey] = useState<ApiKey | null>(null);
  const [formData, setFormData] = useState({
    userId: "",
    name: "",
    permissions: [] as string[],
    rateLimit: 1000,
    ipWhitelist: [] as string[],
    expiresAt: "",
    isActive: true,
  });
  const [newKeyData, setNewKeyData] = useState<{
    key: string;
    secret: string;
  } | null>(null);

  const availablePermissions = [
    "TRADE_READ",
    "TRADE_WRITE",
    "ACCOUNT_READ",
    "ACCOUNT_WRITE",
    "WITHDRAWAL_READ",
    "WITHDRAWAL_WRITE",
    "MARKET_DATA",
    "ORDER_BOOK",
    "HISTORICAL_DATA",
  ];

  useEffect(() => {
    fetchApiKeys();
    fetchApiKeyStats();
  }, []);

  const fetchApiKeys = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/api-keys");
      if (!response.ok) {
        throw new Error("Failed to fetch API keys");
      }

      const data = await response.json();
      if (data.success) {
        const normalized: ApiKey[] = (data.apiKeys || []).map((k: any) => {
          const keyId = String(k.id || "");
          return {
            id: keyId,
            userId: String(k.userId || ""),
            userEmail: k.userEmail ?? "",
            userName: k.userName ?? "",
            name: k.name ?? k.exchange ?? "API Key",
            // Don't expose encrypted API keys; keep a stable searchable identifier
            key: k.key ?? (keyId ? keyId.slice(0, 12) : ""),
            secret: "",
            permissions: Array.isArray(k.permissions) ? k.permissions : [],
            rateLimit: typeof k.rateLimit === "number" ? k.rateLimit : 0,
            ipWhitelist: Array.isArray(k.ipWhitelist) ? k.ipWhitelist : [],
            isActive: Boolean(k.isActive),
            lastUsed: k.lastUsed ?? k.lastValidated ?? null,
            expiresAt: k.expiresAt ?? null,
            createdAt: String(k.createdAt || ""),
          };
        });

        setApiKeys(normalized);
      } else {
        toast.error(data.error || "Failed to load API keys");
      }
    } catch (error) {
      console.error("Error fetching API keys:", error);
      toast.error("Failed to load API keys");
    } finally {
      setLoading(false);
    }
  };

  const fetchApiKeyStats = async () => {
    try {
      const response = await fetch("/api/admin/api-keys/stats");
      if (!response.ok) {
        throw new Error("Failed to fetch API key stats");
      }

      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Error fetching API key stats:", error);
    }
  };

  const handleAddApiKey = async () => {
    try {
      const response = await fetch("/api/admin/api-keys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("API key created successfully");
        setShowAddModal(false);
        setNewKeyData({
          key: data.apiKey.key,
          secret: data.apiKey.secret,
        });
        setShowKeyModal(true);
        resetForm();
        fetchApiKeys();
        fetchApiKeyStats();
      } else {
        toast.error(data.error || "Failed to create API key");
      }
    } catch (error) {
      console.error("Error creating API key:", error);
      toast.error("Failed to create API key");
    }
  };

  const handleUpdateApiKey = async () => {
    if (!selectedKey) return;

    try {
      const response = await fetch(`/api/admin/api-keys/${selectedKey.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("API key updated successfully");
        setShowEditModal(false);
        resetForm();
        fetchApiKeys();
        fetchApiKeyStats();
      } else {
        toast.error(data.error || "Failed to update API key");
      }
    } catch (error) {
      console.error("Error updating API key:", error);
      toast.error("Failed to update API key");
    }
  };

  const handleDeleteApiKey = async () => {
    if (!selectedKey) return;

    try {
      const response = await fetch(`/api/admin/api-keys/${selectedKey.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (data.success) {
        toast.success("API key deleted successfully");
        setShowDeleteModal(false);
        fetchApiKeys();
        fetchApiKeyStats();
      } else {
        toast.error(data.error || "Failed to delete API key");
      }
    } catch (error) {
      console.error("Error deleting API key:", error);
      toast.error("Failed to delete API key");
    }
  };

  const handleToggleStatus = async (apiKey: ApiKey) => {
    try {
      const response = await fetch(`/api/admin/api-keys/${apiKey.id}/toggle-status`, {
        method: "PUT",
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`API key ${apiKey.isActive ? "deactivated" : "activated"}`);
        fetchApiKeys();
        fetchApiKeyStats();
      } else {
        toast.error(data.error || "Failed to toggle status");
      }
    } catch (error) {
      console.error("Error toggling status:", error);
      toast.error("Failed to toggle status");
    }
  };

  const handleCopyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const resetForm = () => {
    setFormData({
      userId: "",
      name: "",
      permissions: [],
      rateLimit: 1000,
      ipWhitelist: [],
      expiresAt: "",
      isActive: true,
    });
    setSelectedKey(null);
    setNewKeyData(null);
  };

  const openEditModal = (apiKey: ApiKey) => {
    setSelectedKey(apiKey);
    setFormData({
      userId: apiKey.userId,
      name: apiKey.name || "",
      permissions: apiKey.permissions,
      rateLimit: apiKey.rateLimit || 1000,
      ipWhitelist: apiKey.ipWhitelist || [],
      expiresAt: apiKey.expiresAt ? new Date(apiKey.expiresAt).toISOString().split("T")[0] : "",
      isActive: apiKey.isActive,
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (apiKey: ApiKey) => {
    setSelectedKey(apiKey);
    setShowDeleteModal(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleString();
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  const filteredApiKeys = apiKeys.filter((apiKey) => {
    const name = (apiKey.name || "").toString();
    const userEmail = (apiKey.userEmail || "").toString();
    const userName = (apiKey.userName || "").toString();
    const key = (apiKey.key || "").toString();

    const matchesSearch =
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      key.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" && apiKey.isActive) ||
      (statusFilter === "inactive" && !apiKey.isActive);

    return matchesSearch && matchesStatus;
  });

  if (loading && !apiKeys.length) {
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
          <h1 className="text-2xl font-bold">API Keys Management</h1>
          <p className="text-gray-400">Manage user API keys and access permissions</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchApiKeys}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Create API Key
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Keys */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4">
            <Key className="h-6 w-6 text-blue-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.totalKeys || 0)}</h3>
          <p className="text-gray-400">Total API Keys</p>
          <div className="mt-4 text-sm text-gray-400">
            <div className="flex justify-between">
              <span>Active: {formatNumber(stats?.activeKeys || 0)}</span>
              <span>Expired: {formatNumber(stats?.expiredKeys || 0)}</span>
            </div>
          </div>
        </div>

        {/* Average Rate Limit */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
            <Globe className="h-6 w-6 text-green-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.averageRateLimit || 0)}</h3>
          <p className="text-gray-400">Avg Rate Limit</p>
          <div className="mt-4 text-sm text-gray-400">
            requests per minute
          </div>
        </div>

        {/* Total Rate Limit */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-4">
            <Shield className="h-6 w-6 text-purple-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.totalRateLimit || 0)}</h3>
          <p className="text-gray-400">Total Rate Limit</p>
          <div className="mt-4 text-sm text-gray-400">
            requests per minute
          </div>
        </div>

        {/* Recent Activity */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-4">
            <Calendar className="h-6 w-6 text-yellow-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.recentActivity?.length || 0)}</h3>
          <p className="text-gray-400">Recent Activities</p>
          <div className="mt-4 text-sm text-gray-400">
            Last 24 hours
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Recent API Activity</h2>
            <Calendar className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {stats.recentActivity.slice(0, 5).map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary-500/10 flex items-center justify-center">
                    <Key className="h-5 w-5 text-primary-500" />
                  </div>
                  <div>
                    <p className="font-medium capitalize">{String(activity.action || "").toLowerCase() || "activity"}</p>
                    <p className="text-sm text-gray-400">{String(activity.userEmail || "")}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatDateTime(activity.timestamp)}</p>
                  <p className="text-sm text-gray-400">{String(activity.ipAddress || "")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
              placeholder="Search by name, email, or API key..."
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>
          </div>
        </div>

        {/* API Keys Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-700">
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Name</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">User</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">API Key</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Permissions</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Rate Limit</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Last Used</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Status</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredApiKeys.length > 0 ? (
                filteredApiKeys.map((apiKey) => (
                  <tr key={apiKey.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="py-4 px-4">
                      <div className="font-medium">{apiKey.name}</div>
                      <div className="text-sm text-gray-400">
                        Created: {formatDate(apiKey.createdAt)}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary-500/20 flex items-center justify-center">
                          <User className="h-4 w-4 text-primary-500" />
                        </div>
                        <div>
                          <div className="text-sm font-medium">{apiKey.userName}</div>
                          <div className="text-xs text-gray-400">{apiKey.userEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <code className="text-sm bg-dark-800 px-2 py-1 rounded font-mono">
                          {(apiKey.key || "").substring(0, 12)}...
                        </code>
                        <button
                          onClick={() => handleCopyToClipboard(apiKey.key || "", "API Key")}
                          className="p-1 hover:text-primary-500 transition"
                          title="Copy API Key"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-wrap gap-1">
                        {apiKey.permissions.slice(0, 2).map((perm) => (
                          <span
                            key={perm}
                            className="text-xs bg-dark-800 px-2 py-0.5 rounded"
                          >
                            {perm.replace(/_/g, " ")}
                          </span>
                        ))}
                        {apiKey.permissions.length > 2 && (
                          <span className="text-xs text-gray-400">
                            +{apiKey.permissions.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm">{formatNumber(apiKey.rateLimit || 1000)}</div>
                      <div className="text-xs text-gray-400">req/min</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-sm">{formatDateTime(apiKey.lastUsed || null)}</div>
                    </td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => handleToggleStatus(apiKey)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                          apiKey.isActive
                            ? "bg-success/20 text-success"
                            : "bg-error/20 text-error"
                        }`}
                      >
                        {apiKey.isActive ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {apiKey.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(apiKey)}
                          className="p-2 text-gray-400 hover:text-primary-500 hover:bg-dark-800 rounded-lg transition"
                          title="Edit API Key"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(apiKey)}
                          className="p-2 text-gray-400 hover:text-error hover:bg-dark-800 rounded-lg transition"
                          title="Delete API Key"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <Key className="h-12 w-12 text-gray-600 mb-4" />
                      <h3 className="text-lg font-medium text-gray-300 mb-2">No API keys found</h3>
                      <p className="text-gray-500 mb-4">
                        {searchQuery || statusFilter !== "all"
                          ? "Try adjusting your search or filter criteria"
                          : "Create your first API key to get started"}
                      </p>
                      {!searchQuery && statusFilter === "all" && (
                        <button
                          onClick={() => setShowAddModal(true)}
                          className="px-4 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition flex items-center gap-2"
                        >
                          <Plus className="h-4 w-4" />
                          Create API Key
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add API Key Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Create API Key</h2>
              <button
                onClick={() => { setShowAddModal(false); resetForm(); }}
                className="text-gray-400 hover:text-white"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">User ID</label>
                <input
                  type="text"
                  value={formData.userId}
                  onChange={(e) => setFormData({ ...formData, userId: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="Enter user ID"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Key Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  placeholder="e.g., Trading Bot API Key"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Rate Limit (requests/min)</label>
                <input
                  type="number"
                  value={formData.rateLimit}
                  onChange={(e) => setFormData({ ...formData, rateLimit: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  min={1}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Expires At (optional)</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Permissions</label>
                <div className="grid grid-cols-2 gap-2">
                  {availablePermissions.map((perm) => (
                    <label key={perm} className="flex items-center gap-2 p-2 rounded-lg bg-dark-800/50 hover:bg-dark-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(perm)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({ ...formData, permissions: [...formData.permissions, perm] });
                          } else {
                            setFormData({ ...formData, permissions: formData.permissions.filter(p => p !== perm) });
                          }
                        }}
                        className="rounded border-dark-600 text-primary-500 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-300">{perm.replace(/_/g, " ")}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-dark-800/50">
                <span className="text-sm text-gray-300">Active</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500"></div>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-dark-700 mt-6">
              <button
                onClick={() => { setShowAddModal(false); resetForm(); }}
                className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddApiKey}
                disabled={!formData.userId || !formData.name}
                className="px-6 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                Create API Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit API Key Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Edit API Key</h2>
              <button
                onClick={() => { setShowEditModal(false); resetForm(); }}
                className="text-gray-400 hover:text-white"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Key Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Rate Limit (requests/min)</label>
                <input
                  type="number"
                  value={formData.rateLimit}
                  onChange={(e) => setFormData({ ...formData, rateLimit: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  min={1}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Expires At (optional)</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Permissions</label>
                <div className="grid grid-cols-2 gap-2">
                  {availablePermissions.map((perm) => (
                    <label key={perm} className="flex items-center gap-2 p-2 rounded-lg bg-dark-800/50 hover:bg-dark-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.permissions.includes(perm)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({ ...formData, permissions: [...formData.permissions, perm] });
                          } else {
                            setFormData({ ...formData, permissions: formData.permissions.filter(p => p !== perm) });
                          }
                        }}
                        className="rounded border-dark-600 text-primary-500 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-300">{perm.replace(/_/g, " ")}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-dark-800/50">
                <span className="text-sm text-gray-300">Active</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary-500"></div>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-dark-700 mt-6">
              <button
                onClick={() => { setShowEditModal(false); resetForm(); }}
                className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateApiKey}
                disabled={!formData.name}
                className="px-6 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50"
              >
                Update API Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedKey && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl p-6 w-full max-w-md">
            <div className="text-center">
              <div className="h-16 w-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="h-8 w-8 text-error" />
              </div>
              <h2 className="text-xl font-bold mb-2">Delete API Key</h2>
              <p className="text-gray-400 mb-6">
                Are you sure you want to delete the API key "{selectedKey.name}"? This action cannot be undone. Any applications using this key will lose access immediately.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => { setShowDeleteModal(false); resetForm(); }}
                className="px-6 py-2 text-gray-300 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteApiKey}
                className="px-6 py-2 bg-error text-white font-semibold rounded-lg hover:bg-error/90 transition"
              >
                Delete API Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Credentials Reveal Modal */}
      {showKeyModal && newKeyData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass rounded-2xl p-6 w-full max-w-lg">
            <div className="text-center mb-6">
              <div className="h-16 w-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
                <Key className="h-8 w-8 text-success" />
              </div>
              <h2 className="text-xl font-bold text-success">API Key Created Successfully</h2>
              <p className="text-gray-400 mt-2">
                Please save these credentials securely. You won't be able to see the secret key again.
              </p>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">API Key</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-dark-800 px-3 py-2 rounded-lg font-mono text-sm break-all">
                    {newKeyData.key}
                  </code>
                  <button
                    onClick={() => handleCopyToClipboard(newKeyData.key, "API Key")}
                    className="p-2 bg-dark-800 hover:bg-dark-700 rounded-lg transition"
                    title="Copy API Key"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Secret Key</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-dark-800 px-3 py-2 rounded-lg font-mono text-sm break-all">
                    {newKeyData.secret}
                  </code>
                  <button
                    onClick={() => handleCopyToClipboard(newKeyData.secret, "Secret Key")}
                    className="p-2 bg-dark-800 hover:bg-dark-700 rounded-lg transition"
                    title="Copy Secret Key"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-dark-700 flex justify-end">
              <button
                onClick={() => { setShowKeyModal(false); setNewKeyData(null); }}
                className="px-4 py-2 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition"
              >
                I've Saved the Credentials
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
