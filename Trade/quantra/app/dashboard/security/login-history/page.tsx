"use client";

import { useState, useEffect } from "react";
import { LogOut, AlertTriangle, Globe } from "lucide-react";
import toast from "react-hot-toast";

interface LoginRecord {
  id: string;
  ipAddress: string;
  userAgent?: string;
  location?: string;
  success: boolean;
  createdAt: string;
}

export default function LoginHistoryPage() {
  const [logins, setLogins] = useState<LoginRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchLoginHistory();
  }, [page]);

  const fetchLoginHistory = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/user/login-history?page=${page}&limit=20`);
      const data = await response.json();
      if (data.success) {
        setLogins(data.logins);
        setTotal(data.pagination.total);
      } else {
        toast.error(data.error || "Failed to fetch login history");
      }
    } catch (error) {
      toast.error("Failed to fetch login history");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getBrowserInfo = (userAgent?: string) => {
    if (!userAgent) return "Unknown";

    if (userAgent.includes("Chrome")) return "Chrome";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Safari")) return "Safari";
    if (userAgent.includes("Edge")) return "Edge";
    if (userAgent.includes("Mobile")) return "Mobile";

    return "Unknown";
  };

  const getOSInfo = (userAgent?: string) => {
    if (!userAgent) return "Unknown";

    if (userAgent.includes("Windows")) return "Windows";
    if (userAgent.includes("Mac")) return "macOS";
    if (userAgent.includes("Linux")) return "Linux";
    if (userAgent.includes("Android")) return "Android";
    if (userAgent.includes("iPhone")) return "iOS";

    return "Unknown";
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Login History</h1>
        <p className="text-gray-400">View all login activities on your account</p>
      </div>

      {/* Security Warning */}
      <div className="glass rounded-2xl p-6 border border-warning/50">
        <div className="flex items-start gap-4">
          <AlertTriangle className="h-6 w-6 text-warning mt-1" />
          <div>
            <h3 className="font-bold mb-2">Unrecognized Activity?</h3>
            <p className="text-sm text-gray-300 mb-3">
              If you see login activity you don't recognize, change your password immediately and enable two-factor authentication.
            </p>
            <div className="flex gap-2">
              <a href="/dashboard/settings/security" className="text-primary-500 hover:text-primary-400 text-sm font-semibold">
                Manage Security →
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Login History Table */}
      <div className="glass rounded-2xl p-6">
        <h2 className="text-xl font-bold mb-6">Recent Logins</h2>

        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading...</div>
        ) : logins.length === 0 ? (
          <div className="text-center py-8 text-gray-400">No login history found</div>
        ) : (
          <>
            <div className="space-y-4">
              {logins.map((login) => (
                <div key={login.id} className="p-4 rounded-lg bg-dark-800/50 border border-dark-700">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-bold flex items-center gap-2 mb-1">
                        <Globe className="h-4 w-4" />
                        {getBrowserInfo(login.userAgent)} on {getOSInfo(login.userAgent)}
                      </div>
                      <div className="text-sm text-gray-400">IP: {login.ipAddress}</div>
                      {login.location && <div className="text-sm text-gray-400">Location: {login.location}</div>}
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-400">
                        {new Date(login.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(login.createdAt).toLocaleTimeString()}
                      </div>
                      {!login.success && (
                        <div className="text-xs text-error mt-1">Failed</div>
                      )}
                    </div>
                  </div>

                  {login.userAgent && (
                    <div className="mt-3 text-xs text-gray-500 break-all">
                      {login.userAgent}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex justify-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 bg-dark-800 rounded hover:bg-dark-700 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-gray-400">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 bg-dark-800 rounded hover:bg-dark-700 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}

            {/* Stats */}
            <div className="mt-6 pt-6 border-t border-dark-700">
              <div className="text-sm text-gray-400">
                Total logins: <span className="font-bold text-white">{total}</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
