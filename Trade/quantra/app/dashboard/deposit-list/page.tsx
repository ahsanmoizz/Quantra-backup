"use client";

import { useState, useEffect } from "react";
import { List, Search, Filter, DollarSign, Clock, CheckCircle, XCircle, AlertCircle, RefreshCw } from "lucide-react";

interface DepositRecord {
  id: string;
  amount: number;
  network: string;
  txHash: string | null;
  proofImage: string | null;
  status: string; // PENDING, APPROVED, REJECTED
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DepositStats {
  totalDeposited: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalDeposits: number;
}

export default function DepositListPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [stats, setStats] = useState<DepositStats>({
    totalDeposited: 0,
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalDeposits: 0,
  });
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchDeposits();
  }, []);

  const fetchDeposits = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/deposits");
      if (!response.ok) throw new Error(`Failed to fetch deposits: ${response.status}`);
      const data = await response.json();
      if (data.success) {
        setDeposits(data.deposits || []);
        if (data.stats) setStats(data.stats);
      } else {
        throw new Error(data.error || "Failed to load deposits");
      }
    } catch (err) {
      console.error("Error fetching deposits:", err);
      setError(err instanceof Error ? err.message : "Failed to load deposit history");
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED": return <CheckCircle className="h-5 w-5 text-success" />;
      case "PENDING": return <Clock className="h-5 w-5 text-yellow-500" />;
      case "REJECTED": return <XCircle className="h-5 w-5 text-error" />;
      default: return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      APPROVED: "bg-success/20 text-success",
      PENDING: "bg-yellow-500/20 text-yellow-500",
      REJECTED: "bg-error/20 text-error",
    };
    return (
      <span className={`px-3 py-1 text-xs rounded-full font-medium flex items-center gap-1.5 w-fit ${styles[status] || "bg-gray-500/20 text-gray-400"}`}>
        {getStatusIcon(status)}
        {status}
      </span>
    );
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(amount);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  const filteredDeposits = deposits.filter((deposit) => {
    if (filter !== "all" && deposit.status !== filter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        (deposit.txHash?.toLowerCase().includes(q) ?? false) ||
        deposit.network.toLowerCase().includes(q) ||
        deposit.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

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
              <List className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Deposit History</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchDeposits}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Deposit List</h1>
          <p className="text-gray-400">View your deposit history and transaction status</p>
        </div>
        <button onClick={fetchDeposits} className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold">{stats.totalDeposits}</div>
          <div className="text-sm text-gray-400">Total Deposits</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-success">
            {formatCurrency(stats.totalDeposited)}
          </div>
          <div className="text-sm text-gray-400">Approved ({stats.approvedCount})</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-yellow-500">
            {stats.pendingCount}
          </div>
          <div className="text-sm text-gray-400">Pending</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-2xl font-bold text-error">
            {stats.rejectedCount}
          </div>
          <div className="text-sm text-gray-400">Rejected</div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-gray-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-dark-800 border border-dark-700 rounded-lg px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
            >
              <option value="all">All Status</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by TX hash or network..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-lg pl-10 pr-4 py-2 text-sm focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Deposit Table */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Deposit History</h2>

        {filteredDeposits.length === 0 ? (
          <div className="text-center py-12">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No Deposits Found</h3>
            <p className="text-gray-400">
              {searchQuery || filter !== "all"
                ? "No deposits match your search criteria."
                : "You haven't made any deposits yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="py-3 px-4 text-left text-sm font-medium">Amount</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Network</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">TX Hash</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Date</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Updated</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Status</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Note</th>
                </tr>
              </thead>
              <tbody>
                {filteredDeposits.map((deposit) => (
                  <tr key={deposit.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                    <td className="py-3 px-4 font-semibold">{formatCurrency(deposit.amount)}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 text-xs rounded bg-primary-500/10 text-primary-400 font-mono">
                        {deposit.network}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-sm text-gray-400 truncate max-w-[180px] block" title={deposit.txHash || "N/A"}>
                        {deposit.txHash || "—"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-400">{formatDate(deposit.createdAt)}</td>
                    <td className="py-3 px-4 text-sm text-gray-400">{formatDate(deposit.updatedAt)}</td>
                    <td className="py-3 px-4">{getStatusBadge(deposit.status)}</td>
                    <td className="py-3 px-4 text-sm text-gray-400 max-w-[150px] truncate" title={deposit.adminNote || ""}>
                      {deposit.adminNote || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
