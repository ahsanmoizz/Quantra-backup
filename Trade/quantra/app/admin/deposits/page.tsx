"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Eye,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";

interface Deposit {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  amount: number;
  network: string;
  txHash: string;
  proofImage?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

interface DepositFilters {
  status: string;
  search: string;
  startDate: string;
  endDate: string;
}

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DepositFilters>({
    status: "",
    search: "",
    startDate: "",
    endDate: "",
  });
  const [selectedDeposit, setSelectedDeposit] = useState<Deposit | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    totalAmount: 0,
  });

  useEffect(() => {
    fetchDeposits();
  }, []);

  const fetchDeposits = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("search", filters.search);
      if (filters.startDate) params.append("startDate", filters.startDate);
      if (filters.endDate) params.append("endDate", filters.endDate);

      const response = await fetch(`/api/admin/deposits?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch deposits");

      const data = await response.json();
      if (data.success) {
        setDeposits(data.deposits);
        setStats(data.stats);
      } else {
        toast.error(data.error || "Failed to load deposits");
      }
    } catch (error) {
      console.error("Error fetching deposits:", error);
      toast.error("Failed to load deposits");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof DepositFilters, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const applyFilters = () => {
    fetchDeposits();
  };

  const resetFilters = () => {
    setFilters({
      status: "",
      search: "",
      startDate: "",
      endDate: "",
    });
    fetchDeposits();
  };

  const handleStatusUpdate = async (depositId: string, status: "APPROVED" | "REJECTED") => {
    try {
      setActionLoading(depositId);
      const response = await fetch("/api/admin/deposits", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: depositId,
          status,
          adminNote: adminNote || undefined,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message || `Deposit ${status.toLowerCase()} successfully`);
        fetchDeposits();
        setSelectedDeposit(null);
        setAdminNote("");
      } else {
        toast.error(data.error || "Failed to update deposit");
      }
    } catch (error) {
      console.error("Error updating deposit:", error);
      toast.error("Failed to update deposit");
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
        return "bg-success/20 text-success";
      case "REJECTED":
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
          <h1 className="text-2xl font-bold">Deposit Management</h1>
          <p className="text-gray-400">Review and approve deposit requests</p>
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
            onClick={fetchDeposits}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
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
          <div className="text-2xl font-bold text-success">{stats.approved}</div>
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
          <h3 className="text-lg font-bold mb-4">Filter Deposits</h3>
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
                <option value="REJECTED">Rejected</option>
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
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search by email or name"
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

      {/* Deposits Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Network</th>
                <th className="text-left p-4 font-medium">Amount</th>
                <th className="text-left p-4 font-medium">Transaction</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Date</th>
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
              ) : deposits.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mb-4">
                        <RefreshCw className="h-8 w-8 text-gray-500" />
                      </div>
                      <p className="text-gray-400">No deposits found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                deposits.map((deposit) => (
                  <tr key={deposit.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{deposit.userName}</p>
                        <p className="text-sm text-gray-400">{deposit.userEmail}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-2 py-1 rounded ${getNetworkColor(deposit.network)}`}>
                        {deposit.network}
                      </span>
                    </td>
                    <td className="p-4 font-bold">{formatCurrency(deposit.amount)}</td>
                    <td className="p-4">
                      <p className="font-mono text-sm truncate max-w-[150px]">{deposit.txHash}</p>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${getStatusColor(deposit.status)}`}>
                        {deposit.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm">{formatDate(deposit.createdAt)}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedDeposit(deposit);
                            setAdminNote("");
                          }}
                          className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {deposit.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(deposit.id, "APPROVED")}
                              disabled={actionLoading === deposit.id}
                              className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition disabled:opacity-50"
                              title="Approve"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedDeposit(deposit);
                                setAdminNote("");
                              }}
                              disabled={actionLoading === deposit.id}
                              className="p-2 rounded-lg bg-error/10 text-error hover:bg-error/20 transition disabled:opacity-50"
                              title="Reject"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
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

      {/* Deposit Details Modal */}
      {selectedDeposit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">Deposit Details</h2>
                <button
                  onClick={() => {
                    setSelectedDeposit(null);
                    setAdminNote("");
                  }}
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
                      <p className="font-medium">{selectedDeposit.userName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Email</p>
                      <p className="font-medium">{selectedDeposit.userEmail}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">User ID</p>
                      <p className="font-mono text-sm">{selectedDeposit.userId}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Deposit ID</p>
                      <p className="font-mono text-sm">{selectedDeposit.id}</p>
                    </div>
                  </div>
                </div>

                {/* Transaction Details */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Transaction Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-400">Amount</p>
                      <p className="text-2xl font-bold">{formatCurrency(selectedDeposit.amount)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400">Network</p>
                      <span className={`px-3 py-1 rounded-full ${getNetworkColor(selectedDeposit.network)}`}>
                        {selectedDeposit.network}
                      </span>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-gray-400">Transaction Hash</p>
                      <p className="font-mono bg-dark-900 p-3 rounded-lg mt-1 break-all">{selectedDeposit.txHash}</p>
                    </div>
                    {selectedDeposit.proofImage && (
                      <div className="md:col-span-2">
                        <p className="text-sm text-gray-400 mb-2">Proof Image</p>
                        <a
                          href={selectedDeposit.proofImage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-primary-500 hover:text-primary-400"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View Proof Image
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status & Timeline */}
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <h3 className="font-bold mb-3">Status & Timeline</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Current Status</p>
                      <span className={`text-sm px-3 py-1 rounded-full ${getStatusColor(selectedDeposit.status)}`}>
                        {selectedDeposit.status}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-400">Created</p>
                      <p className="text-sm">{formatDate(selectedDeposit.createdAt)}</p>
                    </div>
                  </div>
                  {selectedDeposit.adminNote && (
                    <div className="mt-4">
                      <p className="text-sm text-gray-400 mb-1">Admin Note</p>
                      <p className="bg-dark-900 p-3 rounded-lg">{selectedDeposit.adminNote}</p>
                    </div>
                  )}
                </div>

                {/* Admin Note Input */}
                {selectedDeposit.status === "PENDING" && (
                  <div className="p-4 rounded-lg bg-dark-800/50">
                    <h3 className="font-bold mb-3">Admin Note (optional)</h3>
                    <textarea
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Add a note for the user..."
                      className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm resize-none"
                      rows={2}
                    />
                  </div>
                )}

                {/* Action Buttons */}
                {selectedDeposit.status === "PENDING" && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleStatusUpdate(selectedDeposit.id, "APPROVED")}
                      disabled={actionLoading === selectedDeposit.id}
                      className="flex-1 py-3 bg-success/10 text-success rounded-lg hover:bg-success/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="h-5 w-5" />
                      Approve Deposit
                    </button>
                    <button
                      onClick={() => handleStatusUpdate(selectedDeposit.id, "REJECTED")}
                      disabled={actionLoading === selectedDeposit.id}
                      className="flex-1 py-3 bg-error/10 text-error rounded-lg hover:bg-error/20 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <XCircle className="h-5 w-5" />
                      Reject Deposit
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
