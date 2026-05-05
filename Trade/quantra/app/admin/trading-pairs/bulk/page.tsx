"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, RefreshCw, Upload, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

interface PairRow {
  symbol: string;
  exchange: string;
  strategy: string;
  minInvestment: string;
  fetchLivePrice: boolean;
  currentPrice?: string;
}

interface APIMetadata {
  exchanges: string[];
  strategies: string[];
  supportedSymbols: string[];
}

export default function BulkTradingPairsPage() {
  const [pairRows, setPairRows] = useState<PairRow[]>([
    {
      symbol: "",
      exchange: "BINANCE",
      strategy: "CYCLE",
      minInvestment: "10",
      fetchLivePrice: true,
    },
  ]);

  const [metadata, setMetadata] = useState<APIMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    fetchMetadata();
  }, []);

  const fetchMetadata = async () => {
    try {
      const response = await fetch("/api/admin/trading-pairs/bulk");
      const data = await response.json();
      if (data.success) {
        setMetadata(data.metadata);
      }
    } catch (error) {
      console.error("Failed to fetch metadata:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRow = () => {
    setPairRows([
      ...pairRows,
      {
        symbol: "",
        exchange: "BINANCE",
        strategy: "CYCLE",
        minInvestment: "10",
        fetchLivePrice: true,
      },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    setPairRows(pairRows.filter((_, i) => i !== index));
  };

  const handleRowChange = (
    index: number,
    field: keyof PairRow,
    value: any
  ) => {
    const newRows = [...pairRows];
    if (field === "fetchLivePrice") {
      newRows[index][field] = !newRows[index][field];
      if (newRows[index][field]) {
        delete newRows[index].currentPrice;
      }
    } else {
      newRows[index][field] = value;
    }
    setPairRows(newRows);
  };

  const handleSubmit = async () => {
    // Validate rows
    const invalidRows = pairRows.filter(
      (row) =>
        !row.symbol ||
        !row.exchange ||
        !row.strategy ||
        !row.minInvestment ||
        (!row.fetchLivePrice && !row.currentPrice)
    );

    if (invalidRows.length > 0) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        pairs: pairRows.map((row) => ({
          symbol: row.symbol,
          exchange: row.exchange,
          strategy: row.strategy,
          minInvestment: parseFloat(row.minInvestment),
          fetchLivePrice: row.fetchLivePrice,
          currentPrice: row.currentPrice ? parseFloat(row.currentPrice) : undefined,
        })),
      };

      const response = await fetch("/api/admin/trading-pairs/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        setResults(data.data);
        toast.success(data.message);
        // Reset form
        setPairRows([
          {
            symbol: "",
            exchange: "BINANCE",
            strategy: "CYCLE",
            minInvestment: "10",
            fetchLivePrice: true,
          },
        ]);
      } else {
        toast.error(data.error || "Failed to create pairs");
      }
    } catch (error) {
      toast.error("Failed to submit");
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Bulk Trading Pairs Manager</h1>
        <p className="text-gray-400">Add or update multiple trading pairs with real market prices</p>
      </div>

      {/* Info Box */}
      <div className="glass rounded-2xl p-6 border border-primary-500/30">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-primary-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold mb-1">How it works</h3>
            <ul className="text-sm text-gray-400 space-y-1">
              <li>• Enable "Fetch Live Price" to automatically get real market prices from CoinGecko</li>
              <li>• Or manually enter prices for custom valuation</li>
              <li>• If a pair already exists, it will be updated with new prices</li>
              <li>• Supports: {metadata?.supportedSymbols.slice(0, 5).join(", ")} and more</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="glass rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="h-6 w-6 text-success" />
            <h2 className="text-xl font-bold">Bulk Operation Complete</h2>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-3 rounded-lg bg-dark-800/50">
              <p className="text-sm text-gray-400">Total Processed</p>
              <p className="text-2xl font-bold">{results.summary.total}</p>
            </div>
            <div className="p-3 rounded-lg bg-success/20">
              <p className="text-sm text-gray-400">Successful</p>
              <p className="text-2xl font-bold text-success">{results.summary.successful}</p>
            </div>
            <div className="p-3 rounded-lg bg-error/20">
              <p className="text-sm text-gray-400">Failed</p>
              <p className="text-2xl font-bold text-error">{results.summary.failed}</p>
            </div>
          </div>

          {results.created.length > 0 && (
            <div>
              <h3 className="font-bold text-success mb-3">Created Pairs ({results.created.length})</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {results.created.map((pair: any) => (
                  <div key={pair.id} className="p-2 rounded bg-dark-800/50 text-sm">
                    {pair.symbol} ({pair.exchange}) - ${pair.currentPrice}
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.updated.length > 0 && (
            <div>
              <h3 className="font-bold text-info mb-3">Updated Pairs ({results.updated.length})</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {results.updated.map((pair: any) => (
                  <div key={pair.id} className="p-2 rounded bg-dark-800/50 text-sm">
                    {pair.symbol} ({pair.exchange}) - ${pair.currentPrice}
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.errors.length > 0 && (
            <div>
              <h3 className="font-bold text-error mb-3">Errors ({results.errors.length})</h3>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {results.errors.map((err: any, idx: number) => (
                  <div key={idx} className="p-2 rounded bg-error/20 text-sm">
                    <p className="font-medium">{err.symbol}</p>
                    <p className="text-xs text-gray-400">{err.error}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setResults(null)}
            className="w-full px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition font-medium"
          >
            Add More Pairs
          </button>
        </div>
      )}

      {/* Form */}
      {!results && (
        <div className="glass rounded-2xl p-6">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="text-left p-4 font-medium">Symbol</th>
                  <th className="text-left p-4 font-medium">Exchange</th>
                  <th className="text-left p-4 font-medium">Strategy</th>
                  <th className="text-left p-4 font-medium">Min Investment ($)</th>
                  <th className="text-left p-4 font-medium">Price Source</th>
                  <th className="text-left p-4 font-medium">Price ($)</th>
                  <th className="text-left p-4 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {pairRows.map((row, index) => (
                  <tr key={index} className="border-b border-dark-700/50">
                    <td className="p-4">
                      <input
                        type="text"
                        value={row.symbol}
                        onChange={(e) =>
                          handleRowChange(index, "symbol", e.target.value.toUpperCase())
                        }
                        placeholder="e.g., BTC/USDT"
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </td>
                    <td className="p-4">
                      <select
                        value={row.exchange}
                        onChange={(e) =>
                          handleRowChange(index, "exchange", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        <option value="BINANCE">Binance</option>
                        <option value="OKX">OKX</option>
                        <option value="KUCOIN">KuCoin</option>
                        <option value="BYBIT">Bybit</option>
                      </select>
                    </td>
                    <td className="p-4">
                      <select
                        value={row.strategy}
                        onChange={(e) =>
                          handleRowChange(index, "strategy", e.target.value)
                        }
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        <option value="CYCLE">Cycle</option>
                        <option value="ONE_SHOT">One Shot</option>
                        <option value="STOP_MARGIN">Stop Margin</option>
                      </select>
                    </td>
                    <td className="p-4">
                      <input
                        type="number"
                        value={row.minInvestment}
                        onChange={(e) =>
                          handleRowChange(index, "minInvestment", e.target.value)
                        }
                        placeholder="10"
                        min="1"
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() =>
                          handleRowChange(index, "fetchLivePrice", true)
                        }
                        className={`w-full px-3 py-2 rounded-lg text-sm transition ${
                          row.fetchLivePrice
                            ? "bg-primary-500/20 text-primary-500 border border-primary-500/30"
                            : "bg-dark-800 border border-dark-700 hover:bg-dark-700"
                        }`}
                      >
                        {row.fetchLivePrice ? "Live Market" : "Manual"}
                      </button>
                    </td>
                    <td className="p-4">
                      <input
                        type="number"
                        value={row.currentPrice || ""}
                        onChange={(e) =>
                          handleRowChange(index, "currentPrice", e.target.value)
                        }
                        placeholder={row.fetchLivePrice ? "Auto" : "Enter price"}
                        disabled={row.fetchLivePrice}
                        className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50"
                      />
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleRemoveRow(index)}
                        className="p-2 hover:bg-error/20 rounded-lg transition text-error"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={handleAddRow}
              className="flex items-center gap-2 px-4 py-3 bg-dark-800 rounded-lg hover:bg-dark-700 transition font-medium"
            >
              <Plus className="h-4 w-4" />
              Add Row
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || pairRows.length === 0}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              {submitting ? "Processing..." : `Create/Update ${pairRows.length} Pair(s)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
