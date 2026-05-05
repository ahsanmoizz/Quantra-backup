"use client";

import { useState, useEffect } from "react";
import { Search, RefreshCw, DollarSign, CheckCircle, XCircle, Filter, ChevronDown, ChevronUp } from "lucide-react";
import toast from "react-hot-toast";

interface TradeItem {
  tradeRecordId: string;
  userId: string;
  userEmail: string;
  userName: string;
  pair: string;
  exchange: string;
  strategy: string;
  direction: string;
  entryPrice: number;
  quantity: number;
  investedAmount: number;
  currentProfit: number;
  status: string;
  createdAt: string;
}

export default function AdminTradeProfitsPage() {
  const [trades, setTrades] = useState<TradeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ACTIVE");
  const [search, setSearch] = useState("");
  const [profitInputs, setProfitInputs] = useState<Record<string, string>>({});
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchTrades();
  }, [statusFilter, page]);

  const fetchTrades = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        status: statusFilter,
        page: page.toString(),
        limit: "25",
        ...(search && { search }),
      });

      const response = await fetch(`/api/admin/trading/profits?${params}`);
      const data = await response.json();

      if (data.success) {
        setTrades(data.trades);
        setTotalPages(data.pagination.pages);
      } else {
        toast.error(data.error || "Failed to load trades");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to load trades");
    } finally {
      setLoading(false);
    }
  };

  const handleAssignProfit = async (tradeRecordId: string) => {
    const profitValue = profitInputs[tradeRecordId];
    if (!profitValue || profitValue === "") {
      toast.error("Please enter a profit amount");
      return;
    }

    const profit = parseFloat(profitValue);
    if (isNaN(profit)) {
      toast.error("Invalid profit value");
      return;
    }

    try {
      setAssigningId(tradeRecordId);
      const response = await fetch("/api/admin/trading/profits", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeRecordId, profit }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        setProfitInputs((prev) => {
          const next = { ...prev };
          delete next[tradeRecordId];
          return next;
        });
        fetchTrades();
      } else {
        toast.error(data.error || "Failed to assign profit");
      }
    } catch (error) {
      toast.error("Failed to assign profit");
    } finally {
      setAssigningId(null);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(amount);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Trade Profit Management</h1>
          <p className="text-gray-400">Assign profits to user trades</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
            {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            onClick={fetchTrades}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Active Trades</div>
          <div className="text-2xl font-bold">{trades.filter((t) => t.status === "ACTIVE").length}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Closed Trades</div>
          <div className="text-2xl font-bold">{trades.filter((t) => t.status === "CLOSED").length}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Invested</div>
          <div className="text-2xl font-bold text-primary-500">{formatCurrency(trades.reduce((s, t) => s + t.investedAmount, 0))}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Profit Given</div>
          <div className="text-2xl font-bold text-success">{formatCurrency(trades.reduce((s, t) => s + t.currentProfit, 0))}</div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass rounded-2xl p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="ALL">All</option>
                <option value="ACTIVE">Active (Pending Profit)</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchTrades()}
                  placeholder="Search user or pair..."
                  className="w-full pl-10 pr-4 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="flex items-end">
              <button onClick={fetchTrades} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trades Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium">User</th>
                <th className="text-left p-4 font-medium">Pair</th>
                <th className="text-left p-4 font-medium">Exchange</th>
                <th className="text-left p-4 font-medium">Direction</th>
                <th className="text-left p-4 font-medium">Invested</th>
                <th className="text-left p-4 font-medium">Current Profit</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Date</th>
                <th className="text-left p-4 font-medium">Assign Profit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto" />
                  </td>
                </tr>
              ) : trades.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-gray-400">No trades found</td>
                </tr>
              ) : (
                trades.map((trade) => (
                  <tr key={trade.tradeRecordId} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      <div className="font-medium">{trade.userName}</div>
                      <div className="text-sm text-gray-400">{trade.userEmail}</div>
                    </td>
                    <td className="p-4 font-medium">{trade.pair}</td>
                    <td className="p-4 text-sm">{trade.exchange}</td>
                    <td className="p-4">
                      <span className={`text-xs px-2 py-1 rounded ${trade.direction === "BUY" || trade.direction === "LONG" ? "bg-success/20 text-success" : "bg-error/20 text-error"}`}>
                        {trade.direction}
                      </span>
                    </td>
                    <td className="p-4 font-bold">{formatCurrency(trade.investedAmount)}</td>
                    <td className="p-4">
                      <span className={`font-bold ${trade.currentProfit > 0 ? "text-success" : trade.currentProfit < 0 ? "text-error" : "text-gray-400"}`}>
                        {trade.currentProfit > 0 ? "+" : ""}{formatCurrency(trade.currentProfit)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs px-3 py-1 rounded-full ${trade.status === "ACTIVE" ? "bg-yellow-500/20 text-yellow-500" : trade.status === "CLOSED" ? "bg-success/20 text-success" : "bg-gray-500/20 text-gray-400"}`}>
                        {trade.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-gray-400">{formatDate(trade.createdAt)}</td>
                    <td className="p-4">
                      {trade.status === "ACTIVE" ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.01"
                            value={profitInputs[trade.tradeRecordId] || ""}
                            onChange={(e) => setProfitInputs((prev) => ({ ...prev, [trade.tradeRecordId]: e.target.value }))}
                            placeholder="Profit $"
                            className="w-24 px-2 py-1.5 bg-dark-800 border border-dark-700 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                          />
                          <button
                            onClick={() => handleAssignProfit(trade.tradeRecordId)}
                            disabled={assigningId === trade.tradeRecordId}
                            className="p-1.5 bg-success/20 text-success rounded-lg hover:bg-success/30 transition disabled:opacity-50"
                            title="Assign Profit"
                          >
                            {assigningId === trade.tradeRecordId ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Settled</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 p-4 border-t border-dark-700">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 bg-dark-800 rounded-lg disabled:opacity-50">Previous</button>
            <span className="px-3 py-1 text-sm text-gray-400">Page {page} of {totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 bg-dark-800 rounded-lg disabled:opacity-50">Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
