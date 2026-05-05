"use client";

import { useState, useEffect } from "react";
import { Users, Link as LinkIcon, DollarSign, TrendingUp, Copy, Check, UserPlus, Award, RefreshCw, Share2 } from "lucide-react";
import toast from "react-hot-toast";

interface ReferralStats {
  totalReferrals: number;
  totalEarnings: number;
  level1Referrals: number;
  level2Referrals: number;
  level3Referrals: number;
  level1Earnings: number;
  level2Earnings: number;
  level3Earnings: number;
}

interface ReferralNetworkMember {
  id: string;
  level: number;
  name: string;
  email: string;
  joinedDate: string;
  totalInvested: number;
  isActive: boolean;
  hasPaidRobotFee: boolean;
}

interface ReferralEarning {
  id: string;
  referredUser: string;
  level: number;
  amount: number;
  source: string;
  sourceId: string;
  date: string;
}

interface CommissionStructure {
  level: number;
  commission: string;
  description: string;
}

interface QuickStats {
  conversionRate: number;
  avgInvestment: number;
  activeRate: number;
  robotFeePaidRate: number;
}

interface ReferralData {
  userReferralCode: string;
  referralStats: ReferralStats;
  referralNetwork: ReferralNetworkMember[];
  referralEarnings: ReferralEarning[];
  commissionStructure: CommissionStructure[];
  quickStats: QuickStats;
}

export default function NetworkPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [referralData, setReferralData] = useState<ReferralData | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "level1" | "level2" | "level3">("all");

  useEffect(() => {
    fetchReferralData();
  }, []);

  const fetchReferralData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/referral");
      if (!response.ok) throw new Error(`Failed to fetch referral data: ${response.status}`);
      const data = await response.json();
      setReferralData(data);
    } catch (err) {
      console.error("Failed to fetch referral data:", err);
      setError(err instanceof Error ? err.message : "Failed to load referral data");
    } finally {
      setLoading(false);
    }
  };

  const getReferralLink = () => {
    if (!referralData) return "";
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    return `${baseUrl}/auth/register?ref=${referralData.userReferralCode}`;
  };

  const copyToClipboard = (text: string, type: "code" | "link") => {
    navigator.clipboard.writeText(text);
    if (type === "code") {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } else {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
    toast.success(type === "code" ? "Referral code copied!" : "Referral link copied!");
  };

  const getLevelBadge = (level: number) => {
    const styles: Record<number, string> = {
      1: "bg-blue-500/20 text-blue-400",
      2: "bg-purple-500/20 text-purple-400",
      3: "bg-green-500/20 text-green-400",
    };
    return (
      <span className={`px-2 py-1 text-xs rounded-full font-medium ${styles[level] || "bg-gray-500/20 text-gray-400"}`}>
        Level {level}
      </span>
    );
  };

  const formatCurrency = (n: number) => `$${n.toFixed(2)}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl p-6">
          <div className="text-center py-8">
            <div className="h-16 w-16 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-error" />
            </div>
            <h3 className="text-lg font-bold mb-2">Error Loading Network Data</h3>
            <p className="text-gray-400 mb-4">{error}</p>
            <button onClick={fetchReferralData} className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition">
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!referralData) return null;

  const { userReferralCode, referralStats, referralNetwork, referralEarnings, commissionStructure, quickStats } = referralData;

  const filteredNetwork = activeTab === "all"
    ? referralNetwork
    : referralNetwork.filter((m) => m.level === parseInt(activeTab.replace("level", "")));

  const levelData = [
    { level: 1, referrals: referralStats.level1Referrals, earnings: referralStats.level1Earnings, color: "blue", bgColor: "bg-blue-500" },
    { level: 2, referrals: referralStats.level2Referrals, earnings: referralStats.level2Earnings, color: "purple", bgColor: "bg-purple-500" },
    { level: 3, referrals: referralStats.level3Referrals, earnings: referralStats.level3Earnings, color: "green", bgColor: "bg-green-500" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Your Network</h1>
          <p className="text-gray-400">Grow your network and earn multi-level commissions</p>
        </div>
        <button onClick={fetchReferralData} className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition">
          <RefreshCw className="h-5 w-5" />
        </button>
      </div>

      {/* Referral Link Card */}
      <div className="glass rounded-2xl p-6 border border-primary-500/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-lg bg-primary-500/10 flex items-center justify-center">
            <Share2 className="h-5 w-5 text-primary-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Your Referral Link</h2>
            <p className="text-sm text-gray-400">Share this link to earn commissions</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Referral Code */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Your Code</label>
            <div className="flex gap-2">
              <div className="flex-1 px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg font-mono text-lg tracking-widest">
                {userReferralCode}
              </div>
              <button
                onClick={() => copyToClipboard(userReferralCode, "code")}
                className="px-4 py-3 bg-dark-700 text-white rounded-lg hover:bg-dark-600 transition flex items-center gap-2"
              >
                {copiedCode ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Referral Link */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Your Link</label>
            <div className="flex gap-2">
              <div className="flex-1 px-4 py-3 bg-dark-800 border border-dark-700 rounded-lg font-mono text-sm break-all truncate">
                {getReferralLink()}
              </div>
              <button
                onClick={() => copyToClipboard(getReferralLink(), "link")}
                className="px-4 py-3 bg-gradient-neon text-white rounded-lg hover:opacity-90 transition flex items-center gap-2 whitespace-nowrap"
              >
                {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedLink ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-lg bg-success/5 border border-success/20">
          <div className="flex items-start gap-2">
            <UserPlus className="h-4 w-4 text-success mt-0.5" />
            <p className="text-sm text-gray-300">
              When someone registers using your link, they automatically become your Level 1 referral.
              You earn commissions from their investments across 3 levels.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary-500" />
            </div>
            <div className="text-sm text-gray-400">Total Referrals</div>
          </div>
          <div className="text-2xl font-bold">{referralStats.totalReferrals}</div>
          <div className="flex gap-3 mt-2 text-xs text-gray-400">
            <span>L1: {referralStats.level1Referrals}</span>
            <span>L2: {referralStats.level2Referrals}</span>
            <span>L3: {referralStats.level3Referrals}</span>
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-green-500" />
            </div>
            <div className="text-sm text-gray-400">Total Earnings</div>
          </div>
          <div className="text-2xl font-bold text-success">{formatCurrency(referralStats.totalEarnings)}</div>
          <div className="flex gap-3 mt-2 text-xs text-gray-400">
            <span>L1: {formatCurrency(referralStats.level1Earnings)}</span>
            <span>L2: {formatCurrency(referralStats.level2Earnings)}</span>
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-blue-500" />
            </div>
            <div className="text-sm text-gray-400">Active Rate</div>
          </div>
          <div className="text-2xl font-bold">{quickStats.activeRate}%</div>
          <div className="text-xs text-gray-400 mt-2">
            {Math.round(referralStats.totalReferrals * quickStats.activeRate / 100)} active members
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <Award className="h-5 w-5 text-yellow-500" />
            </div>
            <div className="text-sm text-gray-400">Avg. Per Referral</div>
          </div>
          <div className="text-2xl font-bold">
            {formatCurrency(referralStats.totalReferrals > 0 ? referralStats.totalEarnings / referralStats.totalReferrals : 0)}
          </div>
          <div className="text-xs text-gray-400 mt-2">Commission earned</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Level Breakdown + Commission Structure */}
        <div className="lg:col-span-2 space-y-6">
          {/* Level Earnings Breakdown */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6">Earnings by Level</h2>
            <div className="space-y-4">
              {levelData.map((item) => {
                const pct = referralStats.totalEarnings > 0
                  ? (item.earnings / referralStats.totalEarnings * 100).toFixed(1)
                  : "0.0";
                return (
                  <div key={item.level} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center bg-${item.color}-500/20 text-${item.color}-400`}>
                          <span className="font-bold">{item.level}</span>
                        </div>
                        <div>
                          <div className="font-semibold">Level {item.level}</div>
                          <div className="text-sm text-gray-400">{item.referrals} referrals</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-bold text-success">{formatCurrency(item.earnings)}</div>
                        <div className="text-xs text-gray-400">{pct}% of total</div>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-dark-700">
                      <div
                        className={`h-full rounded-full ${item.bgColor}`}
                        style={{ width: `${referralStats.totalEarnings > 0 ? (item.earnings / referralStats.totalEarnings * 100) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Commission Structure */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-6">Commission Structure</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {commissionStructure.map((item) => (
                <div key={item.level} className={`p-4 rounded-lg border ${
                  item.level === 1 ? "bg-blue-500/5 border-blue-500/20" :
                  item.level === 2 ? "bg-purple-500/5 border-purple-500/20" :
                  "bg-green-500/5 border-green-500/20"
                }`}>
                  <div className="text-center">
                    <div className={`text-3xl font-bold mb-1 ${
                      item.level === 1 ? "text-blue-400" :
                      item.level === 2 ? "text-purple-400" :
                      "text-green-400"
                    }`}>
                      {item.commission}
                    </div>
                    <div className="font-semibold">Level {item.level}</div>
                    <div className="text-sm text-gray-400 mt-1">{item.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4">Network Stats</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 rounded-lg bg-dark-800/50">
                <span className="text-gray-400">Conversion Rate</span>
                <span className="font-semibold">{quickStats.conversionRate}%</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-dark-800/50">
                <span className="text-gray-400">Avg. Investment</span>
                <span className="font-semibold">${quickStats.avgInvestment.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-dark-800/50">
                <span className="text-gray-400">Active Rate</span>
                <span className="font-semibold text-success">{quickStats.activeRate}%</span>
              </div>
              <div className="flex justify-between items-center p-3 rounded-lg bg-dark-800/50">
                <span className="text-gray-400">Robot Fee Paid</span>
                <span className="font-semibold">{quickStats.robotFeePaidRate}%</span>
              </div>
            </div>
          </div>

          {/* How It Works */}
          <div className="glass rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4">How It Works</h2>
            <div className="space-y-4">
              {[
                { step: "1", title: "Share Your Link", desc: "Send your unique referral link to friends" },
                { step: "2", title: "They Register", desc: "They sign up using your referral code" },
                { step: "3", title: "They Invest", desc: "When they make investments, you earn commissions" },
                { step: "4", title: "Earn Rewards", desc: "Commissions are credited to your referral wallet" },
              ].map((item) => (
                <div key={item.step} className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-primary-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-primary-500">{item.step}</span>
                  </div>
                  <div>
                    <div className="font-medium text-sm">{item.title}</div>
                    <div className="text-xs text-gray-400">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Network Tree */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h2 className="text-xl font-bold">Your Network Tree</h2>
            <p className="text-sm text-gray-400">
              {referralNetwork.length} members across 3 levels
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { id: "all" as const, label: "All" },
              { id: "level1" as const, label: `Level 1 (${referralStats.level1Referrals})` },
              { id: "level2" as const, label: `Level 2 (${referralStats.level2Referrals})` },
              { id: "level3" as const, label: `Level 3 (${referralStats.level3Referrals})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-sm rounded-lg transition ${
                  activeTab === tab.id ? "bg-primary-500 text-white" : "bg-dark-800 text-gray-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredNetwork.length === 0 ? (
          <div className="text-center py-12">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">
              {activeTab === "all" ? "No referrals yet" : `No Level ${activeTab.replace("level", "")} referrals`}
            </h3>
            <p className="text-gray-400">Start sharing your referral link to grow your network</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="py-3 px-4 text-left text-sm font-medium">Level</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">User</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Joined</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Total Invested</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Status</th>
                  <th className="py-3 px-4 text-left text-sm font-medium">Robot Fee</th>
                </tr>
              </thead>
              <tbody>
                {filteredNetwork.map((member) => (
                  <tr key={member.id} className="border-b border-dark-700/50 hover:bg-dark-800/50 transition">
                    <td className="py-3 px-4">{getLevelBadge(member.level)}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium">{member.name || "—"}</div>
                      <div className="text-xs text-gray-400">{member.email}</div>
                    </td>
                    <td className="py-3 px-4 text-sm">{formatDate(member.joinedDate)}</td>
                    <td className="py-3 px-4 font-semibold">{formatCurrency(member.totalInvested)}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                        member.isActive ? "bg-success/20 text-success" : "bg-gray-500/20 text-gray-400"
                      }`}>
                        {member.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-sm font-medium ${member.hasPaidRobotFee ? "text-success" : "text-gray-500"}`}>
                        {member.hasPaidRobotFee ? "✓ Paid" : "Not Paid"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Earnings */}
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Recent Commission Earnings</h2>
          <div className="text-sm text-gray-400">{referralEarnings.length} records</div>
        </div>

        {referralEarnings.length === 0 ? (
          <div className="text-center py-12">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No earnings yet</h3>
            <p className="text-gray-400">Earn commissions when your referrals invest</p>
          </div>
        ) : (
          <div className="space-y-3">
            {referralEarnings.map((earning) => (
              <div key={earning.id} className="flex items-center justify-between p-4 rounded-lg bg-dark-800/50 hover:bg-dark-800 transition">
                <div className="flex items-center gap-4">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                    earning.level === 1 ? "bg-blue-500/10" :
                    earning.level === 2 ? "bg-purple-500/10" :
                    "bg-green-500/10"
                  }`}>
                    <span className={`text-sm font-bold ${
                      earning.level === 1 ? "text-blue-400" :
                      earning.level === 2 ? "text-purple-400" :
                      "text-green-400"
                    }`}>L{earning.level}</span>
                  </div>
                  <div>
                    <div className="font-medium">From {earning.referredUser}</div>
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <span>{formatDate(earning.date)}</span>
                      <span>•</span>
                      <span className="capitalize">{earning.source.toLowerCase()}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-success">+{formatCurrency(earning.amount)}</div>
                  {getLevelBadge(earning.level)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
