"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Ban, Eye, RefreshCw, Search } from "lucide-react";

type AdminUserRow = {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  country: string | null;
  referralCode: string;
  referredBy: string | null;
  isActive: boolean;
  isBanned: boolean;
  isAdmin: boolean;
  hasPaidRobotFee: boolean;
  depositBalance: number;
  profitBalance: number;
  referralBalance: number;
  createdAt: string;
  _count: {
    investments: number;
    withdrawals: number;
  };
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>(""); // ACTIVE | INACTIVE | BANNED

  const stats = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((u) => u.isActive && !u.isBanned).length,
      banned: users.filter((u) => u.isBanned).length,
      admins: users.filter((u) => u.isAdmin).length,
    };
  }, [users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (status) params.append("status", status);
      params.append("limit", "50");
      params.append("page", "1");

      const response = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to fetch users");
      }

      setUsers(data.users || []);
    } catch (error: any) {
      console.error("Error fetching users:", error);
      toast.error(error?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleBan = async (userId: string, current: boolean) => {
    try {
      setActionLoading(userId);
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: !current }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to update user");
      }
      toast.success(!current ? "User blocked" : "User unblocked");
      await fetchUsers();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update user");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-gray-400">View user details and block/unblock accounts</p>
        </div>
        <button
          onClick={fetchUsers}
          disabled={loading}
          className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Total Users</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Active</div>
          <div className="text-2xl font-bold text-success">{stats.active}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Banned</div>
          <div className="text-2xl font-bold text-error">{stats.banned}</div>
        </div>
        <div className="glass rounded-xl p-4">
          <div className="text-sm text-gray-400">Admins</div>
          <div className="text-2xl font-bold text-purple-500">{stats.admins}</div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="flex-1 flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by email / name / phone"
                className="w-full pl-10 pr-4 py-3 bg-dark-800 rounded-lg border border-dark-700 focus:border-primary-500 focus:outline-none"
              />
            </div>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="px-4 py-3 bg-dark-800 rounded-lg border border-dark-700 focus:border-primary-500 focus:outline-none"
            >
              <option value="">All</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="BANNED">Banned</option>
            </select>

            <button
              onClick={fetchUsers}
              className="px-4 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition"
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-10 text-gray-400">No users found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-dark-700">
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Balances</th>
                  <th className="py-3 pr-4">Joined</th>
                  <th className="py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-dark-800/60">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{u.email}</div>
                      <div className="text-xs text-gray-500">
                        {u.phone || "—"} {u.country ? `• ${u.country}` : ""}
                      </div>
                    </td>
                    <td className="py-3 pr-4">{u.name || "—"}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-1 rounded-full text-xs border ${
                            u.isBanned
                              ? "bg-error/20 text-error border-error/30"
                              : u.isActive
                              ? "bg-success/20 text-success border-success/30"
                              : "bg-warning/20 text-warning border-warning/30"
                          }`}
                        >
                          {u.isBanned ? "BANNED" : u.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                        {u.isAdmin && (
                          <span className="px-2 py-1 rounded-full text-xs border bg-purple-500/20 text-purple-400 border-purple-500/30">
                            ADMIN
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-gray-300">
                      <div>Deposit: ${u.depositBalance.toFixed(2)}</div>
                      <div>Profit: ${u.profitBalance.toFixed(2)}</div>
                      <div>Referral: ${u.referralBalance.toFixed(2)}</div>
                    </td>
                    <td className="py-3 pr-4 text-gray-400">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <a
                          href={`/admin/users/${u.id}`}
                          className="px-3 py-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition inline-flex items-center gap-2"
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </a>
                        <button
                          onClick={() => toggleBan(u.id, u.isBanned)}
                          disabled={actionLoading === u.id}
                          className={`px-3 py-2 rounded-lg transition inline-flex items-center gap-2 disabled:opacity-50 ${
                            u.isBanned
                              ? "bg-success/20 text-success hover:bg-success/30"
                              : "bg-error/20 text-error hover:bg-error/30"
                          }`}
                        >
                          <Ban className="h-4 w-4" />
                          {u.isBanned ? "Unblock" : "Block"}
                        </button>
                      </div>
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
