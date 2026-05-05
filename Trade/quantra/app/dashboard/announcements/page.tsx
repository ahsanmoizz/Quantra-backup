"use client";

import { useState, useEffect } from "react";
import { Bell, AlertCircle, Info, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: "INFO" | "WARNING" | "ERROR" | "SUCCESS";
  isPinned: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const response = await fetch("/api/announcements");
      const data = await response.json();
      if (data.success) {
        setAnnouncements(data.announcements);
      } else {
        toast.error(data.error || "Failed to fetch announcements");
      }
    } catch (error) {
      toast.error("Failed to fetch announcements");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "INFO":
        return <Info className="h-6 w-6 text-blue-500" />;
      case "WARNING":
        return <AlertCircle className="h-6 w-6 text-warning" />;
      case "ERROR":
        return <AlertCircle className="h-6 w-6 text-error" />;
      case "SUCCESS":
        return <CheckCircle className="h-6 w-6 text-success" />;
      default:
        return <Bell className="h-6 w-6 text-primary-500" />;
    }
  };

  const getBgColor = (type: string) => {
    switch (type) {
      case "INFO":
        return "bg-blue-500/10 border-blue-500/30";
      case "WARNING":
        return "bg-warning/10 border-warning/30";
      case "ERROR":
        return "bg-error/10 border-error/30";
      case "SUCCESS":
        return "bg-success/10 border-success/30";
      default:
        return "bg-primary-500/10 border-primary-500/30";
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const pinnedAnnouncements = announcements.filter((a) => a.isPinned);
  const unpinnedAnnouncements = announcements.filter((a) => !a.isPinned);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Announcements</h1>
        <p className="text-gray-400">Stay updated with the latest platform news and updates</p>
      </div>

      {/* Pinned Announcements */}
      {pinnedAnnouncements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-warning flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Pinned
          </h2>
          {pinnedAnnouncements.map((announcement) => (
            <div
              key={announcement.id}
              className={`glass rounded-2xl p-6 border ${getBgColor(announcement.type)}`}
            >
              <div className="flex gap-4">
                {getIcon(announcement.type)}
                <div className="flex-1">
                  <h3 className="text-lg font-bold mb-2">{announcement.title}</h3>
                  <p className="text-gray-300 mb-2">{announcement.content}</p>
                  <div className="text-sm text-gray-400">
                    {new Date(announcement.createdAt).toLocaleDateString()}{" "}
                    {new Date(announcement.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recent Announcements */}
      {unpinnedAnnouncements.length > 0 && (
        <div className="space-y-4">
          {pinnedAnnouncements.length > 0 && (
            <h2 className="text-lg font-bold">Recent Updates</h2>
          )}
          {unpinnedAnnouncements.map((announcement) => (
            <div
              key={announcement.id}
              className={`glass rounded-2xl p-6 border ${getBgColor(announcement.type)}`}
            >
              <div className="flex gap-4">
                {getIcon(announcement.type)}
                <div className="flex-1">
                  <h3 className="font-bold mb-2">{announcement.title}</h3>
                  <p className="text-gray-300 text-sm mb-2">{announcement.content}</p>
                  <div className="text-xs text-gray-400">
                    {new Date(announcement.createdAt).toLocaleDateString()}{" "}
                    {new Date(announcement.createdAt).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No Announcements */}
      {announcements.length === 0 && (
        <div className="glass rounded-2xl p-12 text-center">
          <Bell className="h-12 w-12 text-gray-500 mx-auto mb-4" />
          <h3 className="text-lg font-bold mb-2">No Announcements</h3>
          <p className="text-gray-400">There are no announcements at the moment. Check back later!</p>
        </div>
      )}
    </div>
  );
}
