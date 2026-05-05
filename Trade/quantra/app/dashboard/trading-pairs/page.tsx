"use client";

import { useState, useEffect } from "react";
import { Search, Star, Filter, Loader, AlertTriangle, RefreshCw, X, TrendingUp, TrendingDown, Activity, Globe } from "lucide-react";
import toast from "react-hot-toast";

const EXCHANGES = [
  { id: "ALL", label: "All Exchanges" },
  { id: "BINANCE", label: "Binance" },
  { id: "OKX", label: "OKX" },
  { id: "BYBIT", label: "Bybit" },
  { id: "KUCOIN", label: "KuCoin" },
];

interface TradingPair {
  id: string;
  symbol: string;
  exchange: string;
  strategy: string;
  minInvestment: number;
  currentPrice: number;
  isActive: boolean;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  marketPrice?: number;
}

interface MarketSentiment {
  fearGreedIndex: { value: number; label: string; timestamp: string };
  btcDominance: number;
  ethDominance: number;
  totalMarketCap: number;
  total24hVolume: number;
  activeCryptocurrencies: number;
  marketCapChangePercentage24h: number;
}

export default function TradingPairsPage() {
  const [activeExchange, setActiveExchange] = useState("ALL");
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [tradingPairs, setTradingPairs] = useState<TradingPair[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [favoritesCount, setFavoritesCount] = useState(0);
  const [selectedPair, setSelectedPair] = useState<TradingPair | null>(null);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeLoading, setTradeLoading] = useState(false);
  const [sentiment, setSentiment] = useState<MarketSentiment | null>(null);
  const [sentimentLoading, setSentimentLoading] = useState(true);

  const filters = [
    { id: "all", name: "All" },
    { id: "cycle", name: "Cycle Strategy" },
    { id: "oneshot", name: "One-shot Strategy" },
    { id: "stopmargin", name: "Stop Margin Call" },
    { id: "favorites", name: "Favourites" },
  ];

  useEffect(() => {
    fetchTradingPairs();
  }, [activeExchange, activeFilter]);

  useEffect(() => {
    fetchSentiment();
    const interval = setInterval(fetchSentiment, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery !== "") {
        fetchTradingPairs();
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchSentiment = async () => {
    try {
      setSentimentLoading(true);
      const response = await fetch("/api/market-sentiment");
      const data = await response.json();
      if (data.success) {
        setSentiment(data);
      }
    } catch (error) {
      console.error("Failed to fetch market sentiment:", error);
    } finally {
      setSentimentLoading(false);
    }
  };

  const fetchTradingPairs = async () => {
    try {
      setLoading(true);
      setPageError(null);

      const params = new URLSearchParams();
      if (activeExchange !== "ALL") {
        params.append("exchange", activeExchange);
      }
      if (activeFilter !== "all" && activeFilter !== "favorites") {
        params.append("strategy", activeFilter.toUpperCase());
      }
      if (activeFilter === "favorites") {
        params.append("isFavorite", "true");
      }
      if (searchQuery) {
        params.append("search", searchQuery);
      }

      const response = await fetch(`/api/trading/pairs?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setTradingPairs(data.pairs);
        const favCount = data.pairs.filter((pair: TradingPair) => pair.isFavorite).length;
        setFavoritesCount(favCount);
      } else {
        toast.error(data.error || "Failed to load trading pairs");
      }
    } catch (error) {
      toast.error("Failed to load trading pairs");
      setPageError("Failed to load trading pairs. Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (pairId: string, currentFavorite: boolean) => {
    try {
      const response = await fetch("/api/trading/pairs", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pairId,
          isFavorite: !currentFavorite,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(data.message);
        // Update local state
        setTradingPairs(prevPairs =>
          prevPairs.map(pair =>
            pair.id === pairId ? { ...pair, isFavorite: !currentFavorite } : pair
          )
        );
        // Update favorites count
        setFavoritesCount(prev => currentFavorite ? prev - 1 : prev + 1);
      } else {
        toast.error(data.error || "Failed to update favorite status");
      }
    } catch (error) {
      toast.error("Failed to update favorite status");
      console.error(error);
    }
  };

  const filteredPairs = tradingPairs.filter(pair => {
    // Note: Most filtering is now done server-side via API parameters
    // This client-side filter is just for additional search
    if (searchQuery && !pair.symbol.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleTrade = async (pair: TradingPair) => {
    setSelectedPair(pair);
    setShowTradeModal(true);
    setTradeAmount("");
  };

  const handleDetails = (pair: TradingPair) => {
    setSelectedPair(pair);
    setShowDetailsModal(true);
  };

  const submitTrade = async () => {
    if (!selectedPair || !tradeAmount) {
      toast.error("Please enter an investment amount");
      return;
    }

    const amount = parseFloat(tradeAmount);
    if (amount < selectedPair.minInvestment) {
      toast.error(`Minimum investment is $${selectedPair.minInvestment}`);
      return;
    }

    try {
      setTradeLoading(true);
      const response = await fetch("/api/trading/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pairId: selectedPair.id,
          amount,
          direction: "BUY",
          strategy: selectedPair.strategy,
          exchange: selectedPair.exchange,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Trade executed successfully!");
        setShowTradeModal(false);
        setTradeAmount("");
        setSelectedPair(null);
      } else {
        toast.error(data.error || "Failed to execute trade");
      }
    } catch (error) {
      toast.error("Failed to execute trade");
      console.error(error);
    } finally {
      setTradeLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Trading Pairs</h1>
        <p className="text-gray-400">Real-time market data and trading opportunities</p>
      </div>

      {/* Exchange Tabs */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {EXCHANGES.map((exchange) => (
            <button
              key={exchange.id}
              className={`px-6 py-3 rounded-lg font-medium transition ${activeExchange === exchange.id ? "bg-gradient-neon text-white" : "bg-dark-800 hover:bg-dark-700"}`}
              onClick={() => setActiveExchange(exchange.id)}
            >
              {exchange.label}
            </button>
          ))}
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    fetchTradingPairs();
                  }
                }}
                className="w-full pl-10 pr-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition"
                placeholder="Search by symbol, exchange, or strategy"
              />
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {filters.map((filter) => (
              <button
                key={filter.id}
                className={`px-4 py-3 rounded-lg font-medium whitespace-nowrap transition ${activeFilter === filter.id ? "bg-primary-500/20 text-primary-500 border border-primary-500/30" : "bg-dark-800 hover:bg-dark-700"}`}
                onClick={() => setActiveFilter(filter.id)}
              >
                <Filter className="inline-block h-4 w-4 mr-2" />
                {filter.name}
              </button>
            ))}
          </div>
        </div>

        {/* Trading Pairs Table */}
        <div className="overflow-x-auto">
          {pageError && !loading ? (
            <div className="text-center py-12">
              <div className="h-16 w-16 rounded-full bg-error/20 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="h-8 w-8 text-error" />
              </div>
              <h3 className="text-xl font-bold mb-2">Failed to Load Trading Pairs</h3>
              <p className="text-gray-400 mb-4">{pageError}</p>
              <button
                onClick={fetchTradingPairs}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary-500 rounded-lg hover:bg-primary-600 transition font-semibold"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </button>
            </div>
          ) : loading ? (
            <div className="text-center py-12">
              <Loader className="h-8 w-8 animate-spin mx-auto mb-4 text-primary-500" />
              <p className="text-gray-400">Loading trading pairs...</p>
            </div>
          ) : (
            <>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="py-4 px-4 text-left">List</th>
                    <th className="py-4 px-4 text-left">Exchange</th>
                    <th className="py-4 px-4 text-left">Min Investment</th>
                    <th className="py-4 px-4 text-left">Current Price</th>
                    <th className="py-4 px-4 text-left">Strategy</th>
                    <th className="py-4 px-4 text-left">Status</th>
                    <th className="py-4 px-4 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPairs.map((pair) => (
                    <tr key={pair.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <button
                            className={`p-1 rounded ${pair.isFavorite ? "text-yellow-500" : "text-gray-500 hover:text-yellow-500"}`}
                            onClick={() => handleToggleFavorite(pair.id, pair.isFavorite)}
                          >
                            <Star className={`h-5 w-5 ${pair.isFavorite ? "fill-yellow-500" : ""}`} />
                          </button>
                          <div>
                            <div className="font-semibold">{pair.symbol}</div>
                            <div className="text-xs text-gray-400">
                              Added {new Date(pair.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold">{pair.exchange}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold">${pair.minInvestment.toLocaleString()}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold">${pair.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-xs text-gray-400 capitalize">{pair.strategy.toLowerCase()} Strategy</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${pair.isActive ? "bg-success/20 text-success" : "bg-error/20 text-error"}`}>
                          {pair.isActive ? "Active" : "Inactive"}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleTrade(pair)}
                            className="px-4 py-2 bg-primary-500/20 text-primary-500 rounded-lg hover:bg-primary-500/30 transition text-sm font-medium">
                            Trade
                          </button>
                          <button
                            onClick={() => handleDetails(pair)}
                            className="px-4 py-2 bg-dark-700 rounded-lg hover:bg-dark-600 transition text-sm font-medium">
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredPairs.length === 0 && (
                <div className="text-center py-12">
                  <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                    <Search className="h-8 w-8 text-gray-500" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">No trading pairs found</h3>
                  <p className="text-gray-400">Try adjusting your search or filter criteria</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Stats Footer */}
        <div className="mt-6 pt-6 border-t border-dark-700">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-dark-800/50">
              <div className="text-sm text-gray-400">Total Pairs</div>
              <div className="text-2xl font-bold">{tradingPairs.length}</div>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <div className="text-sm text-gray-400">Active Strategies</div>
              <div className="text-2xl font-bold">
                {[...new Set(tradingPairs.map(p => p.strategy))].length}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <div className="text-sm text-gray-400">Favorites</div>
              <div className="text-2xl font-bold">{favoritesCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Trade Modal */}
      {showTradeModal && selectedPair && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Trade {selectedPair.symbol}</h2>
              <button
                onClick={() => setShowTradeModal(false)}
                className="p-1 hover:bg-dark-800 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Market Price</label>
                <p className="text-2xl font-bold text-primary-500">${(selectedPair.currentPrice || 0).toFixed(8)}</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Minimum Investment</label>
                <p className="text-lg">${(selectedPair.minInvestment || 0).toFixed(2)}</p>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium">Investment Amount (USD)</label>
                <input
                  type="number"
                  value={tradeAmount}
                  onChange={(e) => setTradeAmount(e.target.value)}
                  placeholder="Enter amount"
                  className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition"
                  min={selectedPair.minInvestment}
                />
              </div>

              {tradeAmount && (
                <div className="p-4 rounded-lg bg-dark-800/50 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Strategy</span>
                    <span className="font-medium capitalize">{selectedPair.strategy.toLowerCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Exchange</span>
                    <span className="font-medium">{selectedPair.exchange}</span>
                  </div>
                  <div className="flex justify-between border-t border-dark-700 pt-2">
                    <span className="text-gray-400">Tentative Units</span>
                    <span className="font-medium">{(parseFloat(tradeAmount) / selectedPair.currentPrice).toFixed(8)}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowTradeModal(false)}
                  className="flex-1 px-4 py-3 bg-dark-800 rounded-lg hover:bg-dark-700 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={submitTrade}
                  disabled={tradeLoading || !tradeAmount}
                  className="flex-1 px-4 py-3 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium disabled:opacity-50"
                >
                  {tradeLoading ? "Processing..." : "Execute Trade"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedPair && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="glass rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{selectedPair.symbol} Details</h2>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="p-1 hover:bg-dark-800 rounded-lg transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <p className="text-sm text-gray-400 mb-1">Symbol</p>
                  <p className="text-lg font-semibold">{selectedPair.symbol}</p>
                </div>
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <p className="text-sm text-gray-400 mb-1">Exchange</p>
                  <p className="text-lg font-semibold">{selectedPair.exchange}</p>
                </div>
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <p className="text-sm text-gray-400 mb-1">Current Market Price</p>
                  <p className="text-lg font-semibold text-primary-500">${(selectedPair.currentPrice || 0).toFixed(8)}</p>
                </div>
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <p className="text-sm text-gray-400 mb-1">Min Investment</p>
                  <p className="text-lg font-semibold">${(selectedPair.minInvestment || 0).toFixed(2)}</p>
                </div>
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <p className="text-sm text-gray-400 mb-1">Strategy</p>
                  <p className="text-lg font-semibold capitalize">{selectedPair.strategy.toLowerCase()}</p>
                </div>
                <div className="p-4 rounded-lg bg-dark-800/50">
                  <p className="text-sm text-gray-400 mb-1">Status</p>
                  <p className={`text-lg font-semibold ${selectedPair.isActive ? "text-success" : "text-error"}`}>
                    {selectedPair.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-dark-800/50">
                <p className="text-sm text-gray-400 mb-2">Added</p>
                <p>{new Date(selectedPair.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}</p>
              </div>

              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setTimeout(() => {
                    handleTrade(selectedPair);
                  }, 300);
                }}
                className="w-full px-4 py-3 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium"
              >
                Trade This Pair
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Market Sentiment */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-cyan-500/20 flex items-center justify-center">
              <Activity className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Live Market Credentials</h2>
              <p className="text-sm text-gray-400">Real-time market sentiment & indicators</p>
            </div>
          </div>
          <button onClick={fetchSentiment} disabled={sentimentLoading} className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
            <RefreshCw className={`h-4 w-4 ${sentimentLoading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {sentimentLoading && !sentiment ? (
          <div className="text-center py-8">
            <Loader className="h-6 w-6 animate-spin mx-auto mb-2 text-primary-500" />
            <p className="text-gray-400 text-sm">Loading market data...</p>
          </div>
        ) : sentiment ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Fear & Greed Index */}
            <div className="p-5 rounded-xl bg-dark-800/60 border border-dark-700/50 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1" style={{
                background: `linear-gradient(90deg, #ef4444, #f59e0b, #22c55e)`,
              }} />
              <div className="text-sm text-gray-400 mb-2">Fear & Greed Index</div>
              <div className="flex items-end gap-3">
                <div className={`text-4xl font-bold ${
                  sentiment.fearGreedIndex.value <= 25 ? "text-red-500" :
                  sentiment.fearGreedIndex.value <= 45 ? "text-orange-500" :
                  sentiment.fearGreedIndex.value <= 55 ? "text-yellow-500" :
                  sentiment.fearGreedIndex.value <= 75 ? "text-lime-500" :
                  "text-green-500"
                }`}>
                  {sentiment.fearGreedIndex.value}
                </div>
                <div className={`text-sm font-medium mb-1 ${
                  sentiment.fearGreedIndex.value <= 25 ? "text-red-400" :
                  sentiment.fearGreedIndex.value <= 45 ? "text-orange-400" :
                  sentiment.fearGreedIndex.value <= 55 ? "text-yellow-400" :
                  sentiment.fearGreedIndex.value <= 75 ? "text-lime-400" :
                  "text-green-400"
                }`}>
                  {sentiment.fearGreedIndex.label}
                </div>
              </div>
              {/* Mini gauge bar */}
              <div className="mt-3 h-2 rounded-full bg-dark-700 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${sentiment.fearGreedIndex.value}%`,
                    background: sentiment.fearGreedIndex.value <= 25 ? "#ef4444" :
                      sentiment.fearGreedIndex.value <= 45 ? "#f59e0b" :
                      sentiment.fearGreedIndex.value <= 55 ? "#eab308" :
                      sentiment.fearGreedIndex.value <= 75 ? "#84cc16" : "#22c55e",
                  }}
                />
              </div>
            </div>

            {/* BTC Dominance */}
            <div className="p-5 rounded-xl bg-dark-800/60 border border-dark-700/50">
              <div className="text-sm text-gray-400 mb-2">BTC Dominance</div>
              <div className="text-3xl font-bold text-orange-400">
                {sentiment.btcDominance.toFixed(1)}%
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm text-gray-400">
                <span>ETH: {sentiment.ethDominance.toFixed(1)}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-dark-700 overflow-hidden flex">
                <div className="h-full bg-orange-500 transition-all" style={{ width: `${sentiment.btcDominance}%` }} />
                <div className="h-full bg-blue-500 transition-all" style={{ width: `${sentiment.ethDominance}%` }} />
              </div>
            </div>

            {/* Total Market Cap */}
            <div className="p-5 rounded-xl bg-dark-800/60 border border-dark-700/50">
              <div className="text-sm text-gray-400 mb-2">Total Market Cap</div>
              <div className="text-3xl font-bold">
                ${(sentiment.totalMarketCap / 1e12).toFixed(2)}T
              </div>
              <div className={`mt-2 flex items-center gap-1 text-sm ${sentiment.marketCapChangePercentage24h >= 0 ? "text-success" : "text-error"}`}>
                {sentiment.marketCapChangePercentage24h >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {sentiment.marketCapChangePercentage24h >= 0 ? "+" : ""}
                {sentiment.marketCapChangePercentage24h.toFixed(2)}% (24h)
              </div>
            </div>

            {/* 24h Volume */}
            <div className="p-5 rounded-xl bg-dark-800/60 border border-dark-700/50">
              <div className="text-sm text-gray-400 mb-2">24h Trading Volume</div>
              <div className="text-3xl font-bold text-cyan-400">
                ${(sentiment.total24hVolume / 1e9).toFixed(1)}B
              </div>
              <div className="mt-2 flex items-center gap-2 text-sm text-gray-400">
                <Globe className="h-3 w-3" />
                <span>{sentiment.activeCryptocurrencies.toLocaleString()} active cryptos</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-gray-400">
            <p>Unable to load market data. Please try again.</p>
          </div>
        )}
      </div>
    </div>
  );
}