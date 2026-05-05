"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import toast from "react-hot-toast";

interface Withdrawal {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  walletAddress: string;
  network: string;
  amount: number;
  fee: number;
  totalAmount: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "PROCESSING" | "COMPLETED" | "FAILED";
  transactionHash?: string;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

interface WithdrawalFilters {
  status: string;
  network: string;
  search: string;
  startDate: string;
  endDate: string;
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WithdrawalFilters>({
    status: "",
    network: "",
    search: "",
    startDate: "",
    endDate: "",
  });
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    completed: 0,
    totalAmount: 0,
  });

  useEffect(() => {
    fetchWithdrawals();
  }, []);

  const fetchWithdrawals = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.network) params.append("network", filters.network);
      if (filters.search) params.append("search", filters.search);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const response = await fetch(`/api/admin/withdrawals?${params.toString()}`);
      if (!response.ok) {
        throw new Error("Failed to fetch withdrawals");
      }

      const data = await response.json();
        if (data.success) {
          // Map API fields to component fields
          const mapped = data.withdrawals.map((w: any) => ({
            ...w,
            fee: (w.amount || 0) - (w.netAmount || 0),
            totalAmount: w.netAmount || 0,
            transactionHash: w.txHash || null,
            adminNotes: w.adminNote || null,
          }));
          setWithdrawals(mapped);
          setStats(data.stats || {
            total: mapped.length,
            pending: mapped.filter((w: Withdrawal) => w.status === "PENDING").length,
            approved: mapped.filter((w: Withdrawal) => w.status === "APPROVED").length,
            rejected: mapped.filter((w: Withdrawal) => w.status === "REJECTED").length,
            completed: mapped.filter((w: Withdrawal) => w.status === "COMPLETED").length,
            totalAmount: mapped.reduce((sum: number, w: Withdrawal) => sum + w.amount, 0),
          });
      } else {
        toast.error(data.error || "Failed to load withdrawals");
      }
    } catch (error) {
      console.error("Error fetching withdrawals:", error);
      toast.error("Failed to load withdrawals");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof WithdrawalFilters, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const applyFilters = () => {
    fetchWithdrawals();
  };

  const resetFilters = () => {
    setFilters({
      status: "",
      network: "",
      search: "",
      startDate: "",
      endDate: "",
    });
    fetchWithdrawals();
  };

  const handleStatusUpdate = async (withdrawalId: string, status: "APPROVED" | "REJECTED" | "PROCESSING" | "COMPLETED", transactionHash?: string, adminNotes?: string) => {
    try {
      setActionLoading(withdrawalId);
      const response = await fetch(`/api/admin/withdrawals`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: withdrawalId,
          status,
          txHash: transactionHash || undefined,
          adminNote: adminNotes || undefined,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`Withdrawal ${status.toLowerCase()} successfully`);
        fetchWithdrawals();
        setSelectedWithdrawal(null);
      } else {
        toast.error(data.error || `Failed to update withdrawal`);
      }
    } catch (error) {
      console.error("Error updating withdrawal:", error);
      toast.error("Failed to update withdrawal");
    } finally {
      setActionLoading(null);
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
      case "PENDING":
        return "bg-yellow-500/20 text-yellow-500";
      case "APPROVED":
        return "bg-blue-500/20 text-blue-500";
      case "PROCESSING":
        return "bg-purple-500/20 text-purple-500";
      case "COMPLETED":
        return "bg-success/20 text-success";
      case "REJECTED":
      case "FAILED":
        return "bg-error/20 text-error";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  const getNetworkColor = (network: string) => {
    switch (network.toLowerCase()) {
      case "bitcoin":
      case "btc":
        return "bg-orange-500/10 text-orange-500";
      case "ethereum":
      case "eth":
        return "bg-purple-500/10 text-purple-500";
      case "tron":
      case "trx":
        return "bg-red-500/10 text-red-500";
      case "binance":
      case "bsc":
        return "bg-yellow-500/10 text-yellow-500";
      default:
        return "bg-gray-500/10 text-gray-400";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Withdrawal Management</h1>
          <p className="text-gray-400">Review and process withdrawal requests</p>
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
            onClick={fetchWithdrawals}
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
          <div className="text-sm text-gray-400">Pending</div>
          <div className="text-2xl font-bold text-yellow-500">{stats.pending}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Approved</div>
          <div className="text-2xl font-bold text-blue-500">{stats.approved}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Completed</div>
          <div className="text-2xl font-bold text-success">{stats.completed}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Rejected</div>
          <div className="text-2xl font-bold text-error">{stats.rejected}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Amount</div>
          <div className="text-2xl font-bold">{formatCurrency(stats.totalAmount)}</div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-bold mb-4">Filter Withdrawals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="PROCESSING">Processing</option>
                <option value="COMPLETED">Completed</option>
                <option value="REJECTED">Rejected</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Network</label>
              <select
                value={filters.network}
                onChange={(e) => handleFilterChange("network", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="">All Networks</option>
                <option value="BITCOIN">Bitcoin</option>
                <option value="ETHEREUM">Ethereum</option>
                <option value="TRON">Tron</option>
                <option value="BINANCE">Binance Smart Chain</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Start Date</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange("startDate", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">End Date</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange("endDate", e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search by user email, name, or wallet address"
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

      {/* Withdrawals Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Wallet</th>
                <th className="text-left p-4 font-medium">Amount</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Date</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
                    </div>
                  </td>
                </tr>
              ) : withdrawals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mb-4">
                        <AlertCircle className="h-8 w-8 text-gray-500" />
                      </div>
                      <p className="text-gray-400">No withdrawals found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                withdrawals.map((withdrawal) => (
                  <tr key={withdrawal.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{withdrawal.userName}</p>
                        <p className="text-sm text-gray-400">{withdrawal.userEmail}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <span className={`text-xs px-2 py-1 rounded ${getNetworkColor(withdrawal.network)}`}>
                          {withdrawal.network}
                        </span>
                        <p className="text-sm text-gray-400 mt-1 font-mono truncate max-w-xs">
                          {withdrawal.walletAddress}
                        </p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-bold">{formatCurrency(withdrawal.amount)}</p>
                        <p className="text-sm text-gray-400">Fee: {formatCurrency(withdrawal.fee)}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(withdrawal.status)}`}>
                        {withdrawal.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="text-sm">
                        <p>{formatDate(withdrawal.createdAt)}</p>
                        {withdrawal.updatedAt !== withdrawal.createdAt && (
                          <p className="text-gray-400 text-xs">Updated: {formatDate(withdrawal.updatedAt)}</p>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedWithdrawal(withdrawal)}
                          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {withdrawal.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(withdrawal.id, "APPROVED")}
                              disabled={actionLoading === withdrawal.id}
                              className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition disabled:opacity-50"
                              title="Approve"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(withdrawal.id, "REJECTED")}
                              disabled={actionLoading === withdrawal.id}
                              className="p-2 rounded-lg bg-error/10 text-error hover:bg-error/20 transition disabled:opacity-50"
                              title="Reject"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {withdrawal.status === "APPROVED" && (
                          <button
                            onClick={() => handleStatusUpdate(withdrawal.id, "PROCESSING")}
                            disabled={actionLoading === withdrawal.id}
                            className="p-2 rounded-lg bg-purple-500/10 text-purple-500 hover:bg-purple-500/20 transition disabled:opacity-50"
                            title="Mark as Processing"
                          >
                            <Clock className="h-4 w-4" />
                          </button>
                        )}
                        {withdrawal.status === "PROCESSING" && (
                          <button
                            onClick={() => handleStatusUpdate(withdrawal.id, "COMPLETED")}
                            disabled={actionLoading === withdrawal.id}
                            className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition disabled:opacity-50"
                            title="Mark as Completed"
                          >
                            <CheckCircle className="h-4 w-4" />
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

      {/* Withdrawal Details Modal */}
      {selectedWithdrawal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Withdrawal Details</h2>
                <button
                  onClick={() => setSelectedWithdrawal(null)}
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
                      <p className="font-medium">{selectedWithdrawal.userName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Email</p>
                      <p className="font-medium">{selectedWithdrawal.userEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">User ID</p>
                      <p className="font-mono text-sm">{selectedWithdrawal.userId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Withdrawal ID</p>
                      <p className="font-mono text-sm">{selectedWithdrawal.id}</p>
                    </div>
                  </div>
                </div>

                {/* Transaction Details */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Transaction Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Amount</p>
                      <p className="text-2xl font-bold">{formatCurrency(selectedWithdrawal.amount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Fee</p>
                      <p className="text-lg font-medium">{formatCurrency(selectedWithdrawal.fee)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Total Amount</p>
                      <p className="text-lg font-medium">{formatCurrency(selectedWithdrawal.totalAmount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Network</p>
                      <span className={`px-3 py-1 rounded-full ${getNetworkColor(selectedWithdrawal.network)}`}>
                        {selectedWithdrawal.network}
                      </span>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-gray-400">Wallet Address</p>
                      <p className="font-mono bg-dark-900 p-3 rounded-lg mt-1 break-all">
                        {selectedWithdrawal.walletAddress}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status & Timeline */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Status & Timeline</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Current Status</p>
                        <span className={`text-sm px-3 py-1 rounded-full ${getStatusColor(selectedWithdrawal.status)}`}>
                          {selectedWithdrawal.status}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-400">Created</p>
                        <p className="text-sm">{formatDate(selectedWithdrawal.createdAt)}</p>
                      </div>
                    </div>
                    {selectedWithdrawal.transactionHash && (
                      <div>
                        <p className="text-sm text-gray-400 mb-1">Transaction Hash</p>
                        <p className="font-mono text-sm bg-dark-900 p-3 rounded-lg break-all">
                          {selectedWithdrawal.transactionHash}
                        </p>
                      </div>
                    )}
                    {selectedWithdrawal.adminNotes && (
                      <div>
                        <p className="text-sm text-gray-400 mb-1">Admin Notes</p>
                        <p className="bg-dark-900 p-3 rounded-lg">{selectedWithdrawal.adminNotes}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                {selectedWithdrawal.status === "PENDING" && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleStatusUpdate(selectedWithdrawal.id, "APPROVED")}
                      disabled={actionLoading === selectedWithdrawal.id}
                      className="flex-1 py-3 bg-success/10 text-success rounded-lg hover:bg-success/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="h-5 w-5" />
                      Approve Withdrawal
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedWithdrawal.id, "REJECTED")}
                      disabled={actionLoading === selectedWithdrawal.id}
                      className="flex-1 py-3 bg-error/10 text-error rounded-lg hover:bg-error/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <XCircle className="h-5 w-5" />
                      Reject Withdrawal
                    </button>
                  </div>
                )}
                {selectedWithdrawal.status === "APPROVED" && (
                  <button
                    onClick={() => handleStatusUpdate(selectedWithdrawal.id, "PROCESSING")}
                    disabled={actionLoading === selectedWithdrawal.id}
                    className="w-full py-3 bg-purple-500/10 text-purple-500 rounded-lg hover:bg-purple-500/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Clock className="h-5 w-5" />
                    Mark as Processing
                  </button>
                )}
                {selectedWithdrawal.status === "PROCESSING" && (
                  <button
                    onClick={() => handleStatusUpdate(selectedWithdrawal.id, "COMPLETED")}
                    disabled={actionLoading === selectedWithdrawal.id}
                    className="w-full py-3 bg-success/10 text-success rounded-lg hover:bg-success/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="h-5 w-5" />
                    Mark as Completed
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
