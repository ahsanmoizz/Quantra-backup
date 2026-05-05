"use client";

import { useState } from "react";
import { Zap, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

interface SeedResult {
  recordsCreated: number;
  stats: {
    totalProfit: string;
    winCount: number;
    lossCount: number;
    winRate: string;
    avgProfitPerTrade: string;
  };
  sample: any[];
}

export default function SeedTradingRecordsPage() {
  const [userId, setUserId] = useState("");
  const [recordCount, setRecordCount] = useState("50");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SeedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSeed = async () => {
    if (!userId) {
      toast.error("Please enter a user ID");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setResult(null);

      const response = await fetch("/api/admin/seed/trading-records", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          count: parseInt(recordCount),
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult(data.data);
        toast.success(data.message);
      } else {
        setError(data.error || "Failed to seed data");
        toast.error(data.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to seed data";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Seed Trading Records</h1>
        <p className="text-gray-400">Generate realistic dummy trading data for testing</p>
      </div>

      {/* Info Box */}
      <div className="glass rounded-2xl p-6 border border-info/30">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-info flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold mb-1">What this does</h3>
            <ul className="text-sm text-gray-400 space-y-1">
              <li>• Creates realistic trading records with profits/losses</li>
              <li>• Generates trades across the last 90 days</li>
              <li>• Uses existing trading pairs from your database</li>
              <li>• 60% win rate (realistic market conditions)</li>
              <li>• Calculates entry/exit prices based on actual pair prices</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Form */}
      {!result && (
        <div className="glass rounded-2xl p-6 max-w-2xl">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">User ID</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Enter the user ID to generate trades for"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition"
              />
              <p className="text-xs text-gray-500 mt-2">
                You can find user IDs in Admin → User Management
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Number of Records</label>
              <input
                type="number"
                value={recordCount}
                onChange={(e) => setRecordCount(e.target.value)}
                min="1"
                max="100"
                className="w-full px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition"
              />
              <p className="text-xs text-gray-500 mt-2">
                Maximum 100 records per batch (1-100)
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-lg bg-error/20 border border-error/30">
                <p className="text-sm text-error">{error}</p>
              </div>
            )}

            <button
              onClick={handleSeed}
              disabled={loading || !userId}
              className="w-full px-4 py-3 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Zap className="h-4 w-4" />
              {loading ? "Generating..." : `Generate ${recordCount} Trading Records`}
            </button>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="glass rounded-2xl p-6 space-y-6">
          <div className="flex items-center gap-3 mb-4">
            <CheckCircle className="h-6 w-6 text-success" />
            <h2 className="text-xl font-bold">Trading Records Created!</h2>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-dark-800/50">
              <p className="text-sm text-gray-400 mb-1">Total Records</p>
              <p className="text-2xl font-bold">{result.recordsCreated}</p>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <p className="text-sm text-gray-400 mb-1">Total Profit</p>
              <p className="text-2xl font-bold text-success">${result.stats.totalProfit}</p>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <p className="text-sm text-gray-400 mb-1">Win Rate</p>
              <p className="text-2xl font-bold text-primary-500">{result.stats.winRate}</p>
            </div>
            <div className="p-4 rounded-lg bg-dark-800/50">
              <p className="text-sm text-gray-400 mb-1">Avg Profit/Trade</p>
              <p className="text-2xl font-bold">${result.stats.avgProfitPerTrade}</p>
            </div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-success/20 border border-success/30">
              <p className="text-sm text-gray-400">Winning Trades</p>
              <p className="text-2xl font-bold text-success">{result.stats.winCount}</p>
            </div>
            <div className="p-4 rounded-lg bg-error/20 border border-error/30">
              <p className="text-sm text-gray-400">Losing Trades</p>
              <p className="text-2xl font-bold text-error">{result.stats.lossCount}</p>
            </div>
          </div>

          {/* Sample Trades */}
          <div>
            <h3 className="font-bold mb-3">Sample of Generated Trades</h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {result.sample.map((trade, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-dark-800/50 text-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{trade.pair}</p>
                      <p className="text-xs text-gray-400">
                        {trade.direction} • {trade.quantity.toFixed(8)} units
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${trade.profit > 0 ? "text-success" : "text-error"}`}>
                        ${trade.profit.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-400">
                        ${trade.entryPrice.toFixed(8)} → ${trade.exitPrice.toFixed(8)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-dark-700">
            <button
              onClick={() => {
                setResult(null);
                setUserId("");
                setRecordCount("50");
              }}
              className="flex-1 px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition font-medium"
            >
              Seed More Data
            </button>
            <a
              href="/dashboard/trading-records"
              className="flex-1 px-4 py-2 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition font-medium text-center"
            >
              View Trading Records
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
