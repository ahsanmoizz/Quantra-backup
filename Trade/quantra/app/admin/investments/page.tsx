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
  Gift,
  DollarSign,
} from "lucide-react";
import toast from "react-hot-toast";

interface Investment {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  packageId: string;
  packageName: string;
  packageDailyRate: number;
  packageDuration: number;
  amount: number;
  profitEarned: number;
  startDate: string;
  endDate: string;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

interface InvestmentFilters {
  status: string;
  search: string;
}

export default function AdminInvestmentsPage() {
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<InvestmentFilters>({
    status: "",
    search: "",
  });
  const [selectedInvestment, setSelectedInvestment] = useState<Investment | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rewardAmount, setRewardAmount] = useState("");
  const [rewardType, setRewardType] = useState<"DAILY" | "BONUS">("DAILY");
  const [rewardLoading, setRewardLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    totalInvested: 0,
    totalProfit: 0,
  });

  useEffect(() => {
    fetchInvestments();
  }, []);

  const fetchInvestments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);

      const response = await fetch(`/api/admin/investments?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch investments");

      const data = await response.json();
      if (data.success) {
        setInvestments(data.investments);
        setStats(data.stats);
      } else {
        toast.error(data.error || "Failed to load investments");
      }
    } catch (error) {
      console.error("Error fetching investments:", error);
      toast.error("Failed to load investments");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof InvestmentFilters, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const applyFilters = () => {
    fetchInvestments();
  };

  const resetFilters = () => {
    setFilters({ status: "", search: "" });
    fetchInvestments();
  };

  const handleStatusUpdate = async (investmentId: string, status: "ACTIVE" | "COMPLETED" | "CANCELLED") => {
    try {
      setActionLoading(investmentId);
      const response = await fetch("/api/admin/investments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: investmentId, status }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message || `Investment ${status.toLowerCase()} successfully`);
        fetchInvestments();
        setSelectedInvestment(null);
      } else {
        toast.error(data.error || "Failed to update investment");
      }
    } catch (error) {
      console.error("Error updating investment:", error);
      toast.error("Failed to update investment");
    } finally {
      setActionLoading(null);
    }
  };

  const handleGiveReward = async (investmentId: string) => {
    const amount = parseFloat(rewardAmount);
    if (!amount || amount <= 0) {
      toast.error("Please enter a valid reward amount");
      return;
    }

    try {
      setRewardLoading(true);
      const response = await fetch("/api/admin/investments/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          investmentId,
          amount,
          type: rewardType,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message || "Reward assigned successfully");
        setRewardAmount("");
        fetchInvestments();
        // Update selected investment profit if modal is open
        if (selectedInvestment && selectedInvestment.id === investmentId) {
          setSelectedInvestment({
            ...selectedInvestment,
            profitEarned: data.investmentProfit,
          });
        }
      } else {
        toast.error(data.error || "Failed to assign reward");
      }
    } catch (error) {
      console.error("Error assigning reward:", error);
      toast.error("Failed to assign reward");
    } finally {
      setRewardLoading(false);
    }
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-success/20 text-success";
      case "COMPLETED":
        return "bg-blue-500/20 text-blue-500";
      case "CANCELLED":
        return "bg-error/20 text-error";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  const getStatusLabel = (status: string) => {
    if (status === "COMPLETED") return "WON";
    return status;
  };

  const showActionButtons = (status: string) => {
    return status === "ACTIVE" || status === "COMPLETED";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Investment Management</h1>
          <p className="text-gray-400">Monitor and manage user investments</p>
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
            onClick={fetchInvestments}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Active</div>
          <div className="text-2xl font-bold text-success">{stats.active}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Completed</div>
          <div className="text-2xl font-bold text-blue-500">{stats.completed}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Cancelled</div>
          <div className="text-2xl font-bold text-error">{stats.cancelled}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Invested</div>
          <div className="text-2xl font-bold">{formatCurrency(stats.totalInvested)}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Profit</div>
          <div className="text-2xl font-bold">{formatCurrency(stats.totalProfit)}</div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-4">Filter Investments</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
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
                  placeholder="Search by user email, name, or package"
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

      {/* Investments Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Package</th>
                <th className="text-left p-4 font-medium">Amount</th>
                <th className="text-left p-4 font-medium">Profit</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Period</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
                    </div>
                  </td>
                </tr>
              ) : investments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mb-4">
                        <RefreshCw className="h-8 w-8 text-gray-500" />
                      </div>
                      <p className="text-gray-400">No investments found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                investments.map((investment) => (
                  <tr key={investment.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{investment.userName}</p>
                        <p className="text-sm text-gray-400">{investment.userEmail}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{investment.packageName}</p>
                        <p className="text-sm text-gray-400">{investment.packageDailyRate}% daily</p>
                      </div>
                    </td>
                    <td className="p-4 font-bold">{formatCurrency(investment.amount)}</td>
                    <td className="p-4 font-medium text-success">{formatCurrency(investment.profitEarned)}</td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(investment.status)}`}>
                        {getStatusLabel(investment.status)}
                      </span>
                    </td>
                    <td className="p-4 text-sm">
                      <p>{formatDate(investment.startDate)}</p>
                      {investment.endDate && <p className="text-gray-400 text-xs">to {formatDate(investment.endDate)}</p>}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedInvestment(investment)}
                          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {investment.status === "ACTIVE" && (
                          <button
                            onClick={() => {
                              setSelectedInvestment(investment);
                              setRewardAmount("");
                            }}
                            className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition"
                            title="Give Reward"
                          >
                            <Gift className="h-4 w-4" />
                          </button>
                        )}
                        {showActionButtons(investment.status) && (
                          <button
                            onClick={() => handleStatusUpdate(investment.id, "CANCELLED")}
                            disabled={actionLoading === investment.id}
                            className="p-2 rounded-lg bg-error/10 text-error hover:bg-error/20 transition disabled:opacity-50"
                            title="Cancel Investment"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Investment Details Modal */}
      {selectedInvestment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Investment Details</h2>
                <button
                  onClick={() => setSelectedInvestment(null)}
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
                      <p className="font-medium">{selectedInvestment.userName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Email</p>
                      <p className="font-medium">{selectedInvestment.userEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">User ID</p>
                      <p className="font-mono text-sm">{selectedInvestment.userId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Investment ID</p>
                      <p className="font-mono text-sm">{selectedInvestment.id}</p>
                    </div>
                  </div>
                </div>

                {/* Package Details */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Package Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Package</p>
                      <p className="font-medium">{selectedInvestment.packageName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Daily Rate</p>
                      <p className="font-medium">{selectedInvestment.packageDailyRate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Duration</p>
                      <p className="font-medium">{selectedInvestment.packageDuration} days</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Status</p>
                      <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(selectedInvestment.status)}`}>
                        {getStatusLabel(selectedInvestment.status)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Financial Details */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Financial Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Amount</p>
                      <p className="text-2xl font-bold">{formatCurrency(selectedInvestment.amount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Profit Earned</p>
                      <p className="text-2xl font-bold text-success">{formatCurrency(selectedInvestment.profitEarned)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Start Date</p>
                      <p className="font-medium">{formatDate(selectedInvestment.startDate)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">End Date</p>
                      <p className="font-medium">{selectedInvestment.endDate ? formatDate(selectedInvestment.endDate) : "—"}</p>
                    </div>
                  </div>
                </div>

                {/* Give Reward Section */}
                {selectedInvestment.status === "ACTIVE" && (
                  <div className="p-4 rounded-lg bg-success/5 border border-success/20">
                    <h3 className="font-bold mb-3 flex items-center gap-2">
                      <Gift className="h-5 w-5 text-success" />
                      Give Reward to User
                    </h3>
                    <p className="text-sm text-gray-400 mb-4">
                      Assign a profit reward to this investment. The user will see it as an AI trading return.
                    </p>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">Amount (USDT)</label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                          <input
                            type="number"
                            value={rewardAmount}
                            onChange={(e) => setRewardAmount(e.target.value)}
                            min="0.01"
                            step="0.01"
                            className="w-full pl-9 pr-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm focus:ring-2 focus:ring-success focus:border-transparent outline-none"
                            placeholder="Enter reward amount"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Type</label>
                        <select
                          value={rewardType}
                          onChange={(e) => setRewardType(e.target.value as "DAILY" | "BONUS")}
                          className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
                        >
                          <option value="DAILY">Daily Return</option>
                          <option value="BONUS">Bonus</option>
                        </select>
                      </div>
                    </div>
                    {rewardAmount && parseFloat(rewardAmount) > 0 && (
                      <div className="text-sm text-gray-400 mb-3">
                        Rate: {selectedInvestment.amount > 0 ? ((parseFloat(rewardAmount) / selectedInvestment.amount) * 100).toFixed(2) : 0}% of invested amount
                      </div>
                    )}
                    <button
                      onClick={() => handleGiveReward(selectedInvestment.id)}
                      disabled={rewardLoading || !rewardAmount || parseFloat(rewardAmount) <= 0}
                      className="w-full py-3 bg-success/20 text-success rounded-lg hover:bg-success/30 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {rewardLoading ? (
                        <><div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-success" /> Assigning...</>
                      ) : (
                        <><Gift className="h-5 w-5" /> Assign Reward</>
                      )}
                    </button>
                  </div>
                )}

                {/* Action Buttons */}
                {selectedInvestment.status === "ACTIVE" && (
                  <button
                    onClick={() => handleStatusUpdate(selectedInvestment.id, "CANCELLED")}
                    disabled={actionLoading === selectedInvestment.id}
                    className="w-full py-3 bg-error/10 text-error rounded-lg hover:bg-error/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <XCircle className="h-5 w-5" />
                    Cancel Investment (Refund Principal)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
