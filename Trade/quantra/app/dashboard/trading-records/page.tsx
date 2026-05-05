"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Search, Filter, ChevronDown, ChevronUp, TrendingUp, TrendingDown } from "lucide-react";

const EXCHANGES = [
  { id: "ALL", label: "All Exchanges" },
  { id: "BINANCE", label: "Binance" },
  { id: "OKX", label: "OKX" },
  { id: "BYBIT", label: "Bybit" },
  { id: "KUCOIN", label: "KuCoin" },
];

interface TradingRecord {
  id: string;
  pair: string;
  direction: string;
  price: number;
  quantity: number;
  profit: number;
  date: string;
  exchange: string;
}

interface TradingStats {
  totalTrades: number;
  totalProfit: number;
  winRate: number;
  avgProfitPerTrade: number;
  winCount: number;
  lossCount: number;
}

interface TradingRecordsResponse {
  tradingRecords: TradingRecord[];
  stats: TradingStats;
  availablePairs: string[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export default function TradingRecordsPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tradingData, setTradingData] = useState<TradingRecordsResponse | null>(null);
  const [filters, setFilters] = useState({
    exchange: "ALL",
    direction: "ALL",
    pair: "ALL",
    search: "",
    entries: 10,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  useEffect(() => {
    fetchTradingRecords();
  }, [filters.entries, currentPage, filters.direction, filters.pair, filters.search, filters.exchange]);

  const fetchTradingRecords = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: filters.entries.toString(),
        ...(filters.exchange !== "ALL" && { exchange: filters.exchange }),
        ...(filters.direction !== "ALL" && { direction: filters.direction }),
        ...(filters.pair !== "ALL" && { pair: filters.pair }),
        ...(filters.search && { search: filters.search }),
      });

      const response = await fetch(`/api/trading-records?${params}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch trading records: ${response.status}`);
      }

      const data = await response.json();
      setTradingData(data);
    } catch (err) {
      console.error("Error fetching trading records:", err);
      setError(err instanceof Error ? err.message : "Failed to load trading records");
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: string) => {
    if (!sortConfig || sortConfig.key !== key) {
      return <ChevronDown className="h-4 w-4 opacity-50" />;
    }
    return sortConfig.direction === 'asc'
      ? <ChevronUp className="h-4 w-4" />
      : <ChevronDown className="h-4 w-4" />;
  };

  // Apply client-side sorting if needed
  const getSortedRecords = () => {
    if (!tradingData?.tradingRecords || !sortConfig) {
      return tradingData?.tradingRecords || [];
    }

    return [...tradingData.tradingRecords].sort((a, b) => {
      const aValue = a[sortConfig.key as keyof TradingRecord];
      const bValue = b[sortConfig.key as keyof TradingRecord];

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortConfig.direction === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc'
          ? aValue - bValue
          : bValue - aValue;
      }

      return 0;
    });
  };

  if (loading && !tradingData) {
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
              <Filter className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Trading Records</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button
              onClick={fetchTradingRecords}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!tradingData) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <Filter className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No Trading Data</h3>
            <p className="text-gray-400">Unable to load trading records. Please try again later.</p>
          </div>
        </div>
      </div>
    );
  }

  const { stats, pagination, availablePairs } = tradingData;
  const sortedRecords = getSortedRecords();
  const startRecord = (currentPage - 1) * filters.entries + 1;
  const endRecord = Math.min(currentPage * filters.entries, pagination.total);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Trading Records</h1>
        <p className="text-gray-400">View your complete trading history and performance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Total Trades</div>
          <div className="text-2xl font-bold">{stats.totalTrades}</div>
          <div className="text-sm text-success mt-1">Active trading</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Total Profit</div>
          <div className="text-2xl font-bold">${stats.totalProfit.toFixed(2)}</div>
          <div className={`flex items-center text-sm ${stats.totalProfit >= 0 ? 'text-success' : 'text-error'} mt-1`}>
            <TrendingUp className="h-4 w-4 mr-1" />
            {stats.totalProfit >= 0 ? '+' : ''}{stats.totalProfit.toFixed(2)} USDT
          </div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Win Rate</div>
          <div className="text-2xl font-bold">{stats.winRate.toFixed(1)}%</div>
          <div className="text-sm text-success mt-1">{stats.winCount} wins / {stats.lossCount} losses</div>
        </div>
        <div className="glass rounded-2xl p-6">
          <div className="text-sm text-gray-400">Avg. Profit/Trade</div>
          <div className="text-2xl font-bold">${stats.avgProfitPerTrade.toFixed(2)}</div>
          <div className="text-sm text-success mt-1">Consistent performance</div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Trading History
          </h2>
          <div className="text-sm text-gray-400">
            Showing {startRecord} to {endRecord} of {pagination.total} entries
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          {/* Exchange Filter */}
          <div className="col-span-1 md:col-span-5">
            <label className="block text-sm font-medium mb-2">Exchange</label>
            <div className="flex flex-wrap gap-2">
              {EXCHANGES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  className={`px-4 py-2 rounded-lg font-medium transition ${filters.exchange === ex.id ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
                  onClick={() => handleFilterChange("exchange", ex.id)}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* Direction Filter */}
          <div>
            <label className="block text-sm font-medium mb-2">Direction</label>
            <select
              value={filters.direction}
              onChange={(e) => handleFilterChange("direction", e.target.value)}
              className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
            >
              <option value="ALL">All</option>
              <option value="BUY">Buy</option>
              <option value="SELL">Sell</option>
            </select>
          </div>

          {/* Pair Filter */}
          <div>
            <label className="block text-sm font-medium mb-2">Trading Pair</label>
            <select
              value={filters.pair}
              onChange={(e) => handleFilterChange("pair", e.target.value)}
              className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
            >
              {availablePairs.map(pair => (
                <option key={pair} value={pair}>{pair === "ALL" ? "All Pairs" : pair}</option>
              ))}
            </select>
          </div>

          {/* Entries Filter */}
          <div>
            <label className="block text-sm font-medium mb-2">Show Entries</label>
            <select
              value={filters.entries}
              onChange={(e) => handleFilterChange("entries", parseInt(e.target.value))}
              className="w-full px-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-sm font-medium mb-2">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => handleFilterChange("search", e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                placeholder="Search pair or ID..."
              />
            </div>
          </div>
        </div>

        {/* Trading Records Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-700">
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("id")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    S.No {getSortIcon("id")}
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("pair")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    Trading Pair {getSortIcon("pair")}
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("direction")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    Buy In/Sell {getSortIcon("direction")}
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("price")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    Price (USDT) {getSortIcon("price")}
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("quantity")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    Quantity {getSortIcon("quantity")}
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("profit")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    Profit (USDT) {getSortIcon("profit")}
                  </button>
                </th>
                <th className="py-3 px-4 text-left">
                  <button
                    onClick={() => handleSort("date")}
                    className="flex items-center gap-1 font-medium hover:text-primary-500 transition"
                  >
                    Date {getSortIcon("date")}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center">
                    <div className="flex justify-center">
                      <div className="h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  </td>
                </tr>
              ) : sortedRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center">
                    <div className="text-gray-400">No trading records found</div>
                  </td>
                </tr>
              ) : (
                sortedRecords.map((record) => (
                  <tr key={record.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                    <td className="py-3 px-4">
                      <div className="font-mono">{record.id.slice(0, 8)}...</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">{record.pair}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded ${record.direction === "BUY" ? "bg-success/20 text-success" : "bg-error/20 text-error"}`}>
                        {record.direction === "BUY" ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {record.direction}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold">${record.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div>{record.quantity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className={`font-semibold ${record.profit >= 0 ? "text-success" : "text-error"}`}>
                        ${record.profit >= 0 ? "+" : ""}{record.profit.toFixed(2)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm">{record.date}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col md:flex-row justify-between items-center mt-6 pt-6 border-t border-dark-700">
          <div className="text-sm text-gray-400 mb-4 md:mb-0">
            Showing {startRecord} to {endRecord} of {pagination.total} entries
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                let pageNum;
                if (pagination.pages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= pagination.pages - 2) {
                  pageNum = pagination.pages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-8 w-8 rounded-lg transition ${currentPage === pageNum ? 'bg-primary-500 text-white' : 'bg-dark-800 hover:bg-dark-700'}`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(pagination.pages, prev + 1))}
              disabled={currentPage === pagination.pages}
              className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
