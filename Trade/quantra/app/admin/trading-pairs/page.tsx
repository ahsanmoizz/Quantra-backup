"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp,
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
  BarChart3,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Star,
  Percent,
} from "lucide-react";
import toast from "react-hot-toast";

interface TradingPair {
  id: string;
  symbol: string;
  baseCurrency: string;
  quoteCurrency: string;
  name: string;
  description: string;
  currentPrice: number;
  priceChange24h: number;
  priceChangePercent24h: number;
  volume24h: number;
  marketCap: number;
  isActive: boolean;
  isFeatured: boolean;
  minTradeAmount: number;
  maxTradeAmount: number;
  feePercentage: number;
  pricePrecision: number;
  amountPrecision: number;
  lastUpdated: string;
  createdAt: string;
}

interface TradingPairStats {
  totalPairs: number;
  activePairs: number;
  featuredPairs: number;
  totalVolume24h: number;
  totalMarketCap: number;
  averageFeePercentage: number;
  topGainers: Array<{
    symbol: string;
    name: string;
    priceChangePercent24h: number;
    currentPrice: number;
  }>;
  topLosers: Array<{
    symbol: string;
    name: string;
    priceChangePercent24h: number;
    currentPrice: number;
  }>;
}

export default function AdminTradingPairsPage() {
  const [pairs, setPairs] = useState<TradingPair[]>([]);
  const [stats, setStats] = useState<TradingPairStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [featuredFilter, setFeaturedFilter] = useState<string>("all");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPair, setSelectedPair] = useState<TradingPair | null>(null);
  const [priceManuallyEdited, setPriceManuallyEdited] = useState(false);
  const [formData, setFormData] = useState({
    symbol: "",
    baseCurrency: "",
    quoteCurrency: "",
    name: "",
    description: "",
    currentPrice: 0,
    minTradeAmount: 0,
    maxTradeAmount: 0,
    feePercentage: 0.1,
    pricePrecision: 2,
    amountPrecision: 6,
    isActive: true,
    isFeatured: false,
  });

  const parseSymbol = (symbol: string) => {
    const raw = symbol.trim().toUpperCase();
    const parts = raw.split("/");
    if (parts.length !== 2) return { baseCurrency: "", quoteCurrency: "" };
    const baseCurrency = parts[0].trim();
    const quoteCurrency = parts[1].trim();
    return {
      baseCurrency,
      quoteCurrency,
    };
  };

  const toApiPayload = (data: typeof formData) => {
    const symbol = data.symbol.trim().toUpperCase();
    // Current backend schema expects: symbol, exchange, strategy, minInvestment, currentPrice, isActive, isFavorite
    return {
      symbol,
      exchange: "BINANCE",
      strategy: "CYCLE",
      minInvestment: Number(data.minTradeAmount || 0),
      currentPrice: Number(data.currentPrice || 0),
      isActive: data.isActive,
      isFavorite: data.isFeatured,
    };
  };

  // Auto-fetch live price whenever the admin types a symbol in the add/edit modal.
  useEffect(() => {
    const modalOpen = showAddModal || showEditModal;
    const symbol = formData.symbol.trim();
    if (!modalOpen || !symbol) return;

    const timer = setTimeout(async () => {
      try {
        // Always normalize and backfill base/quote fields from symbol
        const parsed = parseSymbol(symbol);
        setFormData((prev) => ({
          ...prev,
          symbol: symbol.toUpperCase(),
          baseCurrency: parsed.baseCurrency || prev.baseCurrency,
          quoteCurrency: parsed.quoteCurrency || prev.quoteCurrency,
        }));

        if (priceManuallyEdited) return;

        const resp = await fetch(
          `/api/admin/trading-pairs/market-price?symbol=${encodeURIComponent(symbol)}`,
          { cache: "no-store" }
        );
        const data = await resp.json().catch(() => null);
        if (resp.ok && data?.success && typeof data?.price === "number" && data.price > 0) {
          setFormData((prev) => ({ ...prev, currentPrice: data.price }));
        }
      } catch (err) {
        console.error("Failed to auto-fetch market price", err);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [formData.symbol, showAddModal, showEditModal, priceManuallyEdited]);

  useEffect(() => {
    fetchTradingPairs();
    fetchTradingPairStats();
  }, []);

  const fetchTradingPairs = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/trading-pairs");
      if (!response.ok) {
        throw new Error("Failed to fetch trading pairs");
      }

      const data = await response.json();
      if (data.success) {
        const uiPairs = (data.pairs || []).map((pair: any) => {
          const symbol = String(pair.symbol || "");
          const parsed = parseSymbol(symbol);
          const currentPrice = Number(pair.currentPrice || 0);
          const minInvestment = Number(pair.minInvestment || 0);
          return {
            id: String(pair.id),
            symbol,
            baseCurrency: parsed.baseCurrency,
            quoteCurrency: parsed.quoteCurrency,
            name: symbol,
            description: `${pair.exchange || ""} ${pair.strategy || ""}`.trim(),
            currentPrice,
            priceChange24h: 0,
            priceChangePercent24h: 0,
            volume24h: 0,
            marketCap: 0,
            isActive: Boolean(pair.isActive),
            isFeatured: Boolean(pair.isFavorite),
            minTradeAmount: minInvestment,
            maxTradeAmount: 0,
            feePercentage: 0.1,
            pricePrecision: 2,
            amountPrecision: 6,
            lastUpdated: pair.updatedAt ? String(pair.updatedAt) : "",
            createdAt: pair.createdAt ? String(pair.createdAt) : "",
          } as TradingPair;
        });
        setPairs(uiPairs);
      } else {
        toast.error(data.error || "Failed to load trading pairs");
      }
    } catch (error) {
      console.error("Error fetching trading pairs:", error);
      toast.error("Failed to load trading pairs");
    } finally {
      setLoading(false);
    }
  };

  const fetchTradingPairStats = async () => {
    try {
      const response = await fetch("/api/admin/trading-pairs/stats");
      if (!response.ok) {
        throw new Error("Failed to fetch trading pair stats");
      }

      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Error fetching trading pair stats:", error);
    }
  };

  const handleAddPair = async () => {
    try {
      const payload = toApiPayload(formData);

      if (!payload.symbol || !payload.symbol.includes("/")) {
        toast.error("Please enter symbol like BTC/USDT");
        return;
      }
      if (!payload.minInvestment || payload.minInvestment <= 0) {
        toast.error("Please enter a valid Min Trade Amount");
        return;
      }
      if (!payload.currentPrice || payload.currentPrice <= 0) {
        toast.error("Current price is missing. Please wait for auto-fill or enter manually.");
        return;
      }

      const response = await fetch("/api/admin/trading-pairs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Trading pair added successfully");
        setShowAddModal(false);
        resetForm();
        fetchTradingPairs();
        fetchTradingPairStats();
      } else {
        toast.error(data.error || "Failed to add trading pair");
      }
    } catch (error) {
      console.error("Error adding trading pair:", error);
      toast.error("Failed to add trading pair");
    }
  };

  const handleUpdatePair = async () => {
    if (!selectedPair) return;

    try {
      const payload = toApiPayload(formData);
      if (!payload.symbol || !payload.symbol.includes("/")) {
        toast.error("Please enter symbol like BTC/USDT");
        return;
      }
      if (!payload.minInvestment || payload.minInvestment <= 0) {
        toast.error("Please enter a valid Min Trade Amount");
        return;
      }
      if (!payload.currentPrice || payload.currentPrice <= 0) {
        toast.error("Current price is missing. Please wait for auto-fill or enter manually.");
        return;
      }

      const response = await fetch(`/api/admin/trading-pairs/${selectedPair.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Trading pair updated successfully");
        setShowEditModal(false);
        resetForm();
        fetchTradingPairs();
        fetchTradingPairStats();
      } else {
        toast.error(data.error || "Failed to update trading pair");
      }
    } catch (error) {
      console.error("Error updating trading pair:", error);
      toast.error("Failed to update trading pair");
    }
  };

  const handleDeletePair = async () => {
    if (!selectedPair) return;

    try {
      const response = await fetch(`/api/admin/trading-pairs/${selectedPair.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Trading pair deleted successfully");
        setShowDeleteModal(false);
        fetchTradingPairs();
        fetchTradingPairStats();
      } else {
        toast.error(data.error || "Failed to delete trading pair");
      }
    } catch (error) {
      console.error("Error deleting trading pair:", error);
      toast.error("Failed to delete trading pair");
    }
  };

  const handleToggleStatus = async (pair: TradingPair) => {
    try {
      const response = await fetch(`/api/admin/trading-pairs/${pair.id}/toggle-status`, {
        method: "PUT",
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`Trading pair ${pair.isActive ? "deactivated" : "activated"}`);
        fetchTradingPairs();
        fetchTradingPairStats();
      } else {
        toast.error(data.error || "Failed to toggle status");
      }
    } catch (error) {
      console.error("Error toggling status:", error);
      toast.error("Failed to toggle status");
    }
  };

  const handleToggleFeatured = async (pair: TradingPair) => {
    try {
      const response = await fetch(`/api/admin/trading-pairs/${pair.id}/toggle-featured`, {
        method: "PUT",
      });

      const data = await response.json();
      if (data.success) {
        toast.success(`Trading pair ${pair.isFeatured ? "removed from featured" : "added to featured"}`);
        fetchTradingPairs();
        fetchTradingPairStats();
      } else {
        toast.error(data.error || "Failed to toggle featured status");
      }
    } catch (error) {
      console.error("Error toggling featured status:", error);
      toast.error("Failed to toggle featured status");
    }
  };

  const resetForm = () => {
    setFormData({
      symbol: "",
      baseCurrency: "",
      quoteCurrency: "",
      name: "",
      description: "",
      currentPrice: 0,
      minTradeAmount: 0,
      maxTradeAmount: 0,
      feePercentage: 0.1,
      pricePrecision: 2,
      amountPrecision: 6,
      isActive: true,
      isFeatured: false,
    });
    setPriceManuallyEdited(false);
    setSelectedPair(null);
  };

  const openEditModal = (pair: TradingPair) => {
    setSelectedPair(pair);
    setFormData({
      symbol: pair.symbol,
      baseCurrency: pair.baseCurrency,
      quoteCurrency: pair.quoteCurrency,
      name: pair.name,
      description: pair.description,
      currentPrice: pair.currentPrice,
      minTradeAmount: pair.minTradeAmount,
      maxTradeAmount: pair.maxTradeAmount,
      feePercentage: pair.feePercentage,
      pricePrecision: pair.pricePrecision,
      amountPrecision: pair.amountPrecision,
      isActive: pair.isActive,
      isFeatured: pair.isFeatured,
    });
    setPriceManuallyEdited(false);
    setShowEditModal(true);
  };

  const openDeleteModal = (pair: TradingPair) => {
    setSelectedPair(pair);
    setShowDeleteModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  const formatPercent = (num: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num / 100);
  };

  const filteredPairs = pairs.filter((pair) => {
    const matchesSearch =
      pair.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.baseCurrency.toLowerCase().includes(searchQuery.toLowerCase()) ||
      pair.quoteCurrency.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" && pair.isActive) ||
      (statusFilter === "inactive" && !pair.isActive);

    const matchesFeatured = featuredFilter === "all" ||
      (featuredFilter === "featured" && pair.isFeatured) ||
      (featuredFilter === "not-featured" && !pair.isFeatured);

    return matchesSearch && matchesStatus && matchesFeatured;
  });

  if (loading && !pairs.length) {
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
          <h1 className="text-2xl font-bold">Trading Pairs Management</h1>
          <p className="text-gray-400">Manage cryptocurrency trading pairs and market data</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={fetchTradingPairs}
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
            Add Trading Pair
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Pairs */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4">
            <BarChart3 className="h-6 w-6 text-blue-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatNumber(stats?.totalPairs || 0)}</h3>
          <p className="text-gray-400">Total Pairs</p>
          <div className="mt-4 text-sm text-gray-400">
            <div className="flex justify-between">
              <span>Active: {formatNumber(stats?.activePairs || 0)}</span>
              <span>Featured: {formatNumber(stats?.featuredPairs || 0)}</span>
            </div>
          </div>
        </div>

        {/* 24h Volume */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
            <TrendingUp className="h-6 w-6 text-green-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.totalVolume24h || 0)}</h3>
          <p className="text-gray-400">24h Volume</p>
        </div>

        {/* Market Cap */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-4">
            <DollarSign className="h-6 w-6 text-purple-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatCurrency(stats?.totalMarketCap || 0)}</h3>
          <p className="text-gray-400">Total Market Cap</p>
        </div>

        {/* Average Fee */}
        <div className="glass rounded-2xl p-6">
          <div className="h-12 w-12 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-4">
            <Percent className="h-6 w-6 text-yellow-500" />
          </div>
          <h3 className="text-2xl font-bold">{formatPercent(stats?.averageFeePercentage || 0)}</h3>
          <p className="text-gray-400">Average Fee</p>
        </div>
      </div>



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
              placeholder="Search by symbol, name, or currency..."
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
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-gray-400" />
              <select
                value={featuredFilter}
                onChange={(e) => setFeaturedFilter(e.target.value)}
                className="px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="all">All Pairs</option>
                <option value="featured">Featured Only</option>
                <option value="not-featured">Not Featured</option>
              </select>
            </div>
          </div>
        </div>

        {/* Trading Pairs Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-700">
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Symbol</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Name</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Price</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">24h Change</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Volume</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Status</th>
                <th className="py-3 px-4 text-left text-sm font-medium text-gray-400">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPairs.length > 0 ? (
                filteredPairs.map((pair) => (
                  <tr key={pair.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="py-4 px-4">
                      <div className="font-medium">{pair.symbol}</div>
                      <div className="text-sm text-gray-400">{pair.baseCurrency}/{pair.quoteCurrency}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">{pair.name}</div>
                      <div className="text-sm text-gray-400 truncate max-w-xs">{pair.description}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">{formatCurrency(pair.currentPrice)}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className={`font-medium ${pair.priceChangePercent24h >= 0 ? "text-success" : "text-error"}`}>
                        {pair.priceChangePercent24h >= 0 ? "+" : ""}{pair.priceChangePercent24h.toFixed(2)}%
                      </div>
                      <div className="text-sm text-gray-400">
                        {formatCurrency(pair.priceChange24h)}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium">{formatCurrency(pair.volume24h)}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-col gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${pair.isActive ? "bg-success/20 text-success" : "bg-error/20 text-error"}`}>
                          {pair.isActive ? (
                            <>
                              <CheckCircle className="h-3 w-3" />
                              Active
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3 w-3" />
                              Inactive
                            </>
                          )}
                        </span>
                        {pair.isFeatured && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-yellow-500/20 text-yellow-500">
                            <Star className="h-3 w-3" />
                            Featured
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleStatus(pair)}
                          className={`p-2 rounded-lg ${pair.isActive ? "bg-error/10 hover:bg-error/20 text-error" : "bg-success/10 hover:bg-success/20 text-success"}`}
                          title={pair.isActive ? "Deactivate" : "Activate"}
                        >
                          {pair.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={() => handleToggleFeatured(pair)}
                          className={`p-2 rounded-lg ${pair.isFeatured ? "bg-gray-500/10 hover:bg-gray-500/20 text-gray-400" : "bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-500"}`}
                          title={pair.isFeatured ? "Remove from featured" : "Add to featured"}
                        >
                          <Star className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(pair)}
                          className="p-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-500"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(pair)}
                          className="p-2 rounded-lg bg-error/10 hover:bg-error/20 text-error"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <BarChart3 className="h-12 w-12 text-gray-500 mb-4" />
                      <p className="text-gray-400">No trading pairs found</p>
                      <p className="text-sm text-gray-500 mt-2">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 overflow-y-auto z-50">
          <div className="min-h-full flex items-start justify-center p-4 py-8">
            <div className="glass rounded-2xl p-6 w-full max-w-md max-h-[calc(100vh-4rem)] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">Add New Trading Pair</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Symbol *</label>
                <input
                  type="text"
                  value={formData.symbol}
                  onChange={(e) => {
                    setPriceManuallyEdited(false);
                    setFormData({ ...formData, symbol: e.target.value });
                  }}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="BTC/USDT"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Base Currency *</label>
                  <input
                    type="text"
                    value={formData.baseCurrency}
                    onChange={(e) => setFormData({ ...formData, baseCurrency: e.target.value })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="BTC"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Quote Currency *</label>
                  <input
                    type="text"
                    value={formData.quoteCurrency}
                    onChange={(e) => setFormData({ ...formData, quoteCurrency: e.target.value })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="USDT"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="Bitcoin / Tether"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="Bitcoin trading pair with Tether stablecoin"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Current Price (USD) *</label>
                <input
                  type="number"
                  value={formData.currentPrice}
                  onChange={(e) => {
                    setPriceManuallyEdited(true);
                    setFormData({ ...formData, currentPrice: parseFloat(e.target.value) });
                  }}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  placeholder="50000.00"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Min Trade Amount</label>
                  <input
                    type="number"
                    value={formData.minTradeAmount}
                    onChange={(e) => setFormData({ ...formData, minTradeAmount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="0.001"
                    step="0.000001"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Max Trade Amount</label>
                  <input
                    type="number"
                    value={formData.maxTradeAmount}
                    onChange={(e) => setFormData({ ...formData, maxTradeAmount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="100"
                    step="0.01"
                    min="0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Fee Percentage (%)</label>
                  <input
                    type="number"
                    value={formData.feePercentage}
                    onChange={(e) => setFormData({ ...formData, feePercentage: parseFloat(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="0.1"
                    step="0.01"
                    min="0"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Price Precision</label>
                  <input
                    type="number"
                    value={formData.pricePrecision}
                    onChange={(e) => setFormData({ ...formData, pricePrecision: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    placeholder="2"
                    step="1"
                    min="0"
                    max="8"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm">Active</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm">Featured</span>
                </label>
              </div>
            </div>
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-3 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddPair}
                className="flex-1 px-4 py-3 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition"
              >
                Add Trading Pair
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedPair && (
        <div className="fixed inset-0 bg-black/50 overflow-y-auto z-50">
          <div className="min-h-full flex items-start justify-center p-4 py-8">
            <div className="glass rounded-2xl p-6 w-full max-w-md max-h-[calc(100vh-4rem)] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">Edit Trading Pair</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Symbol *</label>
                <input
                  type="text"
                  value={formData.symbol}
                  onChange={(e) => {
                    setPriceManuallyEdited(false);
                    setFormData({ ...formData, symbol: e.target.value });
                  }}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Base Currency *</label>
                  <input
                    type="text"
                    value={formData.baseCurrency}
                    onChange={(e) => setFormData({ ...formData, baseCurrency: e.target.value })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Quote Currency *</label>
                  <input
                    type="text"
                    value={formData.quoteCurrency}
                    onChange={(e) => setFormData({ ...formData, quoteCurrency: e.target.value })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Current Price (USD) *</label>
                <input
                  type="number"
                  value={formData.currentPrice}
                  onChange={(e) => {
                    setPriceManuallyEdited(true);
                    setFormData({ ...formData, currentPrice: parseFloat(e.target.value) });
                  }}
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                  step="0.01"
                  min="0"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Min Trade Amount</label>
                  <input
                    type="number"
                    value={formData.minTradeAmount}
                    onChange={(e) => setFormData({ ...formData, minTradeAmount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    step="0.000001"
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Max Trade Amount</label>
                  <input
                    type="number"
                    value={formData.maxTradeAmount}
                    onChange={(e) => setFormData({ ...formData, maxTradeAmount: parseFloat(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    step="0.01"
                    min="0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Fee Percentage (%)</label>
                  <input
                    type="number"
                    value={formData.feePercentage}
                    onChange={(e) => setFormData({ ...formData, feePercentage: parseFloat(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    step="0.01"
                    min="0"
                    max="100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Price Precision</label>
                  <input
                    type="number"
                    value={formData.pricePrecision}
                    onChange={(e) => setFormData({ ...formData, pricePrecision: parseInt(e.target.value) })}
                    className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                    step="1"
                    min="0"
                    max="8"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm">Active</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                    className="rounded border-dark-700 bg-dark-800 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm">Featured</span>
                </label>
              </div>
            </div>
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-3 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdatePair}
                className="flex-1 px-4 py-3 bg-gradient-neon text-white font-semibold rounded-lg hover:opacity-90 transition"
              >
                Update Trading Pair
              </button>
            </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && selectedPair && (
        <div className="fixed inset-0 bg-black/50 overflow-y-auto z-50">
          <div className="min-h-full flex items-start justify-center p-4 py-8">
            <div className="glass rounded-2xl p-6 w-full max-w-md max-h-[calc(100vh-4rem)] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">Delete Trading Pair</h2>
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-error/10 border border-error/30">
                <p className="text-error font-medium">Warning: This action cannot be undone!</p>
                <p className="text-sm text-gray-400 mt-2">
                  Deleting this trading pair will remove it from the platform and all associated data.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-dark-800/50">
                <p className="font-medium">{selectedPair.name} ({selectedPair.symbol})</p>
                <p className="text-sm text-gray-400 mt-1">
                  {selectedPair.baseCurrency}/{selectedPair.quoteCurrency} • {formatCurrency(selectedPair.currentPrice)}
                </p>
              </div>
            </div>
            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-3 bg-dark-800 rounded-lg hover:bg-dark-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDeletePair}
                className="flex-1 px-4 py-3 bg-error text-white font-semibold rounded-lg hover:opacity-90 transition"
              >
                Delete Trading Pair
              </button>
            </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
