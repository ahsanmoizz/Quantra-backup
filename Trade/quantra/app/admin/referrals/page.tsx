"use client";

import { useState, useEffect } from "react";
import { Search, Filter, RefreshCw, ChevronDown, ChevronUp, DollarSign, Users, Gift, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";

interface ReferralEarning {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userReferralCode: string;
  userPendingBalance: number;
  referredUserId: string;
  referredUserEmail: string;
  referredUserName: string;
  level: number;
  amount: number;
  source: string;
  sourceId: string;
  createdAt: string;
}

interface TopEarner {
  id: string;
  email: string;
  name: string;
  pendingBalance: number;
}

interface Stats {
  totalEarnings: number;
  totalRecords: number;
  level1Total: number;
  level1Count: number;
  level2Total: number;
  level2Count: number;
  level3Total: number;
  level3Count: number;
}

export default function AdminReferralsPage() {
  const [earnings, setEarnings] = useState<ReferralEarning[]>([]);
  const [topEarners, setTopEarners] = useState<TopEarner[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalEarnings: 0, totalRecords: 0,
    level1Total: 0, level1Count: 0,
    level2Total: 0, level2Count: 0,
    level3Total: 0, level3Count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [showFilters, setShowFilters] = useState(false);
  const [releaseLoading, setReleaseLoading] = useState<string | null>(null);
  const [releaseAmount, setReleaseAmount] = useState("");

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (levelFilter !== "ALL") params.append("level", levelFilter);

      const res = await fetch(`/api/admin/referrals?${params.toString()}`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      if (data.success) {
        setEarnings(data.earnings);
        setStats(data.stats);
        setTopEarners(data.topEarners);
      }
    } catch (error) {
      toast.error("Failed to load referral data");
    } finally {
      setLoading(false);
    }
  };

  const handleRelease = async (userId: string, userEmail: string, maxBalance: number) => {
    const amt = releaseAmount ? parseFloat(releaseAmount) : maxBalance;
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    try {
      setReleaseLoading(userId);
      const res = await fetch("/api/admin/referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, amount: amt }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setReleaseAmount("");
        fetchData();
      } else {
        toast.error(data.error);
      }
    } catch (error) {
      toast.error("Failed to release referral balance");
    } finally {
      setReleaseLoading(null);
    }
  };

  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });

  const getLevelStyle = (level: number) => {
    const styles: Record<number, string> = {
      1: "bg-blue-500/20 text-blue-400",
      2: "bg-purple-500/20 text-purple-400",
      3: "bg-green-500/20 text-green-400",
    };
    return styles[level] || "bg-gray-500/20 text-gray-400";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Referral Management</h1>
          <p className="text-gray-400">View referral earnings by level and release commissions</p>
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
            onClick={fetchData}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Level Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Distributed</div>
          <div className="text-2xl font-bold text-success">{formatCurrency(stats.totalEarnings)}</div>
          <div className="text-xs text-gray-400 mt-1">{stats.totalRecords} records</div>
        </div>
        <div className="glass rounded-xl p-4 border-l-4 border-blue-500">
          <div className="text-sm text-gray-400">Level 1</div>
          <div className="text-2xl font-bold text-blue-400">{formatCurrency(stats.level1Total)}</div>
          <div className="text-xs text-gray-400 mt-1">{stats.level1Count} commissions</div>
        </div>
        <div className="glass rounded-xl p-4 border-l-4 border-purple-500">
          <div className="text-sm text-gray-400">Level 2</div>
          <div className="text-2xl font-bold text-purple-400">{formatCurrency(stats.level2Total)}</div>
          <div className="text-xs text-gray-400 mt-1">{stats.level2Count} commissions</div>
        </div>
        <div className="glass rounded-xl p-4 border-l-4 border-green-500">
          <div className="text-sm text-gray-400">Level 3</div>
          <div className="text-2xl font-bold text-green-400">{formatCurrency(stats.level3Total)}</div>
          <div className="text-xs text-gray-400 mt-1">{stats.level3Count} commissions</div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="glass rounded-2xl p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Level</label>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="w-full px-3 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
              >
                <option value="ALL">All Levels</option>
                <option value="1">Level 1</option>
                <option value="2">Level 2</option>
                <option value="3">Level 3</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by user or referred user email"
                  className="w-full pl-10 pr-4 py-2 bg-dark-800 border border-dark-700 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={fetchData} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
              Apply
            </button>
            <button onClick={() => { setSearch(""); setLevelFilter("ALL"); fetchData(); }}
              className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition">
              Reset
            </button>
          </div>
        </div>
      )}

      {/* Top Earners — Users with pending referral balance */}
      {topEarners.length > 0 && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Gift className="h-5 w-5 text-yellow-500" />
            Pending Referral Balances — Release to Users
          </h2>
          <p className="text-sm text-gray-400 mb-4">
            Users with pending referral balance. Release to move funds to their deposit wallet.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="py-3 px-4 text-left text-sm font-medium">User</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Pending Balance</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Release Amount</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {topEarners.map((earner) => (
                  <tr key={earner.id} className="border-b border-dark-700/50 hover:bg-dark-800/50">
                    <td className="py-3 px-4">
                      <div className="font-medium">{earner.name || "—"}</div>
                      <div className="text-sm text-gray-400">{earner.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-lg font-bold text-yellow-400">
                        {formatCurrency(earner.pendingBalance)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2 items-center">
                        <div className="relative w-32">
                          <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-500" />
                          <input
                            type="number"
                            placeholder={earner.pendingBalance.toFixed(2)}
                            min="0.01"
                            max={earner.pendingBalance}
                            step="0.01"
                            className="w-full pl-6 pr-2 py-1.5 bg-dark-800 border border-dark-700 rounded text-sm"
                            onChange={(e) => setReleaseAmount(e.target.value)}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleRelease(earner.id, earner.email, earner.pendingBalance)}
                        disabled={releaseLoading === earner.id}
                        className="px-3 py-1.5 bg-success/20 text-success rounded-lg hover:bg-success/30 transition disabled:opacity-50 flex items-center gap-1 text-sm"
                      >
                        {releaseLoading === earner.id ? (
                          <div className="animate-spin rounded-full h-3 w-3 border-t-2 border-b-2 border-success" />
                        ) : (
                          <ArrowRight className="h-3 w-3" />
                        )}
                        Release
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Earnings History */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-dark-700">
          <h2 className="text-xl font-bold">Commission History</h2>
          <p className="text-sm text-gray-400">All referral commissions across the platform</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-dark-800/50">
                <th className="text-left p-4 font-medium text-sm">Earner</th>
                <th className="text-left p-4 font-medium text-sm">Referred User</th>
                <th className="text-left p-4 font-medium text-sm">Level</th>
                <th className="text-left p-4 font-medium text-sm">Amount</th>
                <th className="text-left p-4 font-medium text-sm">Source</th>
                <th className="text-left p-4 font-medium text-sm">Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500 mx-auto" />
                  </td>
                </tr>
              ) : earnings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
                      <Users className="h-8 w-8 text-gray-500" />
                    </div>
                    <p className="text-gray-400">No referral earnings found</p>
                  </td>
                </tr>
              ) : (
                earnings.map((earning) => (
                  <tr key={earning.id} className="border-b border-dark-800/50 hover:bg-dark-800/30">
                    <td className="p-4">
                      <div className="font-medium">{earning.userName || "—"}</div>
                      <div className="text-xs text-gray-400">{earning.userEmail}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-sm">{earning.referredUserName || "—"}</div>
                      <div className="text-xs text-gray-400">{earning.referredUserEmail}</div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${getLevelStyle(earning.level)}`}>
                        Level {earning.level}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-success">
                      {formatCurrency(earning.amount)}
                    </td>
                    <td className="p-4 text-sm capitalize">{earning.source.toLowerCase()}</td>
                    <td className="p-4 text-sm text-gray-400">{formatDate(earning.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
