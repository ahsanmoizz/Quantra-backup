"use client";

import { useEffect, useState } from "react";
import { Bell, Check, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsPage() {
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/user/notifications?limit=50&page=1");
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to fetch notifications");
      }
      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch (e: any) {
      toast.error(e?.message || "Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAllRead = async () => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/user/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to mark notifications as read");
      }
      toast.success("All notifications marked as read");
      await fetchNotifications();
    } catch (e: any) {
      toast.error(e?.message || "Failed to mark notifications as read");
    } finally {
      setActionLoading(false);
    }
  };

  const markOneRead = async (notificationId: string) => {
    try {
      setActionLoading(true);
      const res = await fetch("/api/user/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to mark notification as read");
      }
      await fetchNotifications();
    } catch (e: any) {
      toast.error(e?.message || "Failed to mark notification as read");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>
          <p className="text-gray-400">Updates and important account events</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="px-4 py-2 bg-dark-800 rounded-lg hover:bg-dark-700 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            onClick={markAllRead}
            disabled={actionLoading || unreadCount === 0}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition flex items-center gap-2 disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            Mark all read
          </button>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-10">
            <div className="h-16 w-16 rounded-full bg-dark-800 flex items-center justify-center mx-auto mb-4">
              <Bell className="h-8 w-8 text-gray-500" />
            </div>
            <h3 className="text-lg font-bold mb-2">No notifications</h3>
            <p className="text-gray-400">You’re all caught up.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => (!n.isRead ? markOneRead(n.id) : undefined)}
                disabled={actionLoading}
                className={`w-full text-left rounded-xl p-4 transition border ${
                  n.isRead
                    ? "bg-dark-800/40 border-dark-700"
                    : "bg-dark-800 border-primary-500/30"
                } ${actionLoading ? "opacity-70" : "hover:bg-dark-700"}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold flex items-center gap-2">
                      <span>{n.title}</span>
                      {!n.isRead && (
                        <span className="text-xs px-2 py-0.5 rounded bg-primary-500/20 text-primary-500 border border-primary-500/30">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-300 mt-1">{n.message}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!n.isRead && (
                    <div className="mt-1 h-2.5 w-2.5 rounded-full bg-red-500" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
