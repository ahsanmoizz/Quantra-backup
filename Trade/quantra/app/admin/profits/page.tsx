"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Eye,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

interface ProfitLog {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  investmentId: string;
  packageName: string;
  amount: number;
  rate: number;
  type: "DAILY" | "REFERRAL" | "BONUS";
  status: "PENDING" | "PAID" | "FAILED";
  createdAt: string;
  updatedAt: string;
}

interface ProfitFilters {
  type: string;
  status: string;
  search: string;
}

export default function AdminProfitsPage() {
  const [profits, setProfits] = useState<ProfitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProfitFilters>({
    type: "",
    status: "",
    search: "",
  });
  const [selectedProfit, setSelectedProfit] = useState<ProfitLog | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [stats, setStats] = useState({
    totalLogs: 0,
    totalDistributed: 0,
    dailyCount: 0,
    referralCount: 0,
    bonusCount: 0,
    dailyTotal: 0,
    referralTotal: 0,
    bonusTotal: 0,
  });

  useEffect(() => {
    fetchProfits();
  }, []);

  const fetchProfits = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.type) params.append("type", filters.type);
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);

      const response = await fetch(`/api/admin/profits?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch profits");

      const data = await response.json();
      if (data.success) {
        setProfits(data.profitLogs || data.profits || []);
        setStats(data.stats || {
          totalLogs: 0,
          totalDistributed: 0,
          dailyCount: 0,
          referralCount: 0,
          bonusCount: 0,
          dailyTotal: 0,
          referralTotal: 0,
          bonusTotal: 0,
        });
      } else {
        toast.error(data.error || "Failed to load profits");
      }
    } catch (error) {
      console.error("Error fetching profits:", error);
      toast.error("Failed to load profits");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof ProfitFilters, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const applyFilters = () => {
    fetchProfits();
  };

  const resetFilters = () => {
    setFilters({ type: "", status: "", search: "" });
    fetchProfits();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "DAILY":
        return "bg-success/20 text-success";
      case "REFERRAL":
        return "bg-blue-500/20 text-blue-500";
      case "BONUS":
        return "bg-purple-500/20 text-purple-500";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PAID":
        return "bg-success/20 text-success";
      case "PENDING":
        return "bg-yellow-500/20 text-yellow-500";
      case "FAILED":
        return "bg-error/20 text-error";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Profit Distribution</h1>
          <p className="text-gray-400">View profit distribution logs</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
            {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            onClick={fetchProfits}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Logs</div>
          <div className="text-2xl font-bold">{stats.totalLogs}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Distributed</div>
          <div className="text-2xl font-bold">{formatCurrency(stats.totalDistributed)}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Daily Profits</div>
          <div className="text-2xl font-bold text-success">{stats.dailyCount}</div>
          <div className="text-xs text-gray-400">{formatCurrency(stats.dailyTotal)}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Referral Rewards</div>
          <div className="text-2xl font-bold text-blue-500">{stats.referralCount}</div>
          <div className="text-xs text-gray-400">{formatCurrency(stats.referralTotal)}</div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-4">Filter Profit Logs</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Type</label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange("type", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="">All Types</option>
                <option value="DAILY">Daily Profit</option>
                <option value="REFERRAL">Referral</option>
                <option value="BONUS">Bonus</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="">All Status</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search by user or package"
                  className="w-full pl-10 pr-4 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button
              onClick={applyFilters}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Apply Filters
            </button>
            <button
              onClick={resetFilters}
              className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}

      {/* Profits Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Package</th>
                <th className="text-left p-4 font-medium">Amount</th>
                <th className="text-left p-4 font-medium">Rate</th>
                <th className="text-left p-4 font-medium">Type</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Date</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
                    </div>
                  </td>
                </tr>
              ) : profits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mb-4">
                        <RefreshCw className="h-8 w-8 text-gray-500" />
                      </div>
                      <p className="text-gray-400">No profit logs found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                profits.map((profit) => (
                  <tr key={profit.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{profit.userName}</p>
                        <p className="text-sm text-gray-400">{profit.userEmail}</p>
                      </div>
                    </td>
                    <td className="p-4 font-medium">{profit.packageName}</td>
                    <td className="p-4 font-bold">{formatCurrency(profit.amount)}</td>
                    <td className="p-4 text-sm">{profit.rate}%</td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${getTypeColor(profit.type)}`}>
                        {profit.type}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(profit.status)}`}>
                        {profit.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-400">{formatDate(profit.createdAt)}</td>
                    <td className="p-4">
                      <button
                        onClick={() => setSelectedProfit(profit)}
                        className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Profit Detail Modal */}
      {selectedProfit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Profit Distribution Details</h2>
                <button
                  onClick={() => setSelectedProfit(null)}
                  className="p-2 rounded-lg hover:bg-dark-800 transition"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* User Info */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">User Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Name</p>
                      <p className="font-medium">{selectedProfit.userName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Email</p>
                      <p className="font-medium">{selectedProfit.userEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">User ID</p>
                      <p className="font-mono text-sm">{selectedProfit.userId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Log ID</p>
                      <p className="font-mono text-sm">{selectedProfit.id}</p>
                    </div>
                  </div>
                </div>

                {/* Profit Details */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Profit Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Type</p>
                      <span className={`text-xs px-3 py-1 rounded-full ${getTypeColor(selectedProfit.type)}`}>
                        {selectedProfit.type}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Status</p>
                      <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(selectedProfit.status)}`}>
                        {selectedProfit.status}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Amount</p>
                      <p className="text-xl font-bold">{formatCurrency(selectedProfit.amount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Rate</p>
                      <p className="font-medium">{selectedProfit.rate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Package</p>
                      <p className="font-medium">{selectedProfit.packageName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Investment ID</p>
                      <p className="font-mono text-sm">{selectedProfit.investmentId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Created</p>
                      <p className="font-medium">{formatDate(selectedProfit.createdAt)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Updated</p>
                      <p className="font-medium">{formatDate(selectedProfit.updatedAt)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
