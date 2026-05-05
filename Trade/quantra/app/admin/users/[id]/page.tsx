"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Ban, CheckCircle, KeyRound, RefreshCw } from "lucide-react";

type AdminUserDetail = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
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
  updatedAt: string;
  hasPassword: boolean;
  _count: {
    investments: number;
    withdrawals: number;
    deposits: number;
    tickets: number;
  };
};

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const fetchUser = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/users/${userId}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load user");
      }
      setUser(data.user);
    } catch (e: any) {
      toast.error(e?.message || "Failed to load user");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const toggleBan = async () => {
    if (!user) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBanned: !user.isBanned }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update user");
      }
      toast.success(user.isBanned ? "User unblocked" : "User blocked");
      setUser({ ...user, ...data.user });
    } catch (e: any) {
      toast.error(e?.message || "Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  const setPassword = async () => {
    if (!user) return;
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    try {
      setSaving(true);
      const res = await fetch(`/api/admin/users/${user.id}/password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to set password");
      }
      toast.success("Password updated");
      setNewPassword("");
    } catch (e: any) {
      toast.error(e?.message || "Failed to set password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/admin/users")}
            className="p-2 rounded-lg bg-dark-800 hover:bg-dark-700 transition"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">User Details</h1>
            <p className="text-gray-400">{user?.email || ""}</p>
          </div>
        </div>

        <button
          onClick={fetchUser}
          disabled={loading}
          className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="glass rounded-2xl p-10 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500"></div>
        </div>
      ) : !user ? (
        <div className="glass rounded-2xl p-10 text-center text-gray-400">User not found</div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="glass rounded-2xl p-6 lg:col-span-2 space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-dark-800 overflow-hidden flex items-center justify-center">
                  {user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.image} alt="Avatar" className="h-12 w-12 object-cover" />
                  ) : (
                    <span className="font-bold">{user.email.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <div className="font-semibold text-lg">{user.name || "(no name)"}</div>
                  <div className="text-sm text-gray-400">{user.email}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-dark-800/60 rounded-xl p-4">
                  <div className="text-xs text-gray-400">Phone</div>
                  <div className="font-medium">{user.phone || "—"}</div>
                </div>
                <div className="bg-dark-800/60 rounded-xl p-4">
                  <div className="text-xs text-gray-400">Country</div>
                  <div className="font-medium">{user.country || "—"}</div>
                </div>
                <div className="bg-dark-800/60 rounded-xl p-4">
                  <div className="text-xs text-gray-400">Referral Code</div>
                  <div className="font-medium">{user.referralCode}</div>
                </div>
                <div className="bg-dark-800/60 rounded-xl p-4">
                  <div className="text-xs text-gray-400">Referred By</div>
                  <div className="font-medium">{user.referredBy || "—"}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs border ${
                    user.isBanned
                      ? "bg-error/20 text-error border-error/30"
                      : "bg-success/20 text-success border-success/30"
                  }`}
                >
                  {user.isBanned ? "Blocked" : "Not blocked"}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs border ${
                    user.isActive
                      ? "bg-success/20 text-success border-success/30"
                      : "bg-warning/20 text-warning border-warning/30"
                  }`}
                >
                  {user.isActive ? "Active" : "Inactive"}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-xs border ${
                    user.isAdmin
                      ? "bg-purple-500/20 text-purple-400 border-purple-500/30"
                      : "bg-dark-800 text-gray-300 border-dark-700"
                  }`}
                >
                  {user.isAdmin ? "Admin" : "User"}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleBan}
                  disabled={saving}
                  className={`px-4 py-2 rounded-lg transition flex items-center gap-2 disabled:opacity-50 ${
                    user.isBanned
                      ? "bg-success/20 text-success hover:bg-success/30"
                      : "bg-error/20 text-error hover:bg-error/30"
                  }`}
                >
                  {user.isBanned ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <Ban className="h-4 w-4" />
                  )}
                  {user.isBanned ? "Unblock" : "Block"}
                </button>
              </div>
            </div>

            <div className="glass rounded-2xl p-6 space-y-4">
              <div>
                <div className="text-sm text-gray-400">Balances</div>
                <div className="mt-3 space-y-3">
                  <div className="bg-dark-800/60 rounded-xl p-4">
                    <div className="text-xs text-gray-400">Deposit</div>
                    <div className="text-lg font-bold">${user.depositBalance.toFixed(2)}</div>
                  </div>
                  <div className="bg-dark-800/60 rounded-xl p-4">
                    <div className="text-xs text-gray-400">Profit</div>
                    <div className="text-lg font-bold">${user.profitBalance.toFixed(2)}</div>
                  </div>
                  <div className="bg-dark-800/60 rounded-xl p-4">
                    <div className="text-xs text-gray-400">Referral</div>
                    <div className="text-lg font-bold">${user.referralBalance.toFixed(2)}</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm text-gray-400">Counts</div>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Investments</span>
                    <span className="font-semibold">{user._count.investments}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Deposits</span>
                    <span className="font-semibold">{user._count.deposits}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Withdrawals</span>
                    <span className="font-semibold">{user._count.withdrawals}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Tickets</span>
                    <span className="font-semibold">{user._count.tickets}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary-500" />
              <h2 className="text-lg font-bold">Set New Password</h2>
            </div>
            <p className="text-sm text-gray-400">
              Passwords are stored hashed; admins cannot view the current password.
            </p>
            <div className="flex flex-col md:flex-row gap-3">
              <input
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                type="password"
                placeholder="New password (min 8 chars)"
                className="flex-1 px-4 py-3 bg-dark-800 rounded-lg border border-dark-700 focus:border-primary-500 focus:outline-none"
              />
              <button
                onClick={setPassword}
                disabled={saving}
                className="px-5 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <KeyRound className="h-4 w-4" />
                Update password
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
